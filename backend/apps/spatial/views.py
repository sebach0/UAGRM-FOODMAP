"""
API del módulo M05 — análisis espacial (tarea 5.7). Solo lectura.

Todas las medidas se hacen en EPSG:32720 (UTM 20S, metros) sobre geometrías guardadas
en EPSG:4326 (ADR-02). SQL que genera el ORM, en esencia:

  distancia    ST_Distance(ST_Transform(ubicacion, 32720), ST_Transform(punto, 32720))
  radio        ST_DWithin(ST_Transform(ubicacion, 32720), ST_Transform(punto, 32720), radio)
  superficies  ST_Area(ST_Transform(geom, 32720)) y SUM(ST_Area(ST_Transform(superficie, 32720)))

ST_DWithin usa el índice GiST funcional sobre ST_Transform(ubicacion, 32720) (ADR-52).
Las distancias de cercanos/ son en línea recta. mas-cercano/ elige por la distancia
caminando por los senderos y ruta/ traza ese camino (ADR-67, apps/spatial/red.py).
"""

from django.contrib.gis.db.models.functions import Area, Distance, Transform
from django.contrib.gis.geos import LineString, Point
from django.db.models import Count, Sum
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import generics
from rest_framework.exceptions import NotFound
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.establishments.filters import EstablecimientoFilter
from apps.establishments.models import UTM_20S, Establecimiento
from apps.spatial.red import Red
from apps.spatial.serializers import (
    EstablecimientoDistanciaSerializer,
    EstablecimientoMasCercanoSerializer,
    PuntoRadioSerializer,
    PuntoSerializer,
    RutaParametrosSerializer,
    SuperficiesZonaSerializer,
)
from apps.zones.models import ZonaUniversitaria


class DistanciasMixin:
    """Valida el punto y anota la distancia de cada establecimiento, ordenando de menor
    a mayor. Acepta además los filtros de la tarea 5.6 (?zona=, ?categoria=, ?q=)."""

    serializer_class = EstablecimientoDistanciaSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_class = EstablecimientoFilter
    parametros_class = PuntoSerializer

    def parametros(self) -> dict:
        parametros = self.parametros_class(data=self.request.query_params)
        parametros.is_valid(raise_exception=True)  # 400 con el motivo
        return parametros.validated_data

    def get_queryset(self):
        datos = self.parametros()
        punto = Point(datos["lon"], datos["lat"], srid=4326)  # Point(x=lon, y=lat)
        # GeoDjango envuelve el punto en ST_Transform(punto, 32720) porque su SRID
        # (4326) no coincide con el de la expresión anotada (32720).
        queryset = (
            Establecimiento.objects.select_related("zona", "categoria")
            .annotate(ubicacion_utm=Transform("ubicacion", UTM_20S))
            .annotate(distancia=Distance("ubicacion_utm", punto))
        )
        if "radio" in datos:
            queryset = queryset.filter(ubicacion_utm__dwithin=(punto, datos["radio"]))
        return queryset.order_by("distancia", "codigo")


class CercanosView(DistanciasMixin, generics.ListAPIView):
    """Establecimientos ordenados por distancia al punto (?lat=&lon=), con distancia_m.

    Con ?radio=300 (1 a 1000 m) solo los que están a esa distancia o menos.
    """

    parametros_class = PuntoRadioSerializer


def metros(valor: float | None) -> float | None:
    return None if valor is None else round(valor, 1)


def en_utm(punto: Point) -> tuple[float, float]:
    utm = punto.transform(UTM_20S, clone=True)
    return (utm.x, utm.y)


class MasCercanoView(DistanciasMixin, generics.GenericAPIView):
    """El establecimiento más cercano al punto (?lat=&lon=), como un Feature.

    Con filtros: la cafetería más cercana es ?lat=&lon=&categoria=cafeteria.

    "Más cercano" es caminando por los senderos (ADR-67): Dijkstra desde el punto
    y, entre los que se alcanzan por la red, el de menor recorrido (distancia_red_m).
    Si el punto está lejos de la red o ninguno se alcanza, el más cercano en línea
    recta (distancia_red_m = null).
    """

    serializer_class = EstablecimientoMasCercanoSerializer

    def get(self, request, *args, **kwargs):
        candidatos = list(self.filter_queryset(self.get_queryset()))  # por línea recta
        if not candidatos:
            raise NotFound("Ningún establecimiento cumple los filtros.")
        datos = self.parametros()
        red = Red.desde_la_base()
        origen = red.anclar(en_utm(Point(datos["lon"], datos["lat"], srid=4326)))
        alcanzados = []
        if origen is not None:
            arbol = red.desde(origen)
            for e in candidatos:
                destino = red.anclar(en_utm(e.ubicacion), e.zona.codigo)
                camino = arbol.camino(destino) if destino else None
                if camino is not None:
                    e.distancia_red = camino.total
                    alcanzados.append(e)
        if alcanzados:
            elegido = min(alcanzados, key=lambda e: (e.distancia_red, e.distancia.m, e.codigo))
        else:
            elegido = candidatos[0]
        return Response(self.get_serializer(elegido).data)


