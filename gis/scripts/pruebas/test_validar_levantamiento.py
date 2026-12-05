"""
Pruebas del validador del levantamiento (gis/scripts/validar_levantamiento.py).

Todos los datos de las carpetas *_ficticio son FICTICIOS: solo sirven para probar
el script. Las coordenadas son puntos elegidos dentro (o fuera, a propósito) de los
polígonos de gis/processed/predios_osm.geojson; no corresponden a establecimientos.

Ejecutar desde la raíz del repositorio:
    python -m unittest discover -s gis/scripts/pruebas -v
"""

from __future__ import annotations

import shutil
import sys
import tempfile
import unittest
from pathlib import Path

PRUEBAS = Path(__file__).resolve().parent
sys.path.insert(0, str(PRUEBAS.parent))

import validar_levantamiento as v  # noqa: E402

VALIDO = PRUEBAS / "valido_ficticio"
ERRORES = PRUEBAS / "errores_ficticio"

# (nivel, archivo, fila, fragmento del mensaje) que DEBEN aparecer con errores_ficticio.
ESPERADOS = [
    ("ERROR", "establecimientos.csv", None, "faltan códigos en la numeración correlativa: MOD-002, MOD-006"),
    ("ERROR", "establecimientos.csv", 3, "código repetido"),
    ("AVISO", "establecimientos.csv", 3, "se anotó el sector MOD-NE, pero las coordenadas caen en MOD-SO"),
    ("ERROR", "establecimientos.csv", 4, "parecen invertidas"),
    ("ERROR", "establecimientos.csv", 5, "fuera del predio MOD"),
    ("ERROR", "establecimientos.csv", 6, "empieza con CAM pero la zona es MOD"),
    ("ERROR", "establecimientos.csv", 6, "'sector' = 'CAM-NO' no es válido"),
    ("ERROR", "establecimientos.csv", 7, "usa coma decimal"),
    ("ERROR", "establecimientos.csv", 8, "más valores que columnas"),
    ("ERROR", "establecimientos.csv", 9, "'nombre' está vacío"),
    ("ERROR", "establecimientos.csv", 9, "'categoria' = 'cafetería' no es válido"),
    ("AVISO", "establecimientos.csv", 9, "precisión GPS de 14 m"),
    ("ERROR", "establecimientos.csv", 9, "'estado_validacion' = 'ok' no es válido"),
    ("AVISO", "establecimientos.csv", 10, "categoría 'puesto'"),
    ("AVISO", "establecimientos.csv", 10, "'latitud' tiene 4 decimales"),
    ("AVISO", "establecimientos.csv", 10, "'largo_m' = 80 m es muy grande"),
    ("ERROR", "establecimientos.csv", 10, "'num_mesas' = '2.5' no es un número entero"),
    ("ERROR", "establecimientos.csv", 11, "no tiene el formato ZONA-NNN"),
    ("ERROR", "establecimientos.csv", 11, "no es una fecha AAAA-MM-DD válida"),
    ("AVISO", "horarios.csv", 3, "se superpone"),
    ("ERROR", "horarios.csv", 4, "MOD-099 no existe"),
    ("ERROR", "horarios.csv", 5, "día 'Lun-Vie' no es válido"),
    ("ERROR", "horarios.csv", 6, "no tiene formato HH:MM"),
    ("ERROR", "horarios.csv", 7, "apertura no es anterior"),
    ("ERROR", "precios.csv", 2, "debe ser mayor que 0"),
    ("ERROR", "precios.csv", 3, "usa coma decimal"),
    ("ERROR", "fotografias.csv", 3, "corresponde a MOD-003, no a MOD-001"),
    ("ERROR", "fotografias.csv", 4, "no sigue el formato CODIGO_NN.jpg"),
    ("ERROR", "fotografias.csv", 5, "repetido"),
    ("ERROR", "fotografias.csv", 5, "corresponde a MOD-001, no a MOD-004"),
    ("ERROR", "fotografias.csv", 6, "debe empezar con"),
    ("ERROR", "ambientes.csv", 3, "ambiente N.º 1 repetido"),
    ("ERROR", "ambientes.csv", 4, "'tipo_ambiente' = 'bano' no es válido"),
    ("AVISO", "ambientes.csv", 5, "tipo 'otro' sin descripción"),
] + [
    # ADR-66: sin foto de fachada es AVISO para un kiosco (CAM-001, MOD-005) y
    # ERROR para el resto (MOD-007 tiene categoría inválida; MOD-008 es puesto).
    ("AVISO", "fotografias.csv", None, "el kiosco no tiene foto de fachada")
    for _ in ("CAM-001", "MOD-005")
] + [
    ("ERROR", "fotografias.csv", None, "el establecimiento no tiene foto de fachada")
    for _ in ("MOD-007", "MOD-008")
]


def validar(carpeta: Path) -> v.Validador:
    return v.validar(carpeta, v.PLANTILLAS_POR_DEFECTO, v.PREDIOS_POR_DEFECTO)


class DatosValidos(unittest.TestCase):
    def test_no_reporta_nada_con_datos_correctos(self):
        hallazgos = validar(VALIDO).hallazgos
        self.assertEqual([], [str(h) for h in hallazgos])


