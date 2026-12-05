"""
UAGRM FoodMap — Tarea 3.1: convierte los límites de los predios descargados de
OpenStreetMap (respuesta JSON de Overpass con "out geom meta") a GeoJSON.

Fuente de los datos: © colaboradores de OpenStreetMap, licencia ODbL 1.0.

Uso (desde la raíz del repositorio, Python 3.12, solo librería estándar):
    python gis/scripts/osm_a_geojson.py
    python gis/scripts/osm_a_geojson.py --entrada <respuesta.json> --salida <predios.geojson>

Salida: FeatureCollection según RFC 7946
  - Una Feature por zona, siempre MultiPolygon (una zona puede tener partes
    discontinuas, p. ej. MOD = Ciudadela + Facultad del Hábitat).
  - Coordenadas en EPSG:4326 con orden [longitud, latitud] (sin miembro "crs").
  - Anillos exteriores en sentido antihorario (regla de la mano derecha, RFC 7946 §3.1.6).
  - Cada parte conserva la trazabilidad a OSM (id, versión, fecha) y la licencia.
"""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
ENTRADA_POR_DEFECTO = RAIZ / "gis" / "raw" / "predios" / "overpass_respuesta.json"
SALIDA_POR_DEFECTO = RAIZ / "gis" / "processed" / "predios_osm.geojson"

# Zona del proyecto -> (nombre, vías OSM que la forman, en orden de partes).
# Correspondencia confirmada por el autor (2026-12-02).
ZONAS: dict[str, tuple[str, list[int]]] = {
    "CAM": ("Campus Universitario", [165843591]),  # nombre cambiado el 2026-12-05
    "MOD": ("Módulos universitarios", [326801503, 411738469]),  # Ciudadela + Fac. del Hábitat
    "VAL": ("Vallecitos", [352339564]),
}

LICENCIA = "ODbL 1.0"
ATRIBUCION = "© colaboradores de OpenStreetMap"


class ErrorDeDatos(Exception):
    """La respuesta de Overpass no tiene la forma esperada."""


def anillo_desde_via(via: dict) -> list[list[float]]:
    """Devuelve el anillo [[lon, lat], ...] de una vía cerrada de OSM."""
    nodos = via.get("nodes", [])
    geometria = via.get("geometry", [])
    if len(nodos) < 4 or nodos[0] != nodos[-1]:
        raise ErrorDeDatos(f"La vía {via['id']} no es un anillo cerrado de al menos 4 nodos.")
    if len(geometria) != len(nodos):
        raise ErrorDeDatos(f"La vía {via['id']} no trae la geometría completa (usar 'out geom').")
    # OSM entrega {lat, lon}; GeoJSON exige el orden inverso [lon, lat].
    return [[punto["lon"], punto["lat"]] for punto in geometria]


def area_con_signo(anillo: list[list[float]]) -> float:
    """Fórmula del área de Gauss (shoelace). Solo se usa el signo:
    positivo = antihorario, negativo = horario. (No es una superficie real:
    las superficies se calculan en EPSG:32720 con PostGIS.)"""
    return sum(x1 * y2 - x2 * y1 for (x1, y1), (x2, y2) in zip(anillo, anillo[1:])) / 2


def poligono_antihorario(via: dict) -> list[list[list[float]]]:
    """Polígono GeoJSON (lista de anillos) con el anillo exterior antihorario."""
    anillo = anillo_desde_via(via)
    if area_con_signo(anillo) < 0:
        anillo.reverse()  # RFC 7946: anillo exterior antihorario
    return [anillo]


def fuente_osm(via: dict) -> dict:
    return {
        "nombre_osm": via["tags"].get("name"),
        "osm_tipo": via["type"],
        "osm_id": via["id"],
        "osm_version": via["version"],
        "osm_fecha_edicion": via["timestamp"],
        "osm_url": f"https://www.openstreetmap.org/{via['type']}/{via['id']}",
    }


def feature_de_zona(zona: str, vias: list[dict], fecha_descarga: str) -> dict:
    nombre_zona, _ = ZONAS[zona]
    return {
        "type": "Feature",
        "id": zona,
        "properties": {
            "zona": zona,
            "nombre_zona": nombre_zona,
            "partes": len(vias),
            "fuentes_osm": [fuente_osm(via) for via in vias],
            "fuente": "OpenStreetMap (Overpass API)",
            "fecha_descarga": fecha_descarga,
            "licencia": LICENCIA,
            "atribucion": ATRIBUCION,
            "estado": "preliminar",
        },
        "geometry": {
            "type": "MultiPolygon",
            "coordinates": [poligono_antihorario(via) for via in vias],
        },
    }


def convertir(respuesta: dict) -> dict:
    fecha_descarga = respuesta.get("osm3s", {}).get("timestamp_osm_base")
    vias = {e["id"]: e for e in respuesta.get("elements", []) if e.get("type") == "way"}

    esperadas = {osm_id for _, ids in ZONAS.values() for osm_id in ids}
    faltantes = sorted(esperadas - set(vias))
    sobrantes = sorted(set(vias) - esperadas)
    if faltantes or sobrantes:
        raise ErrorDeDatos(f"Vías faltantes: {faltantes}; vías no esperadas: {sobrantes}")

    # Orden estable por código de zona para que el archivo sea reproducible.
    return {
        "type": "FeatureCollection",
        "features": [
            feature_de_zona(zona, [vias[i] for i in ids], fecha_descarga)
            for zona, (_, ids) in sorted(ZONAS.items())
        ],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--entrada", type=Path, default=ENTRADA_POR_DEFECTO)
    parser.add_argument("--salida", type=Path, default=SALIDA_POR_DEFECTO)
    args = parser.parse_args()

    try:
        respuesta = json.loads(args.entrada.read_text(encoding="utf-8"))
        coleccion = convertir(respuesta)
    except (OSError, json.JSONDecodeError, ErrorDeDatos, KeyError) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1

    args.salida.parent.mkdir(parents=True, exist_ok=True)
    with args.salida.open("w", encoding="utf-8", newline="\n") as archivo:
        json.dump(coleccion, archivo, ensure_ascii=False, indent=2)
        archivo.write("\n")

    for feature in coleccion["features"]:
        p = feature["properties"]
        partes = ", ".join(
            f"{f['nombre_osm']} (way {f['osm_id']} v{f['osm_version']}, "
            f"{len(poligono[0]) - 1} vértices)"
            for f, poligono in zip(p["fuentes_osm"], feature["geometry"]["coordinates"])
        )
        print(f"{p['zona']} [{p['partes']} parte(s)]: {partes}")
    print(f"GeoJSON escrito en: {args.salida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
