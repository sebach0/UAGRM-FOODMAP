"""
Pruebas de contrato de la API con el frontend y casos complementarios (tarea 5.8).

Contrato: cada capa entrega los atributos que declara el frontend en
frontend/src/features/map/layers/tipos.ts, con sus tipos; en particular, un nombre
desconocido llega como null (el frontend muestra "Sin nombre visible" con `nombre ?? …`).

Datos: los FICTICIOS de datos_prueba/gis_ficticio/ más establecimientos creados aquí.
"""

import shutil
import tempfile
from io import BytesIO, StringIO
from pathlib import Path

from django.contrib.gis.geos import Point
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.db import connection
from django.test import override_settings
from django.test.utils import CaptureQueriesContext
from PIL import Image
from rest_framework.test import APITestCase

from apps.establishments.models import Categoria, Establecimiento, Fotografia, Horario
from apps.establishments.test_importacion import FICTICIO

ZONAS = {"MOD", "CAM", "VAL"}
CATEGORIAS = {"comedor", "cafeteria", "restaurante", "kiosco", "puesto"}
TIPOS_SENDERO = {"peatonal", "vehicular interno"}
CONFIANZAS = {"alta", "media", "baja"}

# Endpoints de lista con su tipo de geometría (None: no es GeoJSON).
LISTAS = {
    "/api/zonas/": "MultiPolygon",
    "/api/senderos/": "LineString",
    "/api/establecimientos/": "Point",
    "/api/superficies/": "MultiPolygon",
    "/api/categorias/": None,
    "/api/analisis/cercanos/?lat=-17.697&lon=-63.142": "Point",
    "/api/analisis/mas-cercano/?lat=-17.697&lon=-63.142": None,
    "/api/analisis/superficies/": None,
}


def crear_establecimiento(codigo: str, nombre: str = "", desplazamiento: float = 0.0) -> Establecimiento:
    base = Establecimiento.objects.get(codigo="VAL-001")
    return Establecimiento.objects.create(
        codigo=codigo, zona=base.zona, sector="VAL-E", nombre=nombre,
        categoria=Categoria.objects.get(codigo="kiosco"),
        ubicacion=Point(base.ubicacion.x + desplazamiento, base.ubicacion.y, srid=4326),
        fecha_levantamiento=base.fecha_levantamiento,
    )


class ContratoConElFrontendTests(APITestCase):
    """Atributos y tipos que lee el frontend (tipos.ts), capa por capa."""

    @classmethod
    def setUpTestData(cls):
        call_command("importar_gis", origen=FICTICIO, stdout=StringIO())
        crear_establecimiento("VAL-002", nombre="", desplazamiento=0.0002)  # local sin nombre visible

    def features(self, url: str, geometria: str) -> list[dict]:
        datos = self.client.get(url, HTTP_ACCEPT="application/json").json()
        self.assertEqual(datos["type"], "FeatureCollection", url)
        for feature in datos["features"]:
            self.assertEqual(feature["geometry"]["type"], geometria, url)
        return [f["properties"] for f in datos["features"]]

    def assertTextoONulo(self, valor):
        self.assertTrue(valor is None or (isinstance(valor, str) and valor != ""), repr(valor))

    def test_zonas(self):
        for zona in self.features("/api/zonas/", "MultiPolygon"):
            self.assertIn(zona["zona"], ZONAS)
            self.assertIsInstance(zona["nombre"], str)  # tipos.ts dice nombre_zona: se ajusta en la 6.3

    def test_senderos(self):
        for sendero in self.features("/api/senderos/", "LineString"):
            self.assertIn(sendero["zona"], ZONAS)
            self.assertIn(sendero["tipo"], TIPOS_SENDERO)
            self.assertTextoONulo(sendero["nombre"])
        self.assertIsNone(sendero["nombre"])  # el tramo ficticio no tiene nombre en OSM

    def test_superficies(self):
        for superficie in self.features("/api/superficies/", "MultiPolygon"):
            self.assertIsInstance(superficie["codigo"], str)
            self.assertIn(superficie["confianza"], CONFIANZAS)

    def test_establecimientos(self):
        for est in self.features("/api/establecimientos/", "Point"):
            self.assertIsInstance(est["codigo"], str)
            self.assertTextoONulo(est["nombre"])
            self.assertIn(est["categoria"], CATEGORIAS)
            self.assertIn(est["zona"], ZONAS)

    def test_nombre_vacio_llega_como_null_en_todas_las_vistas(self):
        urls = (
            "/api/establecimientos/?categoria=kiosco",
            "/api/analisis/cercanos/?lat=-17.697&lon=-63.142&categoria=kiosco",
        )
        for url in urls:
            (feature,) = self.client.get(url, HTTP_ACCEPT="application/json").json()["features"]
            self.assertIsNone(feature["properties"]["nombre"], url)
        ficha = self.client.get("/api/establecimientos/VAL-002/", HTTP_ACCEPT="application/json").json()
        self.assertIsNone(ficha["properties"]["nombre"])
        # En la base sigue guardado como texto vacío (ADR-42).
        self.assertEqual(Establecimiento.objects.get(codigo="VAL-002").nombre, "")

    def test_nombre_con_texto_no_cambia(self):
        ficha = self.client.get("/api/establecimientos/VAL-001/", HTTP_ACCEPT="application/json").json()
        self.assertEqual(ficha["properties"]["nombre"], "[FICTICIO] Local de prueba")


