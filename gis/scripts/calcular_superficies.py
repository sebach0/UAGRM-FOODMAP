"""
UAGRM FoodMap — Tarea 4.5: superficies en m² calculadas en EPSG:32720 (UTM 20S).

Entrada (capas en EPSG:4326):
  - gis/processed/predios_osm.geojson                 (zonas MOD, CAM, VAL)
  - gis/processed/superficies_establecimientos.geojson (polígonos de los locales)
  - gis/processed/establecimientos.geojson             (nombre, zona y categoría)
Salida:
  - gis/processed/superficies_zonas.csv               (por zona y por parte)
  - gis/processed/superficies_establecimientos.csv    (por establecimiento)
  - resumen e indicadores por zona en la consola

Cálculo en PostGIS (tablas temporales; no se guarda nada en la base):
  área      = ST_Area(ST_Transform(g, 32720))        -> m² en el plano UTM 20S
  perímetro = ST_Perimeter(ST_Transform(g, 32720))   -> m
  control   = ST_Area(g::geography)                  -> m² sobre el elipsoide WGS 84;
              la diferencia con UTM debe ser la del factor de escala (~ +0,08 %).

Los CSV son resultados derivados: si se edita una capa, se vuelve a ejecutar el script.

Uso (PC con Docker, desde la raíz del repositorio; Python 3.12 + psycopg de la imagen del backend):
    docker compose run --rm -v ./gis:/repo/gis -w /repo backend python gis/scripts/calcular_superficies.py
"""

from __future__ import annotations

import argparse
import csv
import json
import sys
from pathlib import Path

from senderos_osm import conectar  # misma conexión por variables POSTGRES_*

RAIZ = Path(__file__).resolve().parents[2]
PROCESADOS = RAIZ / "gis" / "processed"
SIN_DATO = "s/d"
# Diferencia relativa máxima aceptada entre el área elipsoidal y la UTM. En la zona del
# proyecto (15–21 km del meridiano central) el factor de escala da ~0,079 %.
CONTROL_MAX_PCT = 0.2

SQL_ZONAS = """
SELECT zona, (d).path[1] AS parte,
       ST_Area(ST_Transform((d).geom, 32720))     AS area_m2,
       ST_Perimeter(ST_Transform((d).geom, 32720)) AS perimetro_m,
       ST_Area((d).geom::geography)                AS area_elipsoide_m2
FROM (SELECT zona, ST_Dump(g) AS d FROM predios) s
ORDER BY zona, parte;
"""

SQL_ESTABLECIMIENTOS = """
SELECT s.codigo, e.nombre, e.zona, e.categoria, s.criterio, s.confianza,
       ST_Area(ST_Transform(s.g, 32720))      AS area_m2,
       ST_Perimeter(ST_Transform(s.g, 32720)) AS perimetro_m,
       ST_Area(s.g::geography)                AS area_elipsoide_m2,
       ST_IsValid(s.g)                        AS valida
FROM sup s JOIN est e USING (codigo)
ORDER BY s.codigo;
"""


def leer(ruta: Path) -> dict:
    return json.loads(ruta.read_text(encoding="utf-8"))


def cargar(cur, predios: dict, superficies: dict, puntos: dict) -> None:
    cur.execute("CREATE TEMP TABLE predios (zona text, g geometry(MultiPolygon, 4326))")
    cur.execute("CREATE TEMP TABLE sup (codigo text, criterio text, confianza text, g geometry(MultiPolygon, 4326))")
    cur.execute("CREATE TEMP TABLE est (codigo text, nombre text, zona text, categoria text)")
    geo = "ST_SetSRID(ST_GeomFromGeoJSON(%s), 4326)"
    for f in predios["features"]:
        cur.execute(f"INSERT INTO predios VALUES (%s, {geo})", (f["properties"]["zona"], json.dumps(f["geometry"])))
    for f in superficies["features"]:
        p = f["properties"]
        cur.execute(f"INSERT INTO sup VALUES (%s, %s, %s, {geo})",
                    (p["codigo"], p["criterio"], p["confianza"], json.dumps(f["geometry"])))
    for f in puntos["features"]:
        p = f["properties"]
        cur.execute("INSERT INTO est VALUES (%s, %s, %s, %s)", (p["codigo"], p["nombre"], p["zona"], p["categoria"]))


def escribir_csv(ruta: Path, encabezados: list[str], filas: list[list]) -> None:
    with ruta.open("w", encoding="utf-8", newline="") as archivo:
        escritor = csv.writer(archivo, lineterminator="\n")
        escritor.writerow(encabezados)
        escritor.writerows(filas)


