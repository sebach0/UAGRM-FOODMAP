"""
Camino más corto por la red de senderos (ADR-67).

La red se arma con PostGIS y el camino se busca en Python:

1. PostGIS corta los senderos en cada cruce (ST_Node) y los pasa a EPSG:32720
   (UTM 20S, metros). Cada pedazo es un tramo; sus extremos son los nodos.
   Dos tramos están conectados si comparten un extremo (al centímetro).
2. El punto de partida y la entrada del establecimiento se "anclan" a la red: se
   proyectan sobre el tramo más cercano. La distancia del punto a su proyección es
   un tramo de acceso en línea recta (se dibuja punteado).
3. Algoritmo de Dijkstra (cola de prioridad con heapq) desde el anclaje de
   partida: distancia mínima a cada nodo.
4. Si ir directo es más corto que los dos tramos de acceso juntos (el punto está
   junto al local), no se pasa por la red: el camino es la línea recta.

Armar la red cuesta ~20 ms (761 tramos): se hace en cada consulta, sin guardar
nada aparte, así que siempre refleja los senderos importados.

Límites: la red es la de OpenStreetMap; dos senderos que se cruzan en el plano
se consideran conectados (un paso elevado se tomaría como cruce).
"""

from __future__ import annotations

import heapq
import json
import math
from dataclasses import dataclass, field

from django.db import connection

UTM_20S = 32720
# Más lejos que esto de un sendero, el tramo de acceso dominaría el recorrido: no
# se usa la red (los establecimientos están a 27 m o menos de un sendero).
ACCESO_MAXIMO_M = 100.0

Coord = tuple[float, float]


def _clave(punto: Coord) -> Coord:
    """Nodo de la red: el extremo de un tramo, redondeado al centímetro."""
    return (round(punto[0], 2), round(punto[1], 2))


def _largo(coords: list[Coord]) -> float:
    return sum(math.dist(a, b) for a, b in zip(coords, coords[1:]))


def subtramo(coords: list[Coord], desde: float, hasta: float) -> list[Coord]:
    """Parte de una polilínea entre dos distancias medidas a lo largo de ella (en m).
    Si desde > hasta, la devuelve en sentido inverso."""
    if desde > hasta:
        return list(reversed(subtramo(coords, hasta, desde)))

    def punto_en(d: float, a: Coord, b: Coord, recorrido: float, largo: float) -> Coord:
        t = 0.0 if largo == 0 else (d - recorrido) / largo
        return (a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1]))

    resultado: list[Coord] = []
    recorrido = 0.0
    for a, b in zip(coords, coords[1:]):
        largo = math.dist(a, b)
        fin = recorrido + largo
        if not resultado and desde <= fin:
            resultado.append(punto_en(desde, a, b, recorrido, largo))
        if resultado:
            if hasta <= fin:
                resultado.append(punto_en(hasta, a, b, recorrido, largo))
                return resultado
            resultado.append(b)
        recorrido = fin
    return resultado or [coords[-1], coords[-1]]


@dataclass(eq=False)
class Tramo:
    zona: str
    coords: list[Coord]  # UTM 20S
    largo: float = field(init=False)

    def __post_init__(self) -> None:
        self.largo = _largo(self.coords)

    @property
    def inicio(self) -> Coord:
        return _clave(self.coords[0])

    @property
    def fin(self) -> Coord:
        return _clave(self.coords[-1])


@dataclass
class Anclaje:
    """Proyección de un punto sobre la red."""

    punto: Coord  # el punto original (UTM)
    tramo: Tramo
    proyeccion: Coord
    posicion: float  # metros desde el inicio del tramo hasta la proyección
    acceso: float  # metros del punto a la proyección (en línea recta)


@dataclass
class Camino:
    coords: list[Coord]  # de la proyección de partida a la de llegada (UTM)
    recorrido: float  # metros por la red
    acceso_origen: float
    acceso_destino: float
    directo: bool = False  # junto al local: sin pasar por la red

    @property
    def total(self) -> float:
        return self.acceso_origen + self.recorrido + self.acceso_destino


