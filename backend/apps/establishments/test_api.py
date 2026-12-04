"""
Pruebas de la API REST de solo lectura (tarea 5.5) y de sus filtros (tarea 5.6).

Cargan los datos FICTICIOS de datos_prueba/gis_ficticio/ con el comando importar_gis
(tarea 5.4): 1 zona, 1 sendero, 1 establecimiento con superficie, 2 horarios y 1 precio.
"""

from io import StringIO

from django.contrib.gis.geos import Point
from django.core.management import call_command
from django.db import connection
from django.test import override_settings
from rest_framework.test import APITestCase

from apps.establishments.models import Categoria, Establecimiento
from apps.establishments.test_importacion import FICTICIO


def st_area_utm(tabla: str, columna: str, codigo: str) -> float:
    """Área calculada directamente en PostGIS, para comparar con la API."""
    with connection.cursor() as cur:
        cur.execute(
            f"SELECT ST_Area(ST_Transform({columna}, 32720)) FROM {tabla} WHERE codigo = %s", [codigo],
        )
        return cur.fetchone()[0]


@override_settings(CORS_ALLOWED_ORIGINS=["http://localhost:5173"])
class ApiTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("importar_gis", origen=FICTICIO, stdout=StringIO())

    def get(self, url: str):
        respuesta = self.client.get(url, HTTP_ACCEPT="application/json")
        self.assertEqual(respuesta.status_code, 200, url)
        return respuesta.json()

    def assertFeatureCollection(self, datos: dict, tipo: str, cantidad: int) -> dict:
        self.assertEqual(datos["type"], "FeatureCollection")
        self.assertEqual(len(datos["features"]), cantidad)
        feature = datos["features"][0]
        self.assertEqual(feature["type"], "Feature")
        self.assertEqual(feature["geometry"]["type"], tipo)
        return feature

    def test_raiz_lista_los_endpoints(self):
        datos = self.get("/api/")
        self.assertEqual(set(datos), {"zonas", "senderos", "establecimientos", "superficies", "categorias"})

    def test_zonas(self):
        zona = self.assertFeatureCollection(self.get("/api/zonas/"), "MultiPolygon", 1)
        self.assertEqual(zona["id"], "VAL")
        self.assertEqual(zona["properties"]["zona"], "VAL")  # el frontend usa properties.zona
        self.assertAlmostEqual(
            zona["properties"]["area_m2"], st_area_utm("zones_zonauniversitaria", "geom", "VAL"), places=0,
        )

    def test_detalle_de_zona_y_codigo_inexistente(self):
        self.assertEqual(self.get("/api/zonas/VAL/")["id"], "VAL")
        self.assertEqual(self.client.get("/api/zonas/XXX/").status_code, 404)

    def test_senderos(self):
        sendero = self.assertFeatureCollection(self.get("/api/senderos/"), "LineString", 1)
        self.assertIsInstance(sendero["id"], int)
        propiedades = sendero["properties"]
        self.assertEqual(propiedades["zona"], "VAL")
        self.assertEqual(propiedades["tipo"], "peatonal")
        self.assertGreater(propiedades["longitud_m"], 0)  # calculada por PostGIS, no importada
        # Licencia y atribución viajan con cada tramo (obligación de la ODbL).
        self.assertEqual(propiedades["licencia"], "[FICTICIO]")
        self.assertEqual(propiedades["atribucion"], "[FICTICIO]")

    def test_establecimientos_lista_liviana(self):
        est = self.assertFeatureCollection(self.get("/api/establecimientos/"), "Point", 1)
        self.assertEqual(est["id"], "VAL-001")
        self.assertEqual(set(est["properties"]), {"codigo", "nombre", "categoria", "zona", "sector"})
        self.assertEqual(est["properties"]["codigo"], "VAL-001")  # el frontend usa properties.codigo
        self.assertEqual(est["properties"]["categoria"], "comedor")

    def test_ficha_del_establecimiento(self):
        ficha = self.get("/api/establecimientos/VAL-001/")["properties"]
        self.assertEqual(ficha["categoria_nombre"], "Comedor universitario")
        self.assertEqual([h["dia_nombre"] for h in ficha["horarios"]], ["lunes", "miércoles"])
        self.assertEqual(ficha["horarios"][0]["hora_apertura"], "08:00")
        self.assertEqual(ficha["precios"][0]["precio_bs"], 12)  # número, no texto
        self.assertEqual(ficha["fotografias"], [])
        self.assertAlmostEqual(
            ficha["superficie_m2"],
            st_area_utm("establishments_establecimiento", "superficie", "VAL-001"), places=0,
        )

    def test_superficies(self):
        sup = self.assertFeatureCollection(self.get("/api/superficies/"), "MultiPolygon", 1)
        self.assertEqual(sup["properties"]["codigo"], "VAL-001")
        self.assertEqual(sup["properties"]["confianza"], "alta")

    def test_categorias(self):
        codigos = [c["codigo"] for c in self.get("/api/categorias/")]
        self.assertEqual(codigos, ["comedor", "cafeteria", "restaurante", "kiosco", "puesto"])

    def test_coordenadas_con_7_decimales_como_maximo(self):
        lon, lat = self.get("/api/establecimientos/")["features"][0]["geometry"]["coordinates"]
        for valor in (lon, lat):
            self.assertLessEqual(len(str(valor).split(".")[1]), 7)

    def test_solo_lectura(self):
        for url in ("/api/zonas/", "/api/establecimientos/", "/api/categorias/"):
            self.assertEqual(self.client.post(url, {}).status_code, 405, url)
        self.assertEqual(self.client.delete("/api/establecimientos/VAL-001/").status_code, 405)

    def test_cors_para_el_frontend(self):
        respuesta = self.client.get("/api/establecimientos/", HTTP_ORIGIN="http://localhost:5173")
        self.assertEqual(respuesta.headers.get("Access-Control-Allow-Origin"), "http://localhost:5173")


