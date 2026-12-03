"""
UAGRM FoodMap — Tarea 4.7: exportación de las capas finales a gis/geojson/.

Lee las capas de trabajo de gis/processed/, las valida y, solo si todo es correcto,
escribe las capas finales (EPSG:4326, RFC 7946) y el manifiesto gis/geojson/README.md.
Si encuentra un error, no escribe nada.

Validaciones:
  - Estructura (Python): FeatureCollection, tipo de geometría esperado, coordenadas en
    el rango del proyecto, anillos cerrados y orientados según RFC 7946 (exterior
    antihorario, huecos horarios), identificadores únicos, campos obligatorios y
    referencias entre capas (zona y código existentes).
  - Geometría (PostGIS): ST_IsValid, no vacías y relación con su zona:
      establecimientos dentro de su zona (ST_Covers);
      superficies que intersecan su zona (ADR-36: pertenencia por la entrada);
      senderos dentro de su zona, con tolerancia de 5 cm por el redondeo a 7 decimales.

Uso (PC con Docker, desde la raíz del repositorio; Python 3.12 + psycopg de la imagen del backend):
    docker compose run --rm -v ./gis:/repo/gis -w /repo backend python gis/scripts/exportar_geojson.py
"""

from __future__ import annotations

import argparse
import copy
import datetime as dt
import json
import sys
from dataclasses import dataclass
from pathlib import Path

from senderos_osm import conectar  # conexión por variables POSTGRES_*

RAIZ = Path(__file__).resolve().parents[2]
PROCESADOS = RAIZ / "gis" / "processed"
FINALES = RAIZ / "gis" / "geojson"

LON = (-64.0, -62.0)
LAT = (-18.0, -17.0)
TOLERANCIA_SENDEROS_M = 0.05


@dataclass(frozen=True)
class Capa:
    final: str
    origen: str
    geometria: str
    clave: str  # propiedad que identifica cada elemento
    obligatorios: tuple[str, ...]
    descripcion: str
    fuente: str
    licencia: str


CAPAS = (
    Capa("zonas", "predios_osm", "MultiPolygon", "zona",
         ("zona", "nombre_zona", "partes", "fuentes_osm", "licencia", "atribucion", "estado"),
         "Predios universitarios: MOD (Ciudadela + Facultad del Hábitat), CAM y VAL.",
         "OpenStreetMap (Overpass API), tareas 3.1 y 4.3.",
         "ODbL 1.0 — © colaboradores de OpenStreetMap"),
    Capa("establecimientos", "establecimientos", "Point", "codigo",
         ("codigo", "zona", "sector", "nombre", "categoria", "estado_validacion"),
         "Lugares de comida y comedores (ubicación en la entrada principal).",
         "Levantamiento en campo (2026-12-02); 10 de 13 ubicaciones corregidas sobre imagen satelital (tareas 4.2 y 4.3).",
         "Datos propios del proyecto"),
    Capa("superficies", "superficies_establecimientos", "MultiPolygon", "codigo",
         ("codigo", "criterio", "confianza", "fuente_imagen"),
         "Superficie física de cada establecimiento (contorno visible o estimado).",
         "Digitalización en QGIS sobre Esri World Imagery (tarea 4.3).",
         "Datos propios del proyecto; trazados sobre imagen de Esri, Maxar, Earthstar Geographics y la comunidad de usuarios de SIG (ver ADR-36)"),
    Capa("senderos", "senderos_osm", "LineString", None,
         ("zona", "tipo", "highway", "osm_id", "longitud_m", "licencia", "atribucion"),
         "Vías internas de los predios: peatonales y vehiculares internas.",
         "OpenStreetMap (Overpass API) recortado por zona en PostGIS (tarea 4.4).",
         "ODbL 1.0 — © colaboradores de OpenStreetMap"),
)


class ErrorDeValidacion(Exception):
    pass


def area_con_signo(anillo: list) -> float:
    return sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(anillo, anillo[1:])) / 2


def validar_posiciones(posiciones: list, donde: str, errores: list[str]) -> None:
    for x, y in ((p[0], p[1]) for p in posiciones):
        if not (LON[0] < x < LON[1] and LAT[0] < y < LAT[1]):
            errores.append(f"{donde}: coordenada fuera de rango ({x}, {y})")
            return


