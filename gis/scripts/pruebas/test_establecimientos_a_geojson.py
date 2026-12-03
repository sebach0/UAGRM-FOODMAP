"""
Pruebas del conversor de establecimientos a GeoJSON (gis/scripts/establecimientos_a_geojson.py).

Usa los datos FICTICIOS de valido_ficticio/ y errores_ficticio/ (ver
test_validar_levantamiento.py). Ninguno corresponde a un establecimiento real.

Ejecutar desde la raíz del repositorio:
    python -m unittest discover -s gis/scripts/pruebas -v
"""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

PRUEBAS = Path(__file__).resolve().parent
SCRIPTS = PRUEBAS.parent
sys.path.insert(0, str(SCRIPTS))

import establecimientos_a_geojson as conv  # noqa: E402

VALIDO = PRUEBAS / "valido_ficticio"
ERRORES = PRUEBAS / "errores_ficticio"


class ConversionTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.coleccion = conv.convertir(VALIDO / "establecimientos.csv")
        cls.por_codigo = {f["id"]: f for f in cls.coleccion["features"]}

    def test_una_feature_point_por_establecimiento(self):
        self.assertEqual(self.coleccion["type"], "FeatureCollection")
        self.assertEqual(sorted(self.por_codigo), ["CAM-001", "MOD-001", "MOD-002", "VAL-001"])
        for feature in self.coleccion["features"]:
            self.assertEqual(feature["geometry"]["type"], "Point")
            self.assertEqual(feature["id"], feature["properties"]["codigo"])

    def test_coordenadas_en_orden_lon_lat(self):
        lon, lat = self.por_codigo["MOD-001"]["geometry"]["coordinates"]
        self.assertEqual((lon, lat), (-63.1965, -17.7765))
        for feature in self.coleccion["features"]:
            lon, lat = feature["geometry"]["coordinates"]
            self.assertTrue(-64 < lon < -63 and -18 < lat < -17)

    def test_excluye_responsable_num_mesas_y_coordenadas(self):
        for feature in self.coleccion["features"]:
            for campo in ("responsable", "num_mesas", "latitud", "longitud"):
                self.assertNotIn(campo, feature["properties"])

    def test_tipos_y_sin_dato(self):
        mod1 = self.por_codigo["MOD-001"]["properties"]
        self.assertEqual(mod1["capacidad_personas"], 60)
        self.assertEqual(mod1["precision_gps_m"], 4)
        self.assertIs(mod1["atiende_vacaciones"], False)
        self.assertEqual(mod1["tipo_oferta"], "desayuno;almuerzo")
        self.assertIs(self.por_codigo["CAM-001"]["properties"]["atiende_vacaciones"], True)

        val1 = self.por_codigo["VAL-001"]["properties"]
        for campo in ("nombre", "largo_m", "ancho_m", "cobertura", "capacidad_personas", "atiende_vacaciones"):
            self.assertIsNone(val1[campo], campo)
        self.assertIsNone(self.por_codigo["MOD-002"]["properties"]["observaciones"])  # celda vacía

    def test_es_json_serializable(self):
        json.dumps(self.coleccion, ensure_ascii=False)


class LineaDeComandosTest(unittest.TestCase):
    def ejecutar(self, datos: Path, salida: Path) -> subprocess.CompletedProcess:
        return subprocess.run(
            [sys.executable, str(SCRIPTS / "establecimientos_a_geojson.py"), "--datos", str(datos), "--salida", str(salida)],
            capture_output=True, text=True, encoding="utf-8",
        )

    def test_genera_la_capa_con_datos_validos(self):
        with tempfile.TemporaryDirectory() as tmp:
            salida = Path(tmp) / "establecimientos.geojson"
            resultado = self.ejecutar(VALIDO, salida)
            self.assertEqual(resultado.returncode, 0, resultado.stderr)
            self.assertEqual(len(json.loads(salida.read_text(encoding="utf-8"))["features"]), 4)

    def test_no_genera_la_capa_si_hay_errores(self):
        with tempfile.TemporaryDirectory() as tmp:
            salida = Path(tmp) / "establecimientos.geojson"
            resultado = self.ejecutar(ERRORES, salida)
            self.assertEqual(resultado.returncode, 1)
            self.assertIn("No se generó la capa", resultado.stderr)
            self.assertFalse(salida.exists())


if __name__ == "__main__":
    unittest.main()
