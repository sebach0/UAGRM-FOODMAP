"""
Tarea 8.2 — Valida la información geográfica cargada en PostGIS (ADR-64).

Revisa los datos tal como los sirve la aplicación y los compara con los archivos de
origen. No modifica nada: solo informa.

  ERROR  dato incorrecto que hay que corregir (el comando termina con código 1).
  AVISO  dato posible pero que conviene conocer o revisar.
  INFO   medida o recuento para el informe.

Grupos de comprobaciones (las medidas, en EPSG:32720):
  1. Geometría: ST_IsValid (con su motivo), vacías, SRID, dentro del área del
     proyecto (detecta latitud y longitud invertidas), puntos y senderos duplicados,
     superficies y senderos degenerados.
  2. Topología: establecimiento dentro de su zona (ST_Covers), punto de entrada
     respecto de su superficie, superficies de locales distintos superpuestas,
     superficie fuera del predio (permitido por ADR-36: se informa) y senderos
     dentro de su zona (5 cm de tolerancia, como la exportación de la 4.7).
  3. Atributos: código y sector coherentes con la zona, datos obligatorios,
     superficie con su criterio, horarios, precios, fechas, fotografías (el archivo
     existe) y estado de validación.
  4. Consistencia con las fuentes: lo cargado coincide con gis/geojson/ (códigos y
     geometría, ST_HausdorffDistance < 1 cm) y con los CSV del levantamiento.
  5. Exactitud posicional: distancia entre el punto GPS de campo (guardado en las
     observaciones al corregir la ubicación sobre la imagen) y la ubicación final.

Uso (PC con Docker, desde la raíz del repositorio):
    docker compose run --rm -v ./gis:/gis backend python manage.py validar_datos
    docker compose run --rm backend python manage.py validar_datos --sin-fuentes
"""

from __future__ import annotations

import csv
import json
import re
from collections import Counter
from dataclasses import dataclass
from datetime import date
from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import connection

UTM = 32720
# Margen alrededor de los predios para "dentro del área del proyecto" (grados, ~550 m).
MARGEN_AREA = 0.005
TOLERANCIA_SENDERO_M = 0.05       # redondeo a 7 decimales de los GeoJSON (tarea 4.7)
TOLERANCIA_FUENTE_M = 0.01        # misma geometría en la base y en el archivo
DUPLICADO_M = 1.0                 # dos entradas a menos de 1 m
SUPERFICIE_MINIMA_M2 = 1.0
SENDERO_MINIMO_M = 0.5
ENTRADA_LEJOS_M = 15.0            # entrada a más de 15 m de su superficie
SUPERPOSICION_M2 = 0.5
FUERA_DEL_PREDIO_M2 = 0.5
COORDENADA_CAMPO = re.compile(r"Coordenada GPS de campo:\s*(-?\d+\.\d+),\s*(-?\d+\.\d+)")

NIVELES = ("ERROR", "AVISO", "INFO")
GRUPOS = (
    "1. Geometría",
    "2. Topología",
    "3. Atributos",
    "4. Consistencia con las fuentes",
    "5. Exactitud posicional",
)


@dataclass(frozen=True)
class Hallazgo:
    grupo: str
    nivel: str
    elemento: str
    mensaje: str


def m(valor: float) -> str:
    return f"{valor:.2f}".replace(".", ",")