def validar_geometria(geom: dict, esperado: str, donde: str, errores: list[str]) -> None:
    if not geom or geom.get("type") != esperado:
        errores.append(f"{donde}: geometría {geom and geom.get('type')} (se esperaba {esperado})")
        return
    c = geom["coordinates"]
    if esperado == "Point":
        validar_posiciones([c], donde, errores)
    elif esperado == "LineString":
        if len(c) < 2:
            errores.append(f"{donde}: línea con menos de 2 vértices")
        validar_posiciones(c, donde, errores)
    elif esperado == "MultiPolygon":
        for i, poligono in enumerate(c):
            for j, anillo in enumerate(poligono):
                if len(anillo) < 4 or anillo[0] != anillo[-1]:
                    errores.append(f"{donde}: anillo {i}.{j} no cerrado o con menos de 4 posiciones")
                    continue
                antihorario = area_con_signo(anillo) > 0
                if antihorario != (j == 0):  # RFC 7946 §3.1.6
                    errores.append(f"{donde}: anillo {i}.{j} con orientación contraria a RFC 7946")
                validar_posiciones(anillo, donde, errores)


def validar_estructura(capas: dict[str, dict]) -> list[str]:
    errores: list[str] = []
    for capa in CAPAS:
        coleccion = capas[capa.final]
        if coleccion.get("type") != "FeatureCollection" or "crs" in coleccion:
            errores.append(f"{capa.final}: no es una FeatureCollection RFC 7946 (tipo o miembro 'crs')")
            continue
        claves = []
        for n, f in enumerate(coleccion["features"]):
            p = f.get("properties") or {}
            donde = f"{capa.final}[{p.get(capa.clave) if capa.clave else f.get('id', n)}]"
            faltan = [campo for campo in capa.obligatorios if campo not in p]
            if faltan:
                errores.append(f"{donde}: faltan campos {faltan}")
            validar_geometria(f.get("geometry"), capa.geometria, donde, errores)
            claves.append(p.get(capa.clave) if capa.clave else f.get("id"))
        repetidas = {c for c in claves if claves.count(c) > 1}
        if repetidas:
            errores.append(f"{capa.final}: identificadores repetidos {sorted(repetidas)}")

    zonas = {f["properties"]["zona"] for f in capas["zonas"]["features"]}
    codigos = {f["properties"]["codigo"] for f in capas["establecimientos"]["features"]}
    for capa in ("establecimientos", "senderos"):
        otras = {f["properties"]["zona"] for f in capas[capa]["features"]} - zonas
        if otras:
            errores.append(f"{capa}: zonas inexistentes {sorted(otras)}")
    huerfanas = {f["properties"]["codigo"] for f in capas["superficies"]["features"]} - codigos
    if huerfanas:
        errores.append(f"superficies: códigos sin establecimiento {sorted(huerfanas)}")
    return errores


def validar_postgis(capas: dict[str, dict]) -> list[str]:
    geo = "ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326)"
    with conectar() as conexion, conexion.cursor() as cur:
        cur.execute("CREATE TEMP TABLE c (capa text, clave text, zona text, g geometry)")
        for capa in CAPAS:
            for n, f in enumerate(capas[capa.final]["features"]):
                p = f["properties"]
                zona = p.get("zona")
                if capa.final == "superficies":
                    zona = next(e["properties"]["zona"] for e in capas["establecimientos"]["features"]
                                if e["properties"]["codigo"] == p["codigo"])
                clave = str(p.get(capa.clave) if capa.clave else f.get("id", n))
                cur.execute(f"INSERT INTO c VALUES (%s, %s, %s, {geo})", (capa.final, clave, zona, json.dumps(f["geometry"])))
        cur.execute("""
            SELECT c.capa, c.clave,
                   CASE WHEN NOT ST_IsValid(c.g) THEN 'geometría inválida: ' || ST_IsValidReason(c.g)
                        WHEN ST_IsEmpty(c.g) THEN 'geometría vacía'
                        WHEN c.capa = 'establecimientos' AND NOT ST_Covers(z.g, c.g) THEN 'fuera de su zona'
                        WHEN c.capa = 'superficies' AND NOT ST_Intersects(z.g, c.g) THEN 'no interseca su zona'
                        WHEN c.capa = 'senderos'
                             AND ST_Length(ST_Transform(ST_Difference(c.g, z.g), 32720)) > %s THEN 'sale de su zona'
                   END AS problema
            FROM c LEFT JOIN c z ON z.capa = 'zonas' AND z.clave = c.zona
            WHERE c.capa <> 'zonas' OR NOT ST_IsValid(c.g)
        """, (TOLERANCIA_SENDEROS_M,))
        problemas = [f"{capa}[{clave}]: {problema}" for capa, clave, problema in cur.fetchall() if problema]
        cur.execute("SELECT capa, count(*), bool_and(ST_IsValid(g)) FROM c GROUP BY capa ORDER BY capa")
        resumen = cur.fetchall()
        conexion.rollback()
    for capa, n, validas in resumen:
        print(f"  PostGIS  {capa:17} {n:4} geometrías  {'válidas' if validas else 'CON INVÁLIDAS'}")
    return problemas


