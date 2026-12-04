"""
Pruebas de las operaciones espaciales (tarea 5.7).

Datos: los FICTICIOS de datos_prueba/gis_ficticio/ (zona VAL y VAL-001 con superficie)
más VAL-002, creado exactamente 100 m al este de VAL-001 en UTM 20S. Así la distancia
esperada se conoce de antemano, sin depender de la API.
"""

from io import StringIO

from django.contrib.gis.geos import Point
from django.core.management import call_command
from django.db import connection
from rest_framework.test import APITestCase

from apps.establishments.models import UTM_20S, Categoria, Establecimiento
from apps.establishments.test_api import st_area_utm
from apps.establishments.test_importacion import FICTICIO
from apps.spatial.views import CercanosView

URL_CERCANOS = "/api/analisis/cercanos/"
URL_MAS_CERCANO = "/api/analisis/mas-cercano/"


def desplazar_en_utm(punto: Point, este_m: float) -> Point:
    """Mueve un punto 4326 una distancia exacta hacia el este, midiendo en UTM 20S."""
    utm = punto.transform(UTM_20S, clone=True)
    utm.x += este_m
    return utm.transform(4326, clone=True)


class OperacionesEspacialesTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("importar_gis", origen=FICTICIO, stdout=StringIO())
        base = Establecimiento.objects.get(codigo="VAL-001")
        cls.origen = base.ubicacion  # el punto de consulta es la entrada de VAL-001
        cls.a_100_m = desplazar_en_utm(base.ubicacion, 100)
        Establecimiento.objects.create(
            codigo="VAL-002", zona=base.zona, sector="VAL-E", nombre="[FICTICIO] Cafetería a 100 m",
            categoria=Categoria.objects.get(codigo="cafeteria"), ubicacion=cls.a_100_m,
            fecha_levantamiento=base.fecha_levantamiento,
        )

    def consulta(self, url: str, punto: Point, **extra) -> str:
        parametros = "&".join(f"{k}={v}" for k, v in {"lat": punto.y, "lon": punto.x, **extra}.items())
        return f"{url}?{parametros}"

    def get(self, url: str, estado: int = 200):
        respuesta = self.client.get(url, HTTP_ACCEPT="application/json")
        self.assertEqual(respuesta.status_code, estado, url)
        return respuesta.json()

    def distancias(self, url: str) -> list[tuple[str, float]]:
        return [(f["id"], f["properties"]["distancia_m"]) for f in self.get(url)["features"]]

    # --- Distancias (7.2) --------------------------------------------------------

    def test_ordena_por_distancia_en_metros(self):
        (cerca, d0), (lejos, d1) = self.distancias(self.consulta(URL_CERCANOS, self.origen))
        self.assertEqual((cerca, lejos), ("VAL-001", "VAL-002"))
        self.assertEqual(d0, 0.0)
        self.assertAlmostEqual(d1, 100.0, delta=0.1)  # 100 m exactos en UTM 20S

    def test_distancia_igual_a_postgis_y_cercana_a_la_geodesica(self):
        punto = Point(-63.1500, -17.7000, srid=4326)  # un punto cualquiera cerca de la zona
        api = dict(self.distancias(self.consulta(URL_CERCANOS, punto)))
        with connection.cursor() as cur:
            cur.execute(
                "SELECT codigo,"
                "  ST_Distance(ST_Transform(ubicacion, 32720), ST_Transform(ST_GeomFromEWKT(%s), 32720)),"
                "  ST_Distance(ubicacion::geography, ST_GeomFromEWKT(%s)::geography)"
                " FROM establishments_establecimiento",
                [punto.ewkt, punto.ewkt],
            )
            for codigo, utm, geodesica in cur.fetchall():
                self.assertAlmostEqual(api[codigo], utm, delta=0.05)
                # UTM 20S es adecuado a esta escala: difiere de la geodésica en menos del 0,1 %.
                self.assertLess(abs(utm - geodesica) / geodesica, 0.001, codigo)

    def test_acepta_los_filtros_de_la_api(self):
        url = self.consulta(URL_CERCANOS, self.origen, categoria="cafeteria")
        self.assertEqual([c for c, _ in self.distancias(url)], ["VAL-002"])

    # --- Radio (7.4) ---------------------------------------------------------------

    def test_busqueda_por_radio(self):
        self.assertEqual(len(self.distancias(self.consulta(URL_CERCANOS, self.origen, radio=150))), 2)
        self.assertEqual(
            [c for c, _ in self.distancias(self.consulta(URL_CERCANOS, self.origen, radio=50))], ["VAL-001"],
        )

    def test_radio_usa_el_indice_espacial_en_utm(self):
        # Con 2 filas el planificador prefiere recorrer la tabla; se desactiva ese
        # recorrido solo para comprobar que el índice funcional es utilizable.
        # Sin las uniones con zona y categoría (select_related(None)): con ellas, y
        # según las estadísticas del momento, puede recorrer la tabla por el índice
        # de categoria_id, y la prueba fallaba de forma intermitente (tarea 8.2).
        vista = CercanosView()
        vista.request = type("Peticion", (), {"query_params": {"lat": self.origen.y, "lon": self.origen.x, "radio": 100}})
        with connection.cursor() as cur:
            cur.execute("SET LOCAL enable_seqscan = off")
        self.assertIn("establecimiento_ubicacion_utm", vista.get_queryset().select_related(None).explain())

    # --- Más cercano (7.3) -----------------------------------------------------------

    def test_mas_cercano(self):
        cerca_de_val_002 = desplazar_en_utm(self.origen, 90)
        feature = self.get(self.consulta(URL_MAS_CERCANO, cerca_de_val_002))
        self.assertEqual(feature["type"], "Feature")
        self.assertEqual(feature["id"], "VAL-002")
        self.assertAlmostEqual(feature["properties"]["distancia_m"], 10.0, delta=0.1)

    def test_mas_cercano_con_filtros_y_sin_resultados(self):
        cerca_de_val_002 = desplazar_en_utm(self.origen, 90)
        self.assertEqual(self.get(self.consulta(URL_MAS_CERCANO, cerca_de_val_002, categoria="comedor"))["id"], "VAL-001")
        self.get(self.consulta(URL_MAS_CERCANO, self.origen, zona="MOD"), estado=404)

    # --- Superficies por zona (7.5) ----------------------------------------------------

    def test_superficies_por_zona(self):
        (val,) = self.get("/api/analisis/superficies/")
        self.assertEqual(val["zona"], "VAL")
        self.assertEqual((val["establecimientos"], val["con_superficie"]), (2, 1))  # VAL-002 sin superficie
        self.assertAlmostEqual(val["area_predio_m2"], st_area_utm("zones_zonauniversitaria", "geom", "VAL"), places=0)
        self.assertAlmostEqual(
            val["superficie_establecimientos_m2"],
            st_area_utm("establishments_establecimiento", "superficie", "VAL-001"), places=0,
        )

    # --- Parámetros inválidos ----------------------------------------------------------

    def test_parametros_invalidos_responden_400(self):
        casos = {
            f"{URL_CERCANOS}?lat=200&lon=-63": "lat",
            f"{URL_CERCANOS}?lat=-17.7&lon=-63.1&radio=0": "radio",
            f"{URL_CERCANOS}?lat=-17.7&lon=-63.1&radio=5000": "radio",
            f"{URL_CERCANOS}?lat=abc&lon=-63.1": "lat",
            f"{URL_MAS_CERCANO}?lat=-17.7": "lon",
            f"{URL_CERCANOS}?lat=-17.7&lon=-63.1&zona=XYZ": "zona",
        }
        for url, campo in casos.items():
            self.assertIn(campo, self.get(url, estado=400), url)

    def test_solo_lectura(self):
        self.assertEqual(self.client.post(self.consulta(URL_CERCANOS, self.origen), {}).status_code, 405)