def control_elipsoide(nombre: str, area_utm: float, area_elipsoide: float) -> float:
    diferencia = 100 * (area_elipsoide / area_utm - 1)
    if not 0 < diferencia < CONTROL_MAX_PCT:
        raise SystemExit(f"Control fallido en {nombre}: elipsoide vs UTM = {diferencia:+.3f} %")
    return diferencia


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--procesados", type=Path, default=PROCESADOS, help="Carpeta de las capas y de los CSV de salida.")
    args = parser.parse_args()

    predios = leer(args.procesados / "predios_osm.geojson")
    superficies = leer(args.procesados / "superficies_establecimientos.geojson")
    puntos = leer(args.procesados / "establecimientos.geojson")

    sin_poligono = {f["id"] for f in puntos["features"]} - {f["properties"]["codigo"] for f in superficies["features"]}
    sin_punto = {f["properties"]["codigo"] for f in superficies["features"]} - {f["id"] for f in puntos["features"]}
    if sin_punto:
        raise SystemExit(f"Polígonos sin establecimiento: {sorted(sin_punto)}")

    with conectar() as conexion, conexion.cursor() as cur:
        cargar(cur, predios, superficies, puntos)
        cur.execute(SQL_ZONAS)
        zonas = cur.fetchall()
        cur.execute(SQL_ESTABLECIMIENTOS)
        locales = cur.fetchall()
        conexion.rollback()  # solo tablas temporales

    if not all(fila[-1] for fila in locales):
        raise SystemExit("Hay polígonos de establecimientos inválidos.")

    # --- Zonas ---------------------------------------------------------------------------
    nombres_partes = {
        f["properties"]["zona"]: [fuente["nombre_osm"] for fuente in f["properties"]["fuentes_osm"]]
        for f in predios["features"]
    }
    filas_zonas, area_zona, difs = [], {}, []
    for zona, parte, area, perimetro, area_el in zonas:
        difs.append(control_elipsoide(f"{zona} parte {parte}", area, area_el))
        filas_zonas.append([zona, parte, nombres_partes[zona][parte - 1], round(area, 1), round(area / 10_000, 4), round(perimetro, 1)])
        area_zona[zona] = area_zona.get(zona, 0) + area
    for zona in sorted(area_zona):
        partes = [f for f in filas_zonas if f[0] == zona and f[1] != "total"]
        if len(partes) > 1:
            filas_zonas.append([zona, "total", SIN_DATO, round(area_zona[zona], 1), round(area_zona[zona] / 10_000, 4),
                                round(sum(f[5] for f in partes), 1)])
    filas_zonas.sort(key=lambda f: (f[0], str(f[1]) == "total", str(f[1])))
    escribir_csv(args.procesados / "superficies_zonas.csv",
                 ["zona", "parte", "nombre_parte", "area_m2", "area_ha", "perimetro_m"], filas_zonas)

    # --- Establecimientos -------------------------------------------------------------------
    filas_locales = []
    for codigo, nombre, zona, categoria, criterio, confianza, area, perimetro, area_el, _ in locales:
        difs.append(control_elipsoide(codigo, area, area_el))
        filas_locales.append([codigo, nombre or SIN_DATO, zona, categoria, criterio, confianza, round(area, 1), round(perimetro, 1)])
    escribir_csv(args.procesados / "superficies_establecimientos.csv",
                 ["codigo", "nombre", "zona", "categoria", "criterio", "confianza", "area_m2", "perimetro_m"], filas_locales)

    # --- Resumen e indicadores -------------------------------------------------------------
    print(f"Control elipsoide vs UTM: diferencia entre {min(difs):+.3f} % y {max(difs):+.3f} % (esperado ~ +0,08 %).")
    if sin_poligono:
        print(f"Establecimientos sin polígono: {', '.join(sorted(sin_poligono))}")
    print("\nZona  Área zona (ha)  Locales  Sup. locales (m²)  visible / estimada (m²)  Ocupación  Densidad (locales/ha)")
    for zona in sorted(area_zona):
        de_zona = [f for f in filas_locales if f[2] == zona]
        total = sum(f[6] for f in de_zona)
        visible = sum(f[6] for f in de_zona if f[4].startswith("contorno"))
        ha = area_zona[zona] / 10_000
        print(f"{zona}   {ha:13.2f}  {len(de_zona):7}  {total:17.1f}  {visible:10.1f} / {total - visible:8.1f}"
              f"  {100 * total / area_zona[zona]:8.2f} %  {len(de_zona) / ha:10.3f}")
    total = sum(f[6] for f in filas_locales)
    print(f"Total {sum(area_zona.values()) / 10_000:13.2f}  {len(filas_locales):7}  {total:17.1f}")
    print(f"\nCSV escritos en: {args.procesados}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