def preparar_zonas(coleccion: dict) -> dict:
    """Decisión 3 (tarea 4.7): las zonas pasan de 'preliminar' a 'validado'."""
    salida = copy.deepcopy(coleccion)
    for f in salida["features"]:
        f["properties"]["estado"] = "validado"
        f["properties"]["validacion"] = ("Tarea 3.1: ST_IsValid y revisión visual en QGIS; "
                                         "tarea 4.3: confirmadas sin cambios como capa de zonas.")
    return salida


def manifiesto(capas: dict[str, dict], fecha: str) -> str:
    lineas = [
        "# Capas finales — UAGRM FoodMap",
        "",
        f"Generadas por `gis/scripts/exportar_geojson.py` (tarea 4.7) el {fecha}, a partir de `gis/processed/`, "
        "después de validarlas (estructura RFC 7946 y `ST_IsValid` en PostGIS).",
        "",
        "**No editar estos archivos a mano**: se editan las capas de `gis/processed/` (o sus fuentes) y se vuelve a ejecutar el script.",
        "",
        "- SRC: **EPSG:4326** (WGS 84), orden `[longitud, latitud]`, sin miembro `crs` (RFC 7946).",
        "- Para medir: transformar a **EPSG:32720** (UTM 20S). Ver `gis/processed/superficies_*.csv` (tarea 4.5).",
        "- Tablas sin geometría (horarios, precios, fotografías, ambientes): `gis/raw/levantamiento/`, unidas por `codigo`.",
        "",
        "| Archivo | Geometría | Elementos | Descripción | Fuente | Licencia |",
        "|---|---|---|---|---|---|",
    ]
    for capa in CAPAS:
        n = len(capas[capa.final]["features"])
        lineas.append(f"| `{capa.final}.geojson` | {capa.geometria} | {n} | {capa.descripcion} | {capa.fuente} | {capa.licencia} |")
    lineas += ["", "## Campos", ""]
    for capa in CAPAS:
        campos = list(capas[capa.final]["features"][0]["properties"])
        lineas.append(f"- **{capa.final}**: " + ", ".join(f"`{c}`" for c in campos))
    lineas += ["", "Detalle de cada capa y de sus decisiones: `docs/PROGRESS.md` (tareas 3.1 a 4.7) y `docs/ARCHITECTURE.md` (ADR-30 a ADR-40).", ""]
    return "\n".join(lineas)


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--procesados", type=Path, default=PROCESADOS)
    parser.add_argument("--salida", type=Path, default=FINALES)
    args = parser.parse_args()

    capas = {c.final: json.loads((args.procesados / f"{c.origen}.geojson").read_text(encoding="utf-8")) for c in CAPAS}
    capas["zonas"] = preparar_zonas(capas["zonas"])
    for capa in CAPAS:  # solo miembros RFC 7946 en la raíz (QGIS agrega "name")
        capas[capa.final] = {"type": "FeatureCollection", "features": capas[capa.final]["features"]}

    print("Validando estructura (RFC 7946, campos, referencias)…")
    errores = validar_estructura(capas)
    if not errores:
        print("Validando geometrías en PostGIS…")
        errores = validar_postgis(capas)
    if errores:
        for e in errores:
            print(f"ERROR  {e}", file=sys.stderr)
        print(f"\nNo se exportó nada: {len(errores)} errores.", file=sys.stderr)
        return 1

    args.salida.mkdir(parents=True, exist_ok=True)
    for capa in CAPAS:
        with (args.salida / f"{capa.final}.geojson").open("w", encoding="utf-8", newline="\n") as archivo:
            json.dump(capas[capa.final], archivo, ensure_ascii=False, indent=2)
            archivo.write("\n")
        print(f"  {capa.final}.geojson  ({len(capas[capa.final]['features'])} {capa.geometria})")
    (args.salida / "README.md").write_text(manifiesto(capas, dt.date.today().isoformat()), encoding="utf-8", newline="\n")
    print(f"Capas finales y manifiesto escritos en: {args.salida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
