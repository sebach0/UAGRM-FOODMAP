"""
UAGRM FoodMap — Tarea 4.2: convierte establecimientos.csv (levantamiento en campo)
en una capa de puntos GeoJSON.

Antes de convertir ejecuta el validador del levantamiento (validar_levantamiento.py):
si encuentra algún ERROR, no genera la capa.

Uso (desde la raíz del repositorio, Python 3.12, solo librería estándar):
    python gis/scripts/establecimientos_a_geojson.py
    python gis/scripts/establecimientos_a_geojson.py --datos <carpeta> --salida <archivo.geojson>

Salida: FeatureCollection según RFC 7946
  - Una Feature Point por establecimiento, con "id" = código (MOD-001…).
  - Coordenadas en EPSG:4326, orden [longitud, latitud], con los 6 decimales de campo.
  - "s/d" (sin dato) se convierte en null; los números quedan como números y
    "si"/"no" como true/false.
  - No incluye: "responsable" (dato personal), "num_mesas" (excluido por decisión
    del autor) ni latitud/longitud (van en la geometría). Horarios, precios,
    fotografías y ambientes siguen en sus propios CSV y se unen por código.
"""

from __future__ import annotations

import argparse
import csv
import json
import sys
from pathlib import Path

import validar_levantamiento as validador

RAIZ = validador.RAIZ
SALIDA_POR_DEFECTO = RAIZ / "gis" / "processed" / "establecimientos.geojson"

# Columnas del CSV que NO pasan a la capa (ver ADR-35).
EXCLUIDAS = {"responsable", "num_mesas", "latitud", "longitud"}
NUMERICAS = {"precision_gps_m", "largo_m", "ancho_m", "capacidad_personas"}
BOOLEANAS = {"atiende_vacaciones"}


def convertir_valor(campo: str, valor: str | None):
    """Texto del CSV -> valor JSON tipado. El validador ya comprobó el formato."""
    texto = (valor or "").strip()
    if texto in ("", validador.SIN_DATO):
        return None
    if campo in NUMERICAS:
        numero = float(texto)
        return int(numero) if numero.is_integer() else numero
    if campo in BOOLEANAS:
        return texto == "si"
    return texto


def feature_de_fila(fila: dict) -> dict:
    propiedades = {campo: convertir_valor(campo, valor) for campo, valor in fila.items() if campo not in EXCLUIDAS}
    return {
        "type": "Feature",
        "id": propiedades["codigo"],
        "properties": propiedades,
        "geometry": {
            "type": "Point",
            # Orden GeoJSON: [longitud, latitud]. float() conserva los decimales de campo.
            "coordinates": [float(fila["longitud"]), float(fila["latitud"])],
        },
    }


def convertir(ruta_csv: Path) -> dict:
    with ruta_csv.open(encoding="utf-8-sig", newline="") as archivo:
        filas = [fila for fila in csv.DictReader(archivo) if any((v or "").strip() for v in fila.values())]
    features = sorted((feature_de_fila(fila) for fila in filas), key=lambda f: f["id"])
    return {"type": "FeatureCollection", "features": features}


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--datos", type=Path, default=validador.DATOS_POR_DEFECTO, help="Carpeta con los CSV del levantamiento.")
    parser.add_argument("--plantillas", type=Path, default=validador.PLANTILLAS_POR_DEFECTO, help="Carpeta con las plantillas.")
    parser.add_argument("--predios", type=Path, default=validador.PREDIOS_POR_DEFECTO, help="GeoJSON con los límites de los predios.")
    parser.add_argument("--salida", type=Path, default=SALIDA_POR_DEFECTO, help="GeoJSON de salida.")
    args = parser.parse_args()

    for ruta in (args.datos, args.plantillas, args.predios):
        if not ruta.exists():
            print(f"No existe: {ruta}", file=sys.stderr)
            return 2

    # 1) Validar: nunca se genera la capa a partir de datos con errores.
    resultado = validador.validar(args.datos, args.plantillas, args.predios)
    errores = [h for h in resultado.hallazgos if h.nivel == "ERROR"]
    if errores:
        for hallazgo in errores:
            print(hallazgo, file=sys.stderr)
        print(f"\nNo se generó la capa: el validador encontró {len(errores)} errores.", file=sys.stderr)
        return 1
    avisos = len(resultado.hallazgos)

    # 2) Convertir.
    coleccion = convertir(args.datos / "establecimientos.csv")
    args.salida.parent.mkdir(parents=True, exist_ok=True)
    with args.salida.open("w", encoding="utf-8", newline="\n") as archivo:
        json.dump(coleccion, archivo, ensure_ascii=False, indent=2)
        archivo.write("\n")

    por_zona: dict[str, int] = {}
    for feature in coleccion["features"]:
        zona = feature["properties"]["zona"]
        por_zona[zona] = por_zona.get(zona, 0) + 1
    resumen = ", ".join(f"{zona} {n}" for zona, n in sorted(por_zona.items()))
    print(f"Validación: 0 errores, {avisos} avisos.")
    print(f"{len(coleccion['features'])} establecimientos ({resumen}) escritos en: {args.salida}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
