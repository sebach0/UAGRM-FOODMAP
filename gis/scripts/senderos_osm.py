"""
UAGRM FoodMap — Tarea 4.4: capa de senderos a partir de las vías de OpenStreetMap.

Entrada:
  - gis/raw/osm/senderos_respuesta.json   (Overpass, "out geom meta"; ver senderos_consulta.txt)
  - gis/processed/predios_osm.geojson     (límites de las zonas MOD, CAM, VAL)
Salida:
  - gis/processed/senderos_osm.geojson    (LineString, EPSG:4326, un tramo por feature)

El procesamiento espacial lo hace PostGIS, en tablas temporales que desaparecen al cerrar
la conexión:
  1. ST_Intersects: vías que tocan cada predio.
  2. ST_Intersection: recorte de cada vía con el límite del predio.
  3. ST_Dump: separación en LineString simples (un recorte puede dejar varios tramos).
  4. ST_Length sobre ST_Transform(…, 32720): longitud en metros (UTM 20S).
  5. ST_AsGeoJSON(…, 7): salida en EPSG:4326 con 7 decimales (RFC 7946).

Fuente de los datos: © colaboradores de OpenStreetMap, licencia ODbL 1.0.

Uso (PC con Docker, desde la raíz del repositorio; Python 3.12 + psycopg de la imagen del backend):
    docker compose run --rm -v ./gis:/repo/gis -w /repo backend python gis/scripts/senderos_osm.py

Las credenciales se leen de las variables POSTGRES_* (.env), igual que Django.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

import psycopg

RAIZ = Path(__file__).resolve().parents[2]
ENTRADA_POR_DEFECTO = RAIZ / "gis" / "raw" / "osm" / "senderos_respuesta.json"
PREDIOS_POR_DEFECTO = RAIZ / "gis" / "processed" / "predios_osm.geojson"
SALIDA_POR_DEFECTO = RAIZ / "gis" / "processed" / "senderos_osm.geojson"

# Clasificación aprobada (tarea 4.4).
TIPOS = {
    "footway": "peatonal",
    "pedestrian": "peatonal",
    "path": "peatonal",
    "steps": "peatonal",
    "service": "vehicular interno",
}
# Tramos más cortos que esto se descartan: son restos del recorte donde una vía
# corre por el mismo borde del predio o lo toca apenas.
LONGITUD_MINIMA_M = 1.0

SQL_TRAMOS = """
WITH tramos AS (
    SELECT p.zona, v.osm_id, v.version, v.fecha, v.highway, v.superficie, v.nombre,
           (ST_Dump(ST_Intersection(v.g, p.g))).geom AS geom
    FROM vias v
    JOIN predios p ON ST_Intersects(v.g, p.g)
),
lineas AS (
    SELECT *, ST_Length(ST_Transform(geom, 32720)) AS longitud_m,
           row_number() OVER (PARTITION BY zona, osm_id ORDER BY ST_Length(geom) DESC) AS parte
    FROM tramos
    WHERE ST_GeometryType(geom) = 'ST_LineString'
)
SELECT zona, osm_id, parte, version, fecha, highway, superficie, nombre,
       round(longitud_m::numeric, 1)::float8 AS longitud_m,
       ST_IsValid(geom) AS valida,
       ST_AsGeoJSON(geom, 7)::text AS geometria,
       longitud_m >= %(minimo)s AS se_conserva
