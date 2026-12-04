"""
Pruebas del comando validar_datos (tarea 8.2, ADR-64).

Importan los datos FICTICIOS de establishments/datos_prueba/gis_ficticio/ (una zona,
un sendero y VAL-001 con su superficie, horarios, precio y foto) en una copia temporal,
comprueban que validan sin errores y luego siembran un error de cada tipo.
"""

import shutil
import tempfile
from datetime import date
from io import StringIO
from pathlib import Path

from django.contrib.gis.geos import GEOSGeometry, LineString, Point
from django.core.management import call_command
from django.core.management.base import CommandError
from django.db import connection
from django.test import TestCase, override_settings
from PIL import Image

from apps.establishments.models import Establecimiento, Fotografia
from apps.zones.models import Sendero, ZonaUniversitaria

FICTICIO = Path(__file__).resolve().parents[1] / "establishments" / "datos_prueba" / "gis_ficticio"


class ValidarDatosTests(TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = Path(tempfile.mkdtemp())
        cls.origen = cls.tmp / "gis"
        shutil.copytree(FICTICIO, cls.origen)
        (cls.origen / "raw" / "fotos").mkdir()
        Image.new("RGB", (4, 4), "white").save(cls.origen / "raw" / "fotos" / "VAL-001_01.png")
        cls.ajustes = override_settings(MEDIA_ROOT=cls.tmp / "media")
        cls.ajustes.enable()
        super().setUpClass()

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        cls.ajustes.disable()
        shutil.rmtree(cls.tmp, ignore_errors=True)

    @classmethod
    def setUpTestData(cls):
        call_command("importar_gis", origen=cls.origen, stdout=StringIO())

    def validar(self, *, con_errores: bool, **opciones) -> str:
        salida = StringIO()
        opciones = {"origen": self.origen, "stdout": salida, "no_color": True, **opciones}
        if con_errores:
            with self.assertRaises(CommandError):
                call_command("validar_datos", **opciones)
        else:
            call_command("validar_datos", **opciones)
        return salida.getvalue()

    def establecimiento(self) -> Establecimiento:
        return Establecimiento.objects.get(codigo="VAL-001")

    # --- Datos correctos --------------------------------------------------------------

    def test_datos_correctos_sin_errores(self):
        salida = self.validar(con_errores=False)
        self.assertIn("Resumen: 0 errores", salida)
        self.assertIn("Sin errores.", salida)
        for grupo in ("1. Geometría", "2. Topología", "3. Atributos", "4. Consistencia", "5. Exactitud"):
            self.assertIn(grupo, salida)
        # Comparó con las fuentes y lo informa.
        self.assertIn("1 iguales a superficies.geojson (diferencia máxima 0,00 cm)", salida)
        self.assertIn("horarios.csv: 2 filas, iguales a la base", salida)
        self.assertIn("fotografias.csv: 1 filas, iguales a la base", salida)
        # VAL-001 está pendiente: es un aviso, no un error.
        self.assertIn("AVISO estado de validación: 1 establecimientos pendientes de validar", salida)
        self.assertIn("1 entradas dentro de su superficie", salida)

    def test_sin_fuentes_no_compara(self):
        salida = self.validar(con_errores=False, sin_fuentes=True)
        self.assertIn("no se compararon (--sin-fuentes)", salida)
        self.assertNotIn("iguales a", salida)

    def test_origen_sin_geojson_avisa(self):
        salida = self.validar(con_errores=False, origen=self.tmp / "no_existe")
        self.assertIn("no se compararon", salida)

    # --- 1. Geometría -----------------------------------------------------------------

    def test_superficie_invalida_en_corbata(self):
        # Polígono que se cruza a sí mismo (forma de corbata o "bowtie").
        with connection.cursor() as cur:
            cur.execute(
                "UPDATE establishments_establecimiento SET superficie = ST_GeomFromText("
                "'MULTIPOLYGON(((-63.1456 -17.6976, -63.1454 -17.6974, -63.1454 -17.6976,"
                " -63.1456 -17.6974, -63.1456 -17.6976)))', 4326) WHERE codigo = 'VAL-001'"
            )
        salida = self.validar(con_errores=True)
        self.assertIn("ERROR superficie VAL-001: geometría inválida: Self-intersection", salida)

    def test_coordenadas_invertidas_fuera_del_area(self):
        Establecimiento.objects.filter(codigo="VAL-001").update(ubicacion=Point(-17.6975, -63.1455, srid=4326))
        salida = self.validar(con_errores=True)
        self.assertIn("ERROR establecimiento VAL-001: fuera del área del proyecto", salida)
        self.assertIn("¿latitud y longitud invertidas?", salida)

    # --- 2. Topología -----------------------------------------------------------------

    def test_entrada_fuera_de_su_zona(self):
        # A ~200 m al oeste del límite: fuera de la zona pero dentro del área del proyecto.
        Establecimiento.objects.filter(codigo="VAL-001").update(ubicacion=Point(-63.152, -17.6975, srid=4326))
        salida = self.validar(con_errores=True)
        self.assertIn("ERROR establecimiento VAL-001: la entrada queda fuera de su zona VAL", salida)
        self.assertIn("AVISO establecimiento VAL-001: la entrada está a", salida)  # lejos de su superficie
        self.assertNotIn("fuera del área del proyecto", salida)

    def test_superficies_superpuestas(self):
        # Copia de VAL-001 con la superficie desplazada ~5 m: se pisan.
        otro = self.establecimiento()
        otro.pk = None
        otro.codigo = "VAL-002"
        otro.superficie = GEOSGeometry(
            "MULTIPOLYGON(((-63.14555 -17.6976, -63.14535 -17.6976, -63.14535 -17.6974,"
            " -63.14555 -17.6974, -63.14555 -17.6976)))", srid=4326,
        )
        otro.save()
        salida = self.validar(con_errores=True)
        self.assertRegex(salida, r"ERROR superficies VAL-001 y VAL-002: se superponen en \d+,\d+ m²")
        # Las dos entradas coinciden: punto duplicado.
        self.assertIn("AVISO establecimientos VAL-001 y VAL-002: entradas a 0,00 m", salida)
        # VAL-002 no está en los GeoJSON de origen.
        self.assertIn("ERROR establecimiento VAL-002: está en la base pero no en establecimientos.geojson", salida)

    def test_sendero_fuera_de_su_zona(self):
        Sendero.objects.update(geom=LineString((-63.149, -17.699), (-63.153, -17.696), srid=4326))
        salida = self.validar(con_errores=True)
        self.assertIn("ERROR sendero 1-1: sale de su zona VAL", salida)

    # --- 3. Atributos -----------------------------------------------------------------

    def test_codigo_y_sector_de_otra_zona(self):
        # Una zona MOD de prueba con el mismo límite; VAL-001 pasa a pertenecer a ella.
        mod = ZonaUniversitaria.objects.get(codigo="VAL")
        mod.pk = None
        mod.codigo = "MOD"
        mod.save()
        Establecimiento.objects.filter(codigo="VAL-001").update(zona=mod)
        salida = self.validar(con_errores=True)
        self.assertIn("ERROR establecimiento VAL-001: el código no empieza por MOD-, su zona", salida)
        self.assertIn("ERROR establecimiento VAL-001: el sector VAL-O no pertenece a la zona MOD", salida)

    def test_falta_el_archivo_de_la_foto(self):
        Fotografia.objects.update(imagen="fotos/no_existe.png")
        salida = self.validar(con_errores=True)
        self.assertIn("ERROR establecimiento VAL-001: falta el archivo de la foto fotos/no_existe.png", salida)

    def test_fecha_de_levantamiento_futura(self):
        Establecimiento.objects.filter(codigo="VAL-001").update(fecha_levantamiento=date(date.today().year + 1, 1, 1))
        salida = self.validar(con_errores=True)
        self.assertIn("ERROR establecimiento VAL-001: fecha de levantamiento futura", salida)

    def test_superficie_sin_criterio(self):
        Establecimiento.objects.filter(codigo="VAL-001").update(superficie_criterio="")
        salida = self.validar(con_errores=True)
        self.assertIn("ERROR establecimiento VAL-001: superficie sin criterio o sin confianza", salida)

    # --- 4. Consistencia con las fuentes ----------------------------------------------

    def test_punto_movido_respecto_del_geojson(self):
        # ~1,1 m al norte: sigue dentro de su superficie y de su zona.
        Establecimiento.objects.filter(codigo="VAL-001").update(ubicacion=Point(-63.1455, -17.69749, srid=4326))
        salida = self.validar(con_errores=True)
        self.assertRegex(salida, r"ERROR establecimiento VAL-001: la geometría difiere 1,\d\d m de establecimientos\.geojson")
        self.assertIn("Resumen: 1 errores", salida)

    def test_atributo_distinto_del_geojson(self):
        Establecimiento.objects.filter(codigo="VAL-001").update(estado_validacion="validado")
        salida = self.validar(con_errores=True)
        self.assertIn("ERROR establecimiento VAL-001: estado_validacion: «validado» en la base, «pendiente»", salida)

    # --- 5. Exactitud posicional ------------------------------------------------------

    def test_distancia_al_gps_de_campo(self):
        # Coordenada de campo 0,0001° al oeste (~10,6 m en UTM 20S a esta latitud).
        Establecimiento.objects.filter(codigo="VAL-001").update(
            observaciones="[FICTICIO] Coordenada GPS de campo: -17.6975, -63.1456. Ubicación corregida."
        )
        salida = self.validar(con_errores=False)
        self.assertRegex(salida, r"INFO  establecimiento VAL-001: GPS de campo a 10,\d\d m de la ubicación corregida")
        self.assertIn("1 ubicaciones corregidas sobre la imagen", salida)
