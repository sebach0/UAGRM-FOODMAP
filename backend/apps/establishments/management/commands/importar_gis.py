"""
UAGRM FoodMap — Tarea 5.4: importa la información geográfica a PostGIS.

Origen (carpeta gis/ del repositorio, ver gis/geojson/README.md):
  - fixtures/categorias.json de esta app        -> Categoria (ficha, sección 1.7)
  - geojson/zonas.geojson                         -> ZonaUniversitaria
  - geojson/senderos.geojson                      -> Sendero
  - geojson/establecimientos.geojson              -> Establecimiento (punto)
  - geojson/superficies.geojson                   -> Establecimiento (superficie, por código)
  - raw/levantamiento/horarios.csv                -> Horario
  - raw/levantamiento/precios.csv                 -> PrecioReferencial
  - raw/levantamiento/ambientes.csv               -> Ambiente
  - raw/levantamiento/fotografias.csv + raw/fotos/ -> Fotografia (solo si existe raw/fotos/)

Comportamiento:
  - Todo o nada: una sola transacción; ante cualquier error no queda nada a medias.
  - Cada registro pasa por full_clean(): las mismas reglas que el Admin (punto dentro de
    su zona, código y sector coherentes con la zona, restricciones de la base).
  - Se puede repetir: cada registro se busca por su clave natural y se actualiza si ya
    existe, así los identificadores internos no cambian. Nada se borra: los registros que
    están en la base y no en los archivos solo se informan.
  - "s/d" (sin dato) se guarda como NULL o como texto vacío, según el campo (ADR-42).
  - No se importan los campos derivados (partes de las zonas, longitud_m de los senderos):
    se calculan en PostGIS (ADR-43).

Uso (PC con Docker, desde la raíz del repositorio):
    docker compose run --rm -v ./gis:/gis backend python manage.py importar_gis --origen /gis
    docker compose run --rm -v ./gis:/gis backend python manage.py importar_gis --origen /gis --simular
"""

from __future__ import annotations

import csv
import json
import unicodedata
from pathlib import Path

from django.conf import settings
from django.contrib.gis.geos import GEOSGeometry
from django.core.exceptions import ValidationError
from django.core.files import File
from django.core.management.base import BaseCommand, CommandError
from django.db import models, transaction

from apps.establishments.models import (
    Ambiente,
    Categoria,
    Establecimiento,
    Fotografia,
    Horario,
    PrecioReferencial,
)
from apps.zones.models import Sendero, ZonaUniversitaria

SIN_DATO = "s/d"
DIAS = {"lunes": 1, "martes": 2, "miercoles": 3, "jueves": 4, "viernes": 5, "sabado": 6, "domingo": 7}
FIXTURE_CATEGORIAS = Path(__file__).resolve().parents[2] / "fixtures" / "categorias.json"


class Simulacion(Exception):
    """Se lanza al final de --simular para revertir la transacción."""