class RutaView(APIView):
    """Camino desde el punto (?lat=&lon=) hasta un establecimiento (?codigo=), como un
    Feature LineString en EPSG:4326 (ADR-67).

    tipo "red": la línea va de la proyección del punto sobre el sendero más cercano a
    la de la entrada del local; los tramos de acceso (en línea recta) los dibuja el
    cliente. longitud_m = acceso de partida + recorrido por la red + acceso de llegada.
    tipo "directo": el punto está junto al local (ir directo es más corto que ir al
    sendero y volver); la línea une los dos puntos.
    tipo "linea_recta": no hay camino por la red; la línea une los dos puntos y
    motivo dice por qué (lejos_de_la_red, destino_lejos_de_la_red o sin_camino).
    """

    def get(self, request, *args, **kwargs):
        parametros = RutaParametrosSerializer(data=request.query_params)
        parametros.is_valid(raise_exception=True)
        datos = parametros.validated_data
        establecimiento = Establecimiento.objects.select_related("zona").filter(codigo=datos["codigo"]).first()
        if establecimiento is None:
            raise NotFound("No existe el establecimiento.")
        punto = Point(datos["lon"], datos["lat"], srid=4326)
        desde, hasta = en_utm(punto), en_utm(establecimiento.ubicacion)
        recta = Point(desde, srid=UTM_20S).distance(Point(hasta, srid=UTM_20S))

        red = Red.desde_la_base()
        origen = red.anclar(desde)
        destino = red.anclar(hasta, establecimiento.zona.codigo)
        camino, motivo = None, None
        if origen is None:
            motivo = "lejos_de_la_red"
        elif destino is None:
            motivo = "destino_lejos_de_la_red"
        else:
            camino = red.desde(origen).camino(destino)
            if camino is None:
                motivo = "sin_camino"

        coords = camino.coords if camino else [desde, hasta]
        tipo = "linea_recta" if camino is None else "directo" if camino.directo else "red"
        linea = LineString(coords, srid=UTM_20S).transform(4326, clone=True)
        return Response({
            "type": "Feature",
            "geometry": {"type": "LineString", "coordinates": [[round(x, 7), round(y, 7)] for x, y in linea.coords]},
            "properties": {
                "codigo": establecimiento.codigo,
                # Entrada del local: el cliente dibuja hasta aquí el tramo de acceso final.
                "destino": [round(establecimiento.ubicacion.x, 7), round(establecimiento.ubicacion.y, 7)],
                "tipo": tipo,
                "motivo": motivo,
                "longitud_m": metros(camino.total if camino else recta),
                "distancia_recta_m": metros(recta),
                "recorrido_m": metros(camino and camino.recorrido),
                "acceso_origen_m": metros(camino and camino.acceso_origen),
                "acceso_destino_m": metros(camino and camino.acceso_destino),
            },
        })


class SuperficiesPorZonaView(APIView):
    """Tabla de superficies: área de cada predio y suma de las superficies de sus
    establecimientos, en m².

    Se suma por la zona asignada a cada establecimiento, sin recortar con el límite
    del predio: una superficie puede cruzar el límite de OSM (ADR-36).
    """

    def get(self, request, *args, **kwargs):
        zonas = ZonaUniversitaria.objects.annotate(
            area_predio=Area(Transform("geom", UTM_20S)),
            total_establecimientos=Count("establecimientos"),
            con_superficie=Count("establecimientos__superficie"),
            superficie_total=Sum(Area(Transform("establecimientos__superficie", UTM_20S))),
        )
        orden = list(ZonaUniversitaria.Codigo.values)  # MOD, CAM, VAL como en el frontend
        zonas = sorted(zonas, key=lambda zona: orden.index(zona.codigo))
        return Response(SuperficiesZonaSerializer(zonas, many=True).data)
