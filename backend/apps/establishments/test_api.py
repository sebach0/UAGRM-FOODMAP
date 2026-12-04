"""
Pruebas de la API REST de solo lectura (tarea 5.5).

Cargan los datos FICTICIOS de datos_prueba/gis_ficticio/ con el comando importar_gis
(tarea 5.4): 1 zona, 1 sendero, 1 establecimiento con superficie, 2 horarios y 1 precio.
"""

from io import StringIO

from django.core.management import call_command
from django.db import connection
from django.test import override_settings
from rest_framework.test import APITestCase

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