class CasosComplementariosTests(APITestCase):
    """404, ficha sin superficie, API navegable y número de consultas SQL."""

    @classmethod
    def setUpTestData(cls):
        call_command("importar_gis", origen=FICTICIO, stdout=StringIO())
        crear_establecimiento("VAL-002", nombre="[FICTICIO] Sin superficie", desplazamiento=0.0002)

    def test_detalles_inexistentes_responden_404(self):
        for url in (
            "/api/establecimientos/VAL-999/",
            "/api/superficies/VAL-002/",  # existe, pero no tiene superficie
            "/api/categorias/pizzeria/",
            "/api/senderos/999999/",
        ):
            self.assertEqual(self.client.get(url).status_code, 404, url)

    def test_ficha_sin_superficie(self):
        ficha = self.client.get("/api/establecimientos/VAL-002/", HTTP_ACCEPT="application/json").json()
        self.assertIsNone(ficha["properties"]["superficie_m2"])
        self.assertEqual((ficha["properties"]["horarios"], ficha["properties"]["precios"]), ([], []))

    def test_api_navegable_en_html(self):
        # El navegador pide text/html: DRF responde con su API navegable (errores de
        # plantilla o de formulario de filtros aparecerían aquí, no en el JSON).
        for url in LISTAS:
            respuesta = self.client.get(url, HTTP_ACCEPT="text/html")
            self.assertEqual(respuesta.status_code, 200, url)
            self.assertTrue(respuesta["Content-Type"].startswith("text/html"), url)

    def test_json_por_defecto(self):
        for url in LISTAS:
            self.assertEqual(self.client.get(url)["Content-Type"], "application/json", url)

    def consultas(self, url: str) -> int:
        with CaptureQueriesContext(connection) as contexto:
            self.assertEqual(self.client.get(url, HTTP_ACCEPT="application/json").status_code, 200, url)
        return len(contexto.captured_queries)

    def test_numero_de_consultas_no_crece_con_los_datos(self):
        """Sin el problema N+1: las consultas no dependen de cuántos locales hay."""
        urls = [url for url in LISTAS if url != "/api/analisis/mas-cercano/?lat=-17.697&lon=-63.142"]
        antes = {url: self.consultas(url) for url in urls}
        for i in range(3, 6):
            local = crear_establecimiento(f"VAL-00{i}", nombre=f"[FICTICIO] Local {i}", desplazamiento=0.0001 * i)
            Horario.objects.create(establecimiento=local, dia=1, hora_apertura="08:00", hora_cierre="12:00")
        despues = {url: self.consultas(url) for url in urls}
        self.assertEqual(antes, despues)

    def test_consultas_de_la_lista_y_de_la_ficha(self):
        # Lista: 1 consulta (establecimientos con zona y categoría en un JOIN).
        self.assertEqual(self.consultas("/api/establecimientos/"), 1)
        # Ficha: 1 del establecimiento + 1 por cada relación (horarios, precios, fotografías).
        self.assertEqual(self.consultas("/api/establecimientos/VAL-001/"), 4)


class FotografiaEnLaFichaTests(APITestCase):
    """La ficha entrega la URL absoluta de cada fotografía."""

    @classmethod
    def setUpClass(cls):
        cls.media = tempfile.mkdtemp()
        cls.ajustes = override_settings(MEDIA_ROOT=cls.media)
        cls.ajustes.enable()
        super().setUpClass()

    @classmethod
    def tearDownClass(cls):
        super().tearDownClass()
        cls.ajustes.disable()
        shutil.rmtree(cls.media, ignore_errors=True)

    @classmethod
    def setUpTestData(cls):
        call_command("importar_gis", origen=FICTICIO, stdout=StringIO())
        imagen = BytesIO()
        Image.new("RGB", (4, 4), "white").save(imagen, "JPEG")
        Fotografia.objects.create(
            establecimiento=Establecimiento.objects.get(codigo="VAL-001"), tipo="fachada",
            imagen=SimpleUploadedFile("val-001_ficticia.jpg", imagen.getvalue(), content_type="image/jpeg"),
            fecha="2026-12-01",
        )

    def test_url_absoluta_de_la_fotografia(self):
        ficha = self.client.get("/api/establecimientos/VAL-001/", HTTP_ACCEPT="application/json").json()
        (foto,) = ficha["properties"]["fotografias"]
        self.assertTrue(foto["url"].startswith("http://testserver/media/fotos/val-001_ficticia"), foto["url"])
        self.assertEqual(foto["tipo"], "fachada")
        # El archivo está donde apunta la URL (Django solo lo sirve con DEBUG=True).
        ruta = Fotografia.objects.get().imagen.path
        self.assertTrue(ruta.startswith(self.media) and Path(ruta).is_file(), ruta)