FROM lineas
ORDER BY zona, osm_id, parte;
"""


def conectar() -> psycopg.Connection:
    faltan = [v for v in ("POSTGRES_DB", "POSTGRES_USER", "POSTGRES_PASSWORD", "POSTGRES_HOST") if not os.environ.get(v)]
    if faltan:
        raise SystemExit(f"Faltan variables de entorno: {', '.join(faltan)} (ejecutar con docker compose run backend)")
    return psycopg.connect(
        dbname=os.environ["POSTGRES_DB"],
        user=os.environ["POSTGRES_USER"],
        password=os.environ["POSTGRES_PASSWORD"],
        host=os.environ["POSTGRES_HOST"],
        port=os.environ.get("POSTGRES_PORT", "5432"),
    )


def cargar_tablas(cur: psycopg.Cursor, respuesta: dict, predios: dict) -> int:
    cur.execute("CREATE TEMP TABLE vias (osm_id bigint, version int, fecha text, highway text, "
                "superficie text, nombre text, g geometry(LineString, 4326))")
    cur.execute("CREATE TEMP TABLE predios (zona text, g geometry(MultiPolygon, 4326))")
    filas = []
    for via in respuesta["elements"]:
        if via.get("type") != "way" or via["tags"].get("highway") not in TIPOS:
            continue
        wkt = "LINESTRING(" + ",".join(f"{p['lon']} {p['lat']}" for p in via["geometry"]) + ")"
        etiquetas = via["tags"]
        filas.append((via["id"], via["version"], via["timestamp"], etiquetas["highway"],
                      etiquetas.get("surface"), etiquetas.get("name"), wkt))
    cur.executemany("INSERT INTO vias VALUES (%s, %s, %s, %s, %s, %s, ST_GeomFromText(%s, 4326))", filas)
    for feature in predios["features"]:
        cur.execute("INSERT INTO predios VALUES (%s, ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326))",
                    (feature["properties"]["zona"], json.dumps(feature["geometry"])))
    return len(filas)


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--entrada", type=Path, default=ENTRADA_POR_DEFECTO)
    parser.add_argument("--predios", type=Path, default=PREDIOS_POR_DEFECTO)
    parser.add_argument("--salida", type=Path, default=SALIDA_POR_DEFECTO)
    args = parser.parse_args()

    respuesta = json.loads(args.entrada.read_text(encoding="utf-8"))
    predios = json.loads(args.predios.read_text(encoding="utf-8"))
    fecha_descarga = respuesta.get("osm3s", {}).get("timestamp_osm_base")

    with conectar() as conexion, conexion.cursor() as cur:
        vias = cargar_tablas(cur, respuesta, predios)
        cur.execute(SQL_TRAMOS, {"minimo": LONGITUD_MINIMA_M})
        filas = cur.fetchall()
        conexion.rollback()  # nada se guarda en la base: solo tablas temporales

    features, descartados, invalidas = [], [], 0
    for zona, osm_id, parte, version, fecha, highway, superficie, nombre, longitud, valida, geometria, conservar in filas:
        if not conservar:
            descartados.append(longitud)
            continue
        invalidas += not valida
        features.append({
            "type": "Feature",
            "id": f"{zona}-{osm_id}-{parte}",
            "properties": {
                "zona": zona,
                "tipo": TIPOS[highway],
                "highway": highway,
                "superficie": superficie,
                "nombre": nombre,
                "osm_id": osm_id,
                "osm_parte": parte,
                "osm_version": version,
                "osm_fecha_edicion": fecha,
                "longitud_m": longitud,
                "fuente": "OpenStreetMap (Overpass API)",
                "fecha_descarga": fecha_descarga,
                "licencia": "ODbL 1.0",
                "atribucion": "© colaboradores de OpenStreetMap",
            },
            "geometry": json.loads(geometria),
        })

    if invalidas:
        print(f"Error: {invalidas} tramos con geometría inválida.", file=sys.stderr)
        return 1

    args.salida.parent.mkdir(parents=True, exist_ok=True)
    with args.salida.open("w", encoding="utf-8", newline="\n") as archivo:
        json.dump({"type": "FeatureCollection", "features": features}, archivo, ensure_ascii=False, indent=2)
        archivo.write("\n")

    print(f"Vías leídas: {vias}. Tramos dentro de los predios: {len(features)} "
          f"(descartados {len(descartados)} de menos de {LONGITUD_MINIMA_M:g} m).")
    resumen: dict[tuple[str, str], list[float]] = {}
    for f in features:
        p = f["properties"]
        resumen.setdefault((p["zona"], p["tipo"]), []).append(p["longitud_m"])
    for (zona, tipo), longitudes in sorted(resumen.items()):
        print(f"  {zona}  {tipo:18} {len(longitudes):4} tramos  {sum(longitudes):9.1f} m")
    print(f"  Total: {sum(f['properties']['longitud_m'] for f in features):.1f} m")
    print(f"GeoJSON escrito en: {args.salida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