class DatosConErrores(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.hallazgos = list(validar(ERRORES).hallazgos)

    def test_detecta_cada_error_puesto_a_proposito(self):
        pendientes = list(self.hallazgos)
        for nivel, archivo, fila, fragmento in ESPERADOS:
            with self.subTest(archivo=archivo, fila=fila, esperado=fragmento):
                encontrado = next(
                    (h for h in pendientes
                     if h.nivel == nivel and h.archivo == archivo and h.fila == fila and fragmento in h.mensaje),
                    None,
                )
                self.assertIsNotNone(encontrado, f"no se reportó: {nivel} {archivo} fila {fila}: {fragmento}")
                pendientes.remove(encontrado)

    def test_foto_de_fachada_faltante_es_aviso_solo_en_kioscos(self):
        niveles = {h.codigo: h.nivel for h in self.hallazgos if "foto de fachada" in h.mensaje}
        self.assertEqual({"CAM-001": "AVISO", "MOD-005": "AVISO", "MOD-007": "ERROR", "MOD-008": "ERROR"}, niveles)

    def test_no_reporta_nada_que_no_este_previsto(self):
        """Evita falsos positivos: todo lo reportado debe estar en ESPERADOS."""
        self.assertEqual(len(ESPERADOS), len(self.hallazgos), "\n".join(str(h) for h in self.hallazgos))


class ProblemasDeArchivo(unittest.TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        for archivo in VALIDO.glob("*.csv"):
            shutil.copy(archivo, self.tmp)

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def test_archivo_que_no_esta_en_utf8(self):
        ruta = self.tmp / "precios.csv"
        ruta.write_bytes(ruta.read_text(encoding="utf-8").encode("cp1252"))  # como lo guarda Excel en ANSI
        mensajes = [h.mensaje for h in validar(self.tmp).hallazgos]
        self.assertTrue(any("no está en UTF-8" in m for m in mensajes), mensajes)

    def test_utf8_con_bom_de_excel_se_acepta(self):
        ruta = self.tmp / "precios.csv"
        ruta.write_bytes(b"\xef\xbb\xbf" + ruta.read_bytes())
        self.assertEqual([], [str(h) for h in validar(self.tmp).hallazgos])

    def test_columnas_distintas_a_la_plantilla(self):
        ruta = self.tmp / "horarios.csv"
        ruta.write_text("codigo,dia,apertura,cierre\n", encoding="utf-8")
        mensajes = [h.mensaje for h in validar(self.tmp).hallazgos]
        self.assertTrue(any("columnas no coinciden" in m for m in mensajes), mensajes)

    def test_archivo_faltante(self):
        (self.tmp / "ambientes.csv").unlink()
        mensajes = [h.mensaje for h in validar(self.tmp).hallazgos]
        self.assertTrue(any("no existe" in m for m in mensajes), mensajes)


class Sectores(unittest.TestCase):
    """Los cortes de cada predio son los del plan de recorrido (sección 3)."""

    @classmethod
    def setUpClass(cls):
        cls.predios = v.leer_predios(v.PREDIOS_POR_DEFECTO)

    def sector(self, zona, lat, lon):
        return v.sector_por_coordenadas(zona, lon, lat, self.predios[zona])

    def test_cuadrantes_de_la_ciudadela(self):
        # Puntos ficticios a ~100 m del cruce de los cortes (lon -63.19573, lat -17.77596).
        self.assertEqual("MOD-NO", self.sector("MOD", -17.77500, -63.19670))
        self.assertEqual("MOD-NE", self.sector("MOD", -17.77500, -63.19480))
        self.assertEqual("MOD-SO", self.sector("MOD", -17.77690, -63.19670))
        self.assertEqual("MOD-SE", self.sector("MOD", -17.77690, -63.19480))

    def test_recinto_del_habitat(self):
        self.assertEqual("MOD-HAB", self.sector("MOD", -17.769650, -63.191580))

    def test_vallecitos_solo_oeste_y_este(self):
        self.assertEqual("VAL-O", self.sector("VAL", -17.697720, -63.146000))
        self.assertEqual("VAL-E", self.sector("VAL", -17.697720, -63.144000))

    def test_fuera_del_predio(self):
        self.assertIsNone(self.sector("MOD", -17.777380, -63.191730))


class Geometria(unittest.TestCase):
    CUADRADO = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]
    HUECO = [[4, 4], [6, 4], [6, 6], [4, 6], [4, 4]]

    def test_punto_en_anillo(self):
        self.assertTrue(v.punto_en_anillo(5, 5, self.CUADRADO))
        self.assertFalse(v.punto_en_anillo(15, 5, self.CUADRADO))

    def test_punto_en_hueco_queda_afuera(self):
        multipoligono = [[self.CUADRADO, self.HUECO]]
        self.assertFalse(v.punto_en_multipoligono(5, 5, multipoligono))
        self.assertTrue(v.punto_en_multipoligono(2, 2, multipoligono))

    def test_segunda_parte_de_un_multipoligono(self):
        lejos = [[[20, 0], [30, 0], [30, 10], [20, 10], [20, 0]]]
        self.assertTrue(v.punto_en_multipoligono(25, 5, [[self.CUADRADO], lejos]))

    def test_distancia_aproximada_en_metros(self):
        # Segmento a lo largo del ecuador; punto 0.001° al norte ≈ 110.6 m.
        borde = [[[[0.0, 0.0], [1.0, 0.0], [1.0, -1.0], [0.0, -1.0], [0.0, 0.0]]]]
        self.assertAlmostEqual(v.distancia_aprox_m(0.5, 0.001, borde), 110.6, delta=1)


if __name__ == "__main__":
    unittest.main()