class Red:
    def __init__(self, tramos: list[Tramo]):
        self.tramos = [t for t in tramos if t.largo > 0]
        # nodo -> [(vecino, largo, tramo, ¿en el sentido del trazado?)]
        self.vecinos: dict[Coord, list[tuple[Coord, float, Tramo, bool]]] = {}
        for t in self.tramos:
            self.vecinos.setdefault(t.inicio, []).append((t.fin, t.largo, t, True))
            self.vecinos.setdefault(t.fin, []).append((t.inicio, t.largo, t, False))

    @classmethod
    def desde_la_base(cls) -> Red:
        """Senderos de la base cortados en sus cruces, en UTM 20S."""
        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT z.codigo, ST_AsGeoJSON(t.geom, 3) FROM ("
                "  SELECT zona_id, (ST_Dump(ST_Node(ST_Collect(ST_Transform(geom, %s))))).geom AS geom"
                "  FROM zones_sendero GROUP BY zona_id"
                ") t JOIN zones_zonauniversitaria z ON z.id = t.zona_id",
                [UTM_20S],
            )
            filas = cursor.fetchall()
        return cls([Tramo(zona, [tuple(c) for c in json.loads(g)["coordinates"]]) for zona, g in filas])

    def anclar(self, punto: Coord, zona: str | None = None) -> Anclaje | None:
        """Proyecta el punto sobre el tramo más cercano (de su zona, si se indica).
        None si no hay tramos o el más cercano está a más de ACCESO_MAXIMO_M."""
        mejor: Anclaje | None = None
        for t in self.tramos:
            if zona and t.zona != zona:
                continue
            recorrido = 0.0
            for a, b in zip(t.coords, t.coords[1:]):
                dx, dy = b[0] - a[0], b[1] - a[1]
                largo2 = dx * dx + dy * dy
                f = 0.0 if largo2 == 0 else max(0.0, min(1.0, ((punto[0] - a[0]) * dx + (punto[1] - a[1]) * dy) / largo2))
                proyeccion = (a[0] + f * dx, a[1] + f * dy)
                acceso = math.dist(punto, proyeccion)
                if mejor is None or acceso < mejor.acceso:
                    mejor = Anclaje(punto, t, proyeccion, recorrido + f * math.sqrt(largo2), acceso)
                recorrido += math.sqrt(largo2)
        if mejor is None or mejor.acceso > ACCESO_MAXIMO_M:
            return None
        return mejor

    def desde(self, origen: Anclaje) -> Arbol:
        """Dijkstra: distancia mínima por la red desde el anclaje de partida a cada nodo."""
        t = origen.tramo
        distancia: dict[Coord, float] = {}
        anterior: dict[Coord, tuple[Coord, Tramo, bool] | None] = {}
        cola: list[tuple[float, int, Coord, tuple[Coord, Tramo, bool] | None]] = []
        desempate = 0  # dos nodos a igual distancia: no se comparan las tuplas de coordenadas
        for nodo, d in ((t.inicio, origen.posicion), (t.fin, t.largo - origen.posicion)):
            heapq.heappush(cola, (d, desempate, nodo, None))
            desempate += 1
        while cola:
            d, _, nodo, llegada = heapq.heappop(cola)
            if nodo in distancia:
                continue
            distancia[nodo] = d
            anterior[nodo] = llegada
            for vecino, largo, tramo, sentido in self.vecinos.get(nodo, []):
                if vecino not in distancia:
                    heapq.heappush(cola, (d + largo, desempate, vecino, (nodo, tramo, sentido)))
                    desempate += 1
        return Arbol(origen, distancia, anterior)


@dataclass
class Arbol:
    """Resultado de Dijkstra desde un anclaje: sirve para medir y trazar el camino a
    cualquier destino sin volver a recorrer la red."""

    origen: Anclaje
    distancia: dict[Coord, float]
    anterior: dict[Coord, tuple[Coord, Tramo, bool] | None]

    def _mejor_via(self, destino: Anclaje) -> tuple[float, Coord | None] | None:
        """(metros por la red, nodo por el que se llega al tramo de destino; None si es
        el mismo tramo del origen recorrido directamente). None si no se llega."""
        t = destino.tramo
        opciones: list[tuple[float, Coord | None]] = []
        if t is self.origen.tramo:
            opciones.append((abs(destino.posicion - self.origen.posicion), None))
        if t.inicio in self.distancia:
            opciones.append((self.distancia[t.inicio] + destino.posicion, t.inicio))
        if t.fin in self.distancia:
            opciones.append((self.distancia[t.fin] + t.largo - destino.posicion, t.fin))
        return min(opciones, key=lambda o: o[0]) if opciones else None

    def camino(self, destino: Anclaje) -> Camino | None:
        origen, t = self.origen, destino.tramo
        recta = math.dist(origen.punto, destino.punto)
        if recta <= origen.acceso + destino.acceso:
            return Camino([origen.punto, destino.punto], recta, 0.0, 0.0, directo=True)
        via = self._mejor_via(destino)
        if via is None:
            return None
        recorrido, nodo = via
        if nodo is None:  # mismo tramo: se va directo por él
            coords = subtramo(t.coords, origen.posicion, destino.posicion)
        else:
            # Del nodo de llegada hacia atrás hasta el tramo de partida.
            partes: list[list[Coord]] = []
            actual = nodo
            while (llegada := self.anterior[actual]) is not None:
                previo, tramo, sentido = llegada
                partes.append(tramo.coords if sentido else list(reversed(tramo.coords)))
                actual = previo
            ot = origen.tramo
            inicio = subtramo(ot.coords, origen.posicion, 0.0 if actual == ot.inicio else ot.largo)
            final = subtramo(t.coords, 0.0 if nodo == t.inicio else t.largo, destino.posicion)
            coords = inicio
            for parte in reversed(partes):
                coords += parte[1:]
            coords += final[1:]
        # Si el destino cae justo en un nodo, el último pedazo repite su punto.
        sin_repetidos = [c for i, c in enumerate(coords) if i == 0 or _clave(c) != _clave(coords[i - 1])]
        if len(sin_repetidos) < 2:
            sin_repetidos = [coords[0], coords[-1]]
        return Camino(sin_repetidos, recorrido, origen.acceso, destino.acceso)