def sin_tildes(texto: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", texto) if unicodedata.category(c) != "Mn")


def valor(modelo: type[models.Model], campo: str, dato):
    """Sin dato (None, vacío o "s/d") -> NULL si el campo lo admite; si no, texto vacío."""
    if dato is None or (isinstance(dato, str) and dato.strip() in ("", SIN_DATO)):
        return None if modelo._meta.get_field(campo).null else ""
    return dato.strip() if isinstance(dato, str) else dato


def geometria(geojson: dict) -> GEOSGeometry:
    return GEOSGeometry(json.dumps(geojson), srid=4326)


def leer_geojson(ruta: Path) -> list[dict]:
    if not ruta.exists():
        raise CommandError(f"No existe {ruta}")
    return json.loads(ruta.read_text(encoding="utf-8"))["features"]


def leer_csv(ruta: Path) -> list[dict]:
    if not ruta.exists():
        raise CommandError(f"No existe {ruta}")
    with ruta.open(encoding="utf-8-sig", newline="") as archivo:
        return [fila for fila in csv.DictReader(archivo) if any((v or "").strip() for v in fila.values())]


class Command(BaseCommand):
    help = "Importa zonas, senderos, establecimientos y sus tablas asociadas desde la carpeta gis/."

    def add_arguments(self, parser):
        parser.add_argument(
            "--origen", type=Path, default=Path(settings.BASE_DIR).parent / "gis",
            help="Carpeta gis/ del repositorio (en Docker se monta con -v ./gis:/gis).",
        )
        parser.add_argument(
            "--simular", action="store_true",
            help="Hace toda la importación y la valida, pero revierte al final (no cambia la base).",
        )

    # --- Guardado con validación --------------------------------------------------------

    def guardar(self, modelo, clave: dict, valores: dict, contexto: str):
        """Crea o actualiza por clave natural, validando con full_clean()."""
        obj = modelo.objects.filter(**clave).first()
        creado = obj is None
        if creado:
            obj = modelo(**clave)
        for campo, dato in valores.items():
            setattr(obj, campo, dato)
        try:
            obj.full_clean()
        except ValidationError as error:
            raise CommandError(f"{contexto}: {error.message_dict}") from error
        obj.save()
        self.resumen.setdefault(modelo._meta.verbose_name_plural, [0, 0])[0 if creado else 1] += 1
        return obj

    # --- Importación por entidad -------------------------------------------------------

    def importar_categorias(self) -> dict[str, Categoria]:
        for item in json.loads(FIXTURE_CATEGORIAS.read_text(encoding="utf-8")):
            campos = item["fields"]
            self.guardar(Categoria, {"codigo": campos["codigo"]},
                         {k: v for k, v in campos.items() if k != "codigo"}, f"categoría {campos['codigo']}")
        return {c.codigo: c for c in Categoria.objects.all()}

    def importar_zonas(self, origen: Path) -> dict[str, ZonaUniversitaria]:
        for f in leer_geojson(origen / "geojson" / "zonas.geojson"):
            p = f["properties"]
            self.guardar(ZonaUniversitaria, {"codigo": p["zona"]}, {
                "nombre": p["nombre_zona"],
                "geom": geometria(f["geometry"]),
                "fuentes_osm": p.get("fuentes_osm") or [],
                "fuente": p["fuente"],
                "fecha_descarga": valor(ZonaUniversitaria, "fecha_descarga", p.get("fecha_descarga")),
                "licencia": p["licencia"],
                "atribucion": p["atribucion"],
                "estado": p["estado"],
                "validacion": valor(ZonaUniversitaria, "validacion", p.get("validacion")),
            }, f"zona {p['zona']}")
        return {z.codigo: z for z in ZonaUniversitaria.objects.all()}

    def importar_senderos(self, origen: Path, zonas: dict) -> set:
        claves = set()
        for f in leer_geojson(origen / "geojson" / "senderos.geojson"):
            p = f["properties"]
            clave = {"osm_id": p["osm_id"], "osm_parte": p["osm_parte"]}
            claves.add((p["osm_id"], p["osm_parte"]))
            self.guardar(Sendero, clave, {
                "zona": self.buscar(zonas, p["zona"], f"sendero {f.get('id')}: zona"),
                "geom": geometria(f["geometry"]),
                **{c: valor(Sendero, c, p.get(c)) for c in (
                    "tipo", "highway", "superficie", "nombre", "osm_version",
                    "osm_fecha_edicion", "fuente", "fecha_descarga", "licencia", "atribucion")},
            }, f"sendero {f.get('id')}")
        return claves

    def importar_establecimientos(self, origen: Path, zonas: dict, categorias: dict) -> dict[str, Establecimiento]:
        superficies = {f["properties"]["codigo"]: f for f in leer_geojson(origen / "geojson" / "superficies.geojson")}
        puntos = leer_geojson(origen / "geojson" / "establecimientos.geojson")
        sobrantes = set(superficies) - {f["properties"]["codigo"] for f in puntos}
        if sobrantes:
            raise CommandError(f"Superficies sin establecimiento: {sorted(sobrantes)}")
        simples = (
            "sector", "nombre", "referencia_ubicacion", "fecha_levantamiento", "precision_gps_m", "app_gps",
            "largo_m", "ancho_m", "metodo_medicion", "cobertura", "capacidad_personas", "tipo_oferta",
            "atiende_vacaciones", "estado_validacion", "observaciones",
        )
        for f in puntos:
            p = f["properties"]
            codigo = p["codigo"]
            valores = {c: valor(Establecimiento, c, p.get(c)) for c in simples}
            valores["zona"] = self.buscar(zonas, p["zona"], f"establecimiento {codigo}: zona")
            valores["categoria"] = self.buscar(categorias, p["categoria"], f"establecimiento {codigo}: categoría")
            valores["ubicacion"] = geometria(f["geometry"])
            sup = superficies.get(codigo)
            sp = sup["properties"] if sup else {}
            valores["superficie"] = geometria(sup["geometry"]) if sup else None
            valores["superficie_criterio"] = valor(Establecimiento, "superficie_criterio", sp.get("criterio"))
            valores["superficie_confianza"] = valor(Establecimiento, "superficie_confianza", sp.get("confianza"))
            valores["superficie_fuente_imagen"] = valor(Establecimiento, "superficie_fuente_imagen", sp.get("fuente_imagen"))
            valores["superficie_observaciones"] = valor(Establecimiento, "superficie_observaciones", sp.get("observaciones"))
            self.guardar(Establecimiento, {"codigo": codigo}, valores, f"establecimiento {codigo}")
        return {e.codigo: e for e in Establecimiento.objects.all()}

    def importar_horarios(self, levantamiento: Path, establecimientos: dict) -> None:
        for n, fila in enumerate(leer_csv(levantamiento / "horarios.csv"), start=2):
            contexto = f"horarios.csv, fila {n}"
            dia = DIAS.get(sin_tildes(fila["dia"].strip().lower()))
            if dia is None:
                raise CommandError(f"{contexto}: día desconocido {fila['dia']!r}")
            est = self.buscar(establecimientos, fila["codigo_establecimiento"], contexto)
            self.guardar(Horario, {"establecimiento": est, "dia": dia, "hora_apertura": fila["hora_apertura"]},
                         {"hora_cierre": fila["hora_cierre"]}, contexto)

    def importar_precios(self, levantamiento: Path, establecimientos: dict) -> None:
        for n, fila in enumerate(leer_csv(levantamiento / "precios.csv"), start=2):
            contexto = f"precios.csv, fila {n}"
            est = self.buscar(establecimientos, fila["codigo_establecimiento"], contexto)
            self.guardar(PrecioReferencial, {"establecimiento": est, "producto": fila["producto"].strip()},
                         {"precio_bs": fila["precio_bs"], "fecha_consulta": fila["fecha_consulta"]}, contexto)

    def importar_ambientes(self, levantamiento: Path, establecimientos: dict) -> None:
        for n, fila in enumerate(leer_csv(levantamiento / "ambientes.csv"), start=2):
            contexto = f"ambientes.csv, fila {n}"
            est = self.buscar(establecimientos, fila["codigo_establecimiento"], contexto)
            self.guardar(Ambiente, {"establecimiento": est, "numero": fila["numero"]}, {
                "tipo": fila["tipo_ambiente"].strip(),
                **{c: valor(Ambiente, c, fila.get(c)) for c in ("largo_m", "ancho_m", "observaciones")},
            }, contexto)

    def importar_fotografias(self, origen: Path, establecimientos: dict, simular: bool) -> None:
        filas = leer_csv(origen / "raw" / "levantamiento" / "fotografias.csv")
        carpeta = origen / "raw" / "fotos"
        if not carpeta.is_dir():
            self.avisos.append(f"{len(filas)} fotografías omitidas: no existe {carpeta} (fotos reducidas y sin rostros).")
            return
        for n, fila in enumerate(filas, start=2):
            contexto = f"fotografias.csv, fila {n}"
            est = self.buscar(establecimientos, fila["codigo_establecimiento"], contexto)
            archivo = carpeta / fila["archivo"].strip()
            if not archivo.exists():
                self.avisos.append(f"{contexto}: omitida, no existe {archivo.name}")
                continue
            # "fachada (cartel en el acceso)" -> tipo "fachada", descripción "cartel en el acceso".
            tipo, _, detalle = fila["descripcion"].strip().partition(" ")
            valores = {"tipo": tipo, "descripcion": detalle.strip().strip("()").strip(), "fecha": fila["fecha"]}
            nombre = f"fotos/{archivo.name}"
            existente = Fotografia.objects.filter(establecimiento=est, imagen=nombre).first()
            if existente:
                # Ya importada: se actualizan los datos, el archivo no se vuelve a copiar.
                self.guardar(Fotografia, {"pk": existente.pk}, valores, contexto)
                continue
            foto = Fotografia(establecimiento=est, imagen=nombre, **valores)
            try:
                foto.full_clean()
            except ValidationError as error:
                raise CommandError(f"{contexto}: {error.message_dict}") from error
            if not simular:
                # Copia el archivo a MEDIA_ROOT/fotos/. En --simular no se copia nada, porque
                # revertir la transacción no borra archivos del disco.
                with archivo.open("rb") as datos:
                    foto.imagen.save(archivo.name, File(datos), save=False)
                foto.save()
            self.resumen.setdefault(Fotografia._meta.verbose_name_plural, [0, 0])[0] += 1

    @staticmethod
    def buscar(tabla: dict, clave: str, contexto: str):
        try:
            return tabla[clave]
        except KeyError:
            raise CommandError(f"{contexto}: no existe {clave!r}") from None

    # --- Orquestación ----------------------------------------------------------------

    def handle(self, *args, origen: Path, simular: bool, **opciones):
        origen = Path(origen)
        if not (origen / "geojson").is_dir():
            raise CommandError(f"{origen} no parece la carpeta gis/ (falta geojson/). Montarla con -v ./gis:/gis.")
        levantamiento = origen / "raw" / "levantamiento"
        self.resumen: dict[str, list[int]] = {}
        self.avisos: list[str] = []

        try:
            with transaction.atomic():
                categorias = self.importar_categorias()
                zonas = self.importar_zonas(origen)
                claves_senderos = self.importar_senderos(origen, zonas)
                establecimientos = self.importar_establecimientos(origen, zonas, categorias)
                self.importar_horarios(levantamiento, establecimientos)
                self.importar_precios(levantamiento, establecimientos)
                self.importar_ambientes(levantamiento, establecimientos)
                self.importar_fotografias(origen, establecimientos, simular)
                self.informar(origen, claves_senderos)
                if simular:
                    raise Simulacion
        except Simulacion:
            self.stdout.write(self.style.WARNING("Simulación: la transacción se revirtió; la base no cambió."))
            return
        self.stdout.write(self.style.SUCCESS("Importación completada."))

    def informar(self, origen: Path, claves_senderos: set) -> None:
        self.stdout.write(f"Origen: {origen}")
        for nombre, (creados, actualizados) in self.resumen.items():
            self.stdout.write(f"  {nombre:22} {creados:4} creados  {actualizados:4} actualizados")
        en_archivos = {
            "zonas universitarias": {f["properties"]["zona"] for f in leer_geojson(origen / "geojson" / "zonas.geojson")},
            "establecimientos": {f["properties"]["codigo"] for f in leer_geojson(origen / "geojson" / "establecimientos.geojson")},
        }
        sobrantes = {
            "zonas universitarias": set(ZonaUniversitaria.objects.values_list("codigo", flat=True)) - en_archivos["zonas universitarias"],
            "establecimientos": set(Establecimiento.objects.values_list("codigo", flat=True)) - en_archivos["establecimientos"],
            "senderos": set(Sendero.objects.values_list("osm_id", "osm_parte")) - claves_senderos,
        }
        for nombre, claves in sobrantes.items():
            if claves:
                self.avisos.append(f"{len(claves)} {nombre} en la base que no están en los archivos (no se borran).")
        for aviso in self.avisos:
            self.stdout.write(self.style.WARNING(f"  AVISO: {aviso}"))