class FiltrosTests(APITestCase):
    """Filtros de la tarea 5.6, con los datos ficticios más un segundo establecimiento."""

    @classmethod
    def setUpTestData(cls):
        call_command("importar_gis", origen=FICTICIO, stdout=StringIO())
        base = Establecimiento.objects.get(codigo="VAL-001")
        Establecimiento.objects.create(
            codigo="VAL-002", zona=base.zona, sector="VAL-E", nombre="[FICTICIO] Café Ñandú",
            categoria=Categoria.objects.get(codigo="cafeteria"), referencia_ubicacion="[FICTICIO] Biblioteca",
            ubicacion=Point(-63.1420, -17.6970, srid=4326), fecha_levantamiento=base.fecha_levantamiento,
        )

    def codigos(self, url: str) -> list[str]:
        respuesta = self.client.get(url, HTTP_ACCEPT="application/json")
        self.assertEqual(respuesta.status_code, 200, url)
        return sorted(f["id"] for f in respuesta.json()["features"])

    def error(self, url: str) -> dict:
        respuesta = self.client.get(url, HTTP_ACCEPT="application/json")
        self.assertEqual(respuesta.status_code, 400, url)
        return respuesta.json()

    def test_por_zona(self):
        self.assertEqual(self.codigos("/api/establecimientos/?zona=VAL"), ["VAL-001", "VAL-002"])
        self.assertEqual(self.codigos("/api/establecimientos/?zona=MOD"), [])

    def test_por_una_o_varias_categorias(self):
        self.assertEqual(self.codigos("/api/establecimientos/?categoria=cafeteria"), ["VAL-002"])
        self.assertEqual(self.codigos("/api/establecimientos/?categoria=cafeteria,comedor"), ["VAL-001", "VAL-002"])

    def test_texto_sin_distinguir_mayusculas_ni_tildes(self):
        for texto in ("cafe", "CAFÉ", "nandu", "Ñandú"):
            self.assertEqual(self.codigos(f"/api/establecimientos/?q={texto}"), ["VAL-002"], texto)
        self.assertEqual(self.codigos("/api/establecimientos/?q=biblioteca"), ["VAL-002"])  # referencia
        self.assertEqual(self.codigos("/api/establecimientos/?q=no-existe"), [])

    def test_filtros_combinados(self):
        self.assertEqual(self.codigos("/api/establecimientos/?zona=VAL&categoria=comedor&q=local"), ["VAL-001"])
        self.assertEqual(self.codigos("/api/establecimientos/?zona=VAL&categoria=comedor&q=cafe"), [])

    def test_codigos_inexistentes_responden_400(self):
        self.assertIn("zona", self.error("/api/establecimientos/?zona=XYZ"))
        self.assertIn("categoria", self.error("/api/establecimientos/?categoria=pizzeria"))
        self.assertIn("categoria", self.error("/api/establecimientos/?categoria=cafeteria,pizzeria"))
        self.assertIn("tipo", self.error("/api/senderos/?tipo=xyz"))
        self.assertIn("zona", self.error("/api/superficies/?zona=XYZ"))

    def test_senderos_y_superficies_por_zona(self):
        self.assertEqual(len(self.codigos("/api/senderos/?zona=VAL&tipo=peatonal")), 1)
        self.assertEqual(self.codigos("/api/senderos/?tipo=vehicular%20interno"), [])
        self.assertEqual(self.codigos("/api/superficies/?zona=VAL"), ["VAL-001"])  # VAL-002 no tiene superficie