class Command(BaseCommand):
    help = "Valida las geometrías y los atributos cargados en PostGIS (tarea 8.2). No modifica datos."

    def add_arguments(self, parser):
        parser.add_argument(
            "--origen", type=Path, default=Path(settings.BASE_DIR).parent / "gis",
            help="Carpeta gis/ del repositorio, para comparar con las fuentes (en Docker: -v ./gis:/gis).",
        )
        parser.add_argument(
            "--sin-fuentes", action="store_true",
            help="No compara con gis/ (solo valida lo cargado en la base).",
        )

    # --- Utilidades -------------------------------------------------------------------

    def sql(self, consulta: str, parametros=()) -> list[tuple]:
        with connection.cursor() as cur:
            cur.execute(consulta, parametros)
            return cur.fetchall()

    def agregar(self, grupo: int, nivel: str, elemento: str, mensaje: str) -> None:
        self.hallazgos.append(Hallazgo(GRUPOS[grupo - 1], nivel, elemento, mensaje))

    # Capas con geometría: (nombre, tabla, columna, expresión que identifica la fila).
    CAPAS = (
        ("zona", "zones_zonauniversitaria", "geom", "codigo"),
        ("sendero", "zones_sendero", "geom", "osm_id || '-' || osm_parte"),
        ("establecimiento", "establishments_establecimiento", "ubicacion", "codigo"),
        ("superficie", "establishments_establecimiento", "superficie", "codigo"),
    )

    # --- 1. Geometría -----------------------------------------------------------------

    def geometria(self) -> None:
        for nombre, tabla, col, ident in self.CAPAS:
            filas = self.sql(
                f"SELECT {ident}, ST_IsValid({col}), ST_IsValidReason({col}), ST_IsEmpty({col}), ST_SRID({col})"
                f" FROM {tabla} WHERE {col} IS NOT NULL ORDER BY 1"
            )
            for ident_fila, valida, motivo, vacia, srid in filas:
                if not valida:
                    self.agregar(1, "ERROR", f"{nombre} {ident_fila}", f"geometría inválida: {motivo}")
                if vacia:
                    self.agregar(1, "ERROR", f"{nombre} {ident_fila}", "geometría vacía")
                if srid != 4326:
                    self.agregar(1, "ERROR", f"{nombre} {ident_fila}", f"SRID {srid}, se esperaba 4326")
            self.agregar(1, "INFO", f"{nombre}s", f"{len(filas)} geometrías revisadas")

            # Dentro del área del proyecto: la caja de los predios más un margen. Se
            # compara la caja envolvente (@), que no falla con geometrías inválidas.
            fuera = self.sql(
                f"WITH area AS (SELECT ST_SetSRID(ST_Expand(ST_Extent(geom)::geometry, %s), 4326) a"
                f" FROM zones_zonauniversitaria)"
                f" SELECT {ident}, ST_AsText(ST_PointOnSurface(ST_Envelope({col}))) FROM {tabla}, area"
                f" WHERE {col} IS NOT NULL AND NOT ({col} @ area.a) ORDER BY 1",
                [MARGEN_AREA],
            )
            for ident_fila, punto in fuera:
                self.agregar(
                    1, "ERROR", f"{nombre} {ident_fila}",
                    f"fuera del área del proyecto ({punto}); ¿latitud y longitud invertidas?",
                )

        for a, b, d in self.sql(
            "SELECT e1.codigo, e2.codigo, ST_Distance(ST_Transform(e1.ubicacion, %s), ST_Transform(e2.ubicacion, %s))"
            " FROM establishments_establecimiento e1 JOIN establishments_establecimiento e2 ON e1.codigo < e2.codigo"
            " WHERE ST_DWithin(ST_Transform(e1.ubicacion, %s), ST_Transform(e2.ubicacion, %s), %s)",
            [UTM, UTM, UTM, UTM, DUPLICADO_M],
        ):
            self.agregar(1, "AVISO", f"establecimientos {a} y {b}", f"entradas a {m(d)} m: ¿punto duplicado?")

        for a, b in self.sql(
            "SELECT s1.osm_id || '-' || s1.osm_parte, s2.osm_id || '-' || s2.osm_parte"
            " FROM zones_sendero s1 JOIN zones_sendero s2 ON s1.id < s2.id"
            " AND s1.geom && s2.geom AND ST_Equals(s1.geom, s2.geom)"
        ):
            self.agregar(1, "AVISO", f"senderos {a} y {b}", "misma geometría: ¿duplicados?")

        for codigo, area in self.sql(
            "SELECT codigo, ST_Area(ST_Transform(superficie, %s)) FROM establishments_establecimiento"
            " WHERE superficie IS NOT NULL AND ST_Area(ST_Transform(superficie, %s)) < %s",
            [UTM, UTM, SUPERFICIE_MINIMA_M2],
        ):
            self.agregar(1, "AVISO", f"superficie {codigo}", f"área de {m(area)} m²: ¿polígono degenerado?")

        for ident_fila, largo in self.sql(
            "SELECT osm_id || '-' || osm_parte, ST_Length(ST_Transform(geom, %s)) FROM zones_sendero"
            " WHERE ST_Length(ST_Transform(geom, %s)) < %s",
            [UTM, UTM, SENDERO_MINIMO_M],
        ):
            self.agregar(1, "AVISO", f"sendero {ident_fila}", f"longitud de {m(largo)} m: ¿tramo degenerado?")

    # --- 2. Topología -----------------------------------------------------------------

    def topologia(self) -> None:
        # Las operaciones de superposición (ST_Covers, ST_Intersection, ST_Difference)
        # fallan con geometrías inválidas: esas ya quedan como ERROR en el grupo 1 y
        # aquí se omiten.
        for codigo, zona in self.sql(
            "SELECT e.codigo, z.codigo FROM establishments_establecimiento e"
            " JOIN zones_zonauniversitaria z ON z.id = e.zona_id"
            " WHERE ST_IsValid(z.geom) AND NOT ST_Covers(z.geom, e.ubicacion)"
        ):
            self.agregar(2, "ERROR", f"establecimiento {codigo}", f"la entrada queda fuera de su zona {zona}")

        dentro = 0
        cerca = []
        for codigo, distancia in self.sql(
            "SELECT codigo, ST_Distance(ST_Transform(ubicacion, %s), ST_Transform(superficie, %s))"
            " FROM establishments_establecimiento WHERE superficie IS NOT NULL ORDER BY codigo",
            [UTM, UTM],
        ):
            if distancia == 0:
                dentro += 1
            elif distancia > ENTRADA_LEJOS_M:
                self.agregar(2, "AVISO", f"establecimiento {codigo}", f"la entrada está a {m(distancia)} m de su superficie")
            else:
                cerca.append(f"{codigo} {m(distancia)} m")
        self.agregar(
            2, "INFO", "entradas y superficies",
            f"{dentro} entradas dentro de su superficie; junto a ella (≤ {m(ENTRADA_LEJOS_M)} m): "
            + (", ".join(cerca) or "ninguna"),
        )

        for a, b, comun in self.sql(
            "SELECT e1.codigo, e2.codigo, ST_Area(ST_Transform(ST_Intersection(e1.superficie, e2.superficie), %s))"
            " FROM establishments_establecimiento e1 JOIN establishments_establecimiento e2 ON e1.codigo < e2.codigo"
            " WHERE e1.superficie && e2.superficie AND ST_IsValid(e1.superficie) AND ST_IsValid(e2.superficie)"
            " AND ST_Intersects(e1.superficie, e2.superficie)",
            [UTM],
        ):
            if comun > SUPERPOSICION_M2:
                self.agregar(2, "ERROR", f"superficies {a} y {b}", f"se superponen en {m(comun)} m²")

        for codigo, zona, total, fuera in self.sql(
            "SELECT e.codigo, z.codigo, ST_Area(ST_Transform(e.superficie, %s)),"
            " ST_Area(ST_Transform(ST_Difference(e.superficie, z.geom), %s))"
            " FROM establishments_establecimiento e JOIN zones_zonauniversitaria z ON z.id = e.zona_id"
            " WHERE ST_IsValid(e.superficie) AND ST_IsValid(z.geom) ORDER BY e.codigo",
            [UTM, UTM],
        ):
            if fuera >= total - SUPERPOSICION_M2:
                self.agregar(2, "ERROR", f"superficie {codigo}", f"no toca su zona {zona}")
            elif fuera > FUERA_DEL_PREDIO_M2:
                self.agregar(
                    2, "AVISO", f"superficie {codigo}",
                    f"{m(fuera)} m² ({m(100 * fuera / total)} %) fuera del límite OSM de {zona}; permitido (ADR-36)",
                )

        for ident_fila, zona in self.sql(
            "SELECT s.osm_id || '-' || s.osm_parte, z.codigo FROM zones_sendero s"
            " JOIN zones_zonauniversitaria z ON z.id = s.zona_id"
            " WHERE ST_IsValid(z.geom)"
            " AND NOT ST_Covers(ST_Buffer(ST_Transform(z.geom, %s), %s), ST_Transform(s.geom, %s))",
            [UTM, TOLERANCIA_SENDERO_M, UTM],
        ):
            self.agregar(2, "ERROR", f"sendero {ident_fila}", f"sale de su zona {zona}")

    # --- 3. Atributos -----------------------------------------------------------------

    def atributos(self) -> None:
        hoy = date.today()
        filas = self.sql(
            "SELECT e.codigo, z.codigo, e.sector, e.nombre, e.referencia_ubicacion, e.fecha_levantamiento,"
            " e.superficie IS NOT NULL, e.superficie_criterio, e.superficie_confianza, e.estado_validacion"
            " FROM establishments_establecimiento e JOIN zones_zonauniversitaria z ON z.id = e.zona_id"
            " ORDER BY e.codigo"
        )
        sin_nombre = []
        for codigo, zona, sector, nombre, referencia, fecha, con_sup, criterio, confianza, _ in filas:
            elemento = f"establecimiento {codigo}"
            if not codigo.startswith(f"{zona}-"):
                self.agregar(3, "ERROR", elemento, f"el código no empieza por {zona}-, su zona")
            if not sector.startswith(f"{zona}-"):
                self.agregar(3, "ERROR", elemento, f"el sector {sector} no pertenece a la zona {zona}")
            if not nombre:
                sin_nombre.append(codigo)
            if not referencia:
                self.agregar(3, "AVISO", elemento, "sin referencia de ubicación")
            if fecha > hoy:
                self.agregar(3, "ERROR", elemento, f"fecha de levantamiento futura ({fecha})")
            if con_sup and (not criterio or not confianza):
                self.agregar(3, "ERROR", elemento, "superficie sin criterio o sin confianza")
            if not con_sup and (criterio or confianza):
                self.agregar(3, "AVISO", elemento, "criterio de superficie sin superficie")
        if sin_nombre:
            self.agregar(3, "INFO", "establecimientos sin nombre visible", ", ".join(sin_nombre) + " (permitido)")

        estados = Counter(f[9] for f in filas)
        self.agregar(3, "INFO", "estado de validación", ", ".join(f"{e}: {n}" for e, n in sorted(estados.items())))
        if estados.get("pendiente"):
            self.agregar(3, "AVISO", "estado de validación", f"{estados['pendiente']} establecimientos pendientes de validar")

        # Horarios: días válidos, cierre posterior, franjas del mismo día que se pisan.
        for codigo, dia, apertura, cierre in self.sql(
            "SELECT e.codigo, h.dia, h.hora_apertura, h.hora_cierre FROM establishments_horario h"
            " JOIN establishments_establecimiento e ON e.id = h.establecimiento_id"
            " WHERE h.dia NOT BETWEEN 1 AND 7 OR h.hora_cierre <= h.hora_apertura"
        ):
            self.agregar(3, "ERROR", f"establecimiento {codigo}", f"horario inválido: día {dia}, {apertura}–{cierre}")
        for codigo, dia in self.sql(
            "SELECT e.codigo, h1.dia FROM establishments_horario h1"
            " JOIN establishments_horario h2 ON h1.establecimiento_id = h2.establecimiento_id"
            " AND h1.dia = h2.dia AND h1.id < h2.id AND h1.hora_apertura < h2.hora_cierre AND h2.hora_apertura < h1.hora_cierre"
            " JOIN establishments_establecimiento e ON e.id = h1.establecimiento_id"
        ):
            self.agregar(3, "AVISO", f"establecimiento {codigo}", f"franjas superpuestas el día {dia}")
        for (codigo,) in self.sql(
            "SELECT codigo FROM establishments_establecimiento e"
            " WHERE NOT EXISTS (SELECT 1 FROM establishments_horario h WHERE h.establecimiento_id = e.id) ORDER BY codigo"
        ):
            self.agregar(3, "AVISO", f"establecimiento {codigo}", "sin horario registrado")

        for codigo, producto, precio, fecha in self.sql(
            "SELECT e.codigo, p.producto, p.precio_bs, p.fecha_consulta FROM establishments_precioreferencial p"
            " JOIN establishments_establecimiento e ON e.id = p.establecimiento_id"
            " WHERE p.precio_bs <= 0 OR p.fecha_consulta > %s",
            [hoy],
        ):
            self.agregar(3, "ERROR", f"establecimiento {codigo}", f"precio inválido: {producto}, Bs {precio}, {fecha}")

        # Fotografías: el archivo existe en MEDIA_ROOT y cada local tiene su fachada.
        media = Path(settings.MEDIA_ROOT)
        fotos = self.sql(
            "SELECT e.codigo, f.imagen, f.tipo FROM establishments_fotografia f"
            " JOIN establishments_establecimiento e ON e.id = f.establecimiento_id ORDER BY 1, 2"
        )
        for codigo, imagen, _ in fotos:
            if not (media / imagen).is_file():
                self.agregar(3, "ERROR", f"establecimiento {codigo}", f"falta el archivo de la foto {imagen}")
        con_fachada = {codigo for codigo, _, tipo in fotos if tipo == "fachada"}
        sin_fachada = [f[0] for f in filas if f[0] not in con_fachada]
        if sin_fachada:
            self.agregar(3, "AVISO", "fotografías", "sin foto de fachada: " + ", ".join(sin_fachada))
        self.agregar(3, "INFO", "fotografías", f"{len(fotos)} fotos; archivos en {media}")

    # --- 4. Consistencia con las fuentes ----------------------------------------------

    def comparar_capa(self, nombre: str, ruta: Path, clave_archivo, tabla: str, col: str, ident: str) -> None:
        if not ruta.is_file():
            self.agregar(4, "AVISO", nombre, f"no se comparó: no existe {ruta}")
            return
        archivo = {clave_archivo(f): f["geometry"] for f in json.loads(ruta.read_text(encoding="utf-8"))["features"]}
        base = {str(k) for (k,) in self.sql(f"SELECT {ident} FROM {tabla} WHERE {col} IS NOT NULL")}
        for clave in sorted(set(archivo) - base):
            self.agregar(4, "ERROR", f"{nombre} {clave}", f"está en {ruta.name} pero no en la base")
        for clave in sorted(base - set(archivo)):
            self.agregar(4, "ERROR", f"{nombre} {clave}", f"está en la base pero no en {ruta.name}")
        maxima = 0.0
        for clave in sorted(base & set(archivo)):
            ((d,),) = self.sql(
                f"SELECT ST_HausdorffDistance(ST_Transform({col}, %s),"
                f" ST_Transform(ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326), %s)) FROM {tabla} WHERE {ident} = %s",
                [UTM, json.dumps(archivo[clave]), UTM, clave],
            )
            maxima = max(maxima, d)
            if d > TOLERANCIA_FUENTE_M:
                self.agregar(4, "ERROR", f"{nombre} {clave}", f"la geometría difiere {m(d)} m de {ruta.name}")
        self.agregar(
            4, "INFO", f"{nombre}s",
            f"{len(base & set(archivo))} iguales a {ruta.name} (diferencia máxima {m(maxima * 100)} cm)",
        )

    def leer_csv(self, ruta: Path) -> list[dict] | None:
        if not ruta.is_file():
            return None
        with ruta.open(encoding="utf-8-sig", newline="") as f:
            return list(csv.DictReader(f))

    def fuentes(self, origen: Path) -> None:
        geojson = origen / "geojson"
        self.comparar_capa("zona", geojson / "zonas.geojson", lambda f: f["properties"]["zona"],
                           "zones_zonauniversitaria", "geom", "codigo")
        self.comparar_capa("sendero", geojson / "senderos.geojson",
                           lambda f: f"{f['properties']['osm_id']}-{f['properties']['osm_parte']}",
                           "zones_sendero", "geom", "osm_id || '-' || osm_parte")
        self.comparar_capa("establecimiento", geojson / "establecimientos.geojson", lambda f: f["properties"]["codigo"],
                           "establishments_establecimiento", "ubicacion", "codigo")
        self.comparar_capa("superficie", geojson / "superficies.geojson", lambda f: f["properties"]["codigo"],
                           "establishments_establecimiento", "superficie", "codigo")

        # Atributos de los puntos: los del GeoJSON final contra la base.
        ruta = geojson / "establecimientos.geojson"
        if ruta.is_file():
            base = {
                c: dict(zip(("zona", "sector", "nombre", "categoria", "estado_validacion"), resto))
                for c, *resto in self.sql(
                    "SELECT e.codigo, z.codigo, e.sector, e.nombre, c.codigo, e.estado_validacion"
                    " FROM establishments_establecimiento e JOIN zones_zonauniversitaria z ON z.id = e.zona_id"
                    " JOIN establishments_categoria c ON c.id = e.categoria_id"
                )
            }
            for f in json.loads(ruta.read_text(encoding="utf-8"))["features"]:
                p = f["properties"]
                fila = base.get(p["codigo"])
                if not fila:
                    continue
                for campo, valor in fila.items():
                    esperado = p.get(campo) or ""
                    if (valor or "") != esperado:
                        self.agregar(4, "ERROR", f"establecimiento {p['codigo']}",
                                     f"{campo}: «{valor}» en la base, «{esperado}» en {ruta.name}")

        # CSV del levantamiento: cuántas filas por establecimiento.
        levantamiento = origen / "raw" / "levantamiento"
        for archivo, tabla in (("horarios", "establishments_horario"),
                               ("precios", "establishments_precioreferencial"),
                               ("fotografias", "establishments_fotografia")):
            filas = self.leer_csv(levantamiento / f"{archivo}.csv")
            if filas is None:
                self.agregar(4, "AVISO", f"{archivo}.csv", "no se comparó: no existe")
                continue
            en_csv = Counter(f["codigo_establecimiento"].strip() for f in filas)
            en_base = Counter(dict(self.sql(
                f"SELECT e.codigo, count(*) FROM {tabla} t"
                " JOIN establishments_establecimiento e ON e.id = t.establecimiento_id GROUP BY e.codigo"
            )))
            distintos = sorted(c for c in set(en_csv) | set(en_base) if en_csv[c] != en_base[c])
            nivel = "AVISO" if archivo == "fotografias" else "ERROR"  # sin fotos, el importador las omite
            for c in distintos:
                self.agregar(4, nivel, f"{archivo}.csv", f"{c}: {en_csv[c]} filas en el CSV, {en_base[c]} en la base")
            if not distintos:
                self.agregar(4, "INFO", f"{archivo}.csv", f"{sum(en_csv.values())} filas, iguales a la base")

        filas = self.leer_csv(levantamiento / "establecimientos.csv")
        if filas is not None:
            en_csv = {f["codigo"].strip() for f in filas}
            en_base = {c for (c,) in self.sql("SELECT codigo FROM establishments_establecimiento")}
            if en_csv != en_base:
                self.agregar(4, "ERROR", "establecimientos.csv",
                             f"códigos distintos de la base: {sorted(en_csv ^ en_base)}")
            else:
                self.agregar(4, "INFO", "establecimientos.csv", f"{len(en_csv)} códigos, iguales a la base")

    # --- 5. Exactitud posicional ------------------------------------------------------

    def exactitud(self) -> None:
        distancias = []
        for codigo, observaciones, lon, lat in self.sql(
            "SELECT codigo, observaciones, ST_X(ubicacion), ST_Y(ubicacion) FROM establishments_establecimiento ORDER BY codigo"
        ):
            coincidencia = COORDENADA_CAMPO.search(observaciones or "")
            if not coincidencia:
                continue
            lat_campo, lon_campo = (float(v) for v in coincidencia.groups())
            ((d,),) = self.sql(
                "SELECT ST_Distance(ST_Transform(ST_SetSRID(ST_MakePoint(%s, %s), 4326), %s),"
                " ST_Transform(ST_SetSRID(ST_MakePoint(%s, %s), 4326), %s))",
                [lon_campo, lat_campo, UTM, lon, lat, UTM],
            )
            distancias.append(d)
            self.agregar(5, "INFO", f"establecimiento {codigo}", f"GPS de campo a {m(d)} m de la ubicación corregida")
        if distancias:
            self.agregar(
                5, "INFO", "resumen",
                f"{len(distancias)} ubicaciones corregidas sobre la imagen: mínimo {m(min(distancias))} m,"
                f" media {m(sum(distancias) / len(distancias))} m, máximo {m(max(distancias))} m",
            )
        else:
            self.agregar(5, "INFO", "resumen", "ninguna ubicación corregida sobre la imagen")

    # --- Informe ----------------------------------------------------------------------

    def handle(self, *args, origen: Path, sin_fuentes: bool, **opciones):
        self.hallazgos: list[Hallazgo] = []
        self.geometria()
        self.topologia()
        self.atributos()
        if sin_fuentes:
            self.agregar(4, "AVISO", "fuentes", "no se compararon (--sin-fuentes)")
        elif not (Path(origen) / "geojson").is_dir():
            self.agregar(4, "AVISO", "fuentes", f"no se compararon: {origen} no tiene geojson/ (montar con -v ./gis:/gis)")
        else:
            self.fuentes(Path(origen))
        self.exactitud()

        for grupo in GRUPOS:
            self.stdout.write(self.style.MIGRATE_HEADING(grupo))
            del_grupo = [h for h in self.hallazgos if h.grupo == grupo]
            for nivel in NIVELES:
                for h in (h for h in del_grupo if h.nivel == nivel):
                    estilo = {"ERROR": self.style.ERROR, "AVISO": self.style.WARNING}.get(nivel, str)
                    self.stdout.write(f"  {estilo(nivel.ljust(5))} {h.elemento}: {h.mensaje}")
        cuenta = Counter(h.nivel for h in self.hallazgos)
        resumen = f"Resumen: {cuenta['ERROR']} errores, {cuenta['AVISO']} avisos, {cuenta['INFO']} datos informativos."
        self.stdout.write(resumen)
        if cuenta["ERROR"]:
            raise CommandError(f"La validación encontró {cuenta['ERROR']} errores.")
        self.stdout.write(self.style.SUCCESS("Sin errores."))
