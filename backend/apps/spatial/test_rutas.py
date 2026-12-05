"""
Pruebas del camino por los senderos (ADR-67).

1. RedTests: el algoritmo con redes pequeñas en coordenadas planas, sin base de datos.
2. RutasApiTests: /api/analisis/ruta/ y /api/analisis/mas-cercano/ con datos FICTICIOS:
   la zona y VAL-001 de datos_prueba/gis_ficticio/, VAL-002 a 100 m al este y una red
   inventada, medida en metros desde VAL-001 en UTM 20S (B = VAL-001):

        S1  (-10,30) ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┳━━━━━━━━━ (200,30)
                          ○ O (60,5)                       ┃ S3
            ● VAL-001 (0,0)        ● VAL-002 (100,0)       ┃
                                   (100,-12) ━━━━━━━━━━━━━━┛ (130,-12)
                                              S2

   Desde O: VAL-002 está más cerca en línea recta (40,3 m) pero caminando hay que
   rodear por S3 (179 m); VAL-001 está a 60,2 m en línea recta y a 115 m caminando.
"""

from io import StringIO

from django.contrib.gis.geos import LineString, Point
from django.core.management import call_command
from django.test import SimpleTestCase
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.establishments.models import UTM_20S, Categoria, Establecimiento
from apps.establishments.test_importacion import FICTICIO
from apps.spatial.red import ACCESO_MAXIMO_M, Red, Tramo, subtramo
from apps.zones.models import Sendero

URL_RUTA = "/api/analisis/ruta/"
URL_MAS_CERCANO = "/api/analisis/mas-cercano/"


class RedTests(SimpleTestCase):
    def test_subtramo_en_los_dos_sentidos(self):
        linea = [(0.0, 0.0), (10.0, 0.0), (10.0, 10.0)]
        self.assertEqual(subtramo(linea, 5, 15), [(5.0, 0.0), (10.0, 0.0), (10.0, 5.0)])
        self.assertEqual(subtramo(linea, 15, 5), [(10.0, 5.0), (10.0, 0.0), (5.0, 0.0)])

    def test_elige_la_rama_mas_corta(self):
        # Dos caminos de A (0,0) a B (10,0): directo por arriba (rodeo de 30 m) o
        # por abajo (20 m). Los tramos solo se conectan por sus extremos.
        red = Red([
            Tramo("X", [(0, 0), (0, 10), (10, 10), (10, 0)]),  # 30 m
            Tramo("X", [(0, 0), (5, -5), (10, 0)]),  # 2 × 7,07 = 14,1 m
        ])
        origen = red.anclar((-1, 0))  # se ancla en el nodo A
        destino = red.anclar((11, 0))  # se ancla en el nodo B
        camino = red.desde(origen).camino(destino)
        self.assertAlmostEqual(camino.recorrido, 14.14, places=2)
        self.assertIn((5.0, -5.0), camino.coords)

    def test_sin_conexion_no_hay_camino(self):
        red = Red([Tramo("X", [(0, 0), (10, 0)]), Tramo("X", [(0, 50), (10, 50)])])
        self.assertIsNone(red.desde(red.anclar((5, -1))).camino(red.anclar((5, 51))))

    def test_lejos_de_la_red_no_se_ancla(self):
        red = Red([Tramo("X", [(0, 0), (10, 0)])])
        self.assertIsNotNone(red.anclar((5, ACCESO_MAXIMO_M)))
        self.assertIsNone(red.anclar((5, ACCESO_MAXIMO_M + 1)))

    def test_ancla_solo_en_la_zona_pedida(self):
        red = Red([Tramo("A", [(0, 0), (10, 0)]), Tramo("B", [(0, 20), (10, 20)])])
        self.assertEqual(red.anclar((5, 1), zona="B").tramo.zona, "B")


class RutasApiTests(APITestCase):
    @classmethod
    def setUpTestData(cls):
        call_command("importar_gis", origen=FICTICIO, stdout=StringIO())
        cls.base = Establecimiento.objects.get(codigo="VAL-001")
        cls.b = cls.base.ubicacion.transform(UTM_20S, clone=True)
        Establecimiento.objects.create(
            codigo="VAL-002", zona=cls.base.zona, sector="VAL-E", nombre="[FICTICIO] Cafetería a 100 m",
            categoria=Categoria.objects.get(codigo="cafeteria"), ubicacion=cls.punto(100, 0),
            fecha_levantamiento=cls.base.fecha_levantamiento,
        )
        Sendero.objects.all().delete()  # el sendero del fixture se reemplaza por la red del esquema
        for n, coords in enumerate([[(-10, 30), (200, 30)], [(100, -12), (130, -12)], [(130, -12), (130, 30)]], 1):
            Sendero.objects.create(
                zona=cls.base.zona, geom=cls.linea(coords), tipo="peatonal", highway="footway",
                osm_id=900000 + n, osm_version=1, osm_fecha_edicion=timezone.now(), fuente="[FICTICIO]",
                fecha_descarga=timezone.now(), licencia="ODbL-1.0", atribucion="[FICTICIO]",
            )

    @classmethod
    def punto(cls, x: float, y: float) -> Point:
        return Point(cls.b.x + x, cls.b.y + y, srid=UTM_20S).transform(4326, clone=True)

    @classmethod
    def linea(cls, coords) -> LineString:
        return LineString([(cls.b.x + x, cls.b.y + y) for x, y in coords], srid=UTM_20S).transform(4326, clone=True)

    def get(self, url: str, x: float, y: float, estado: int = 200, **extra):
        p = self.punto(x, y)
        parametros = "&".join(f"{k}={v}" for k, v in {"lat": p.y, "lon": p.x, **extra}.items())
        respuesta = self.client.get(f"{url}?{parametros}", HTTP_ACCEPT="application/json")
        self.assertEqual(respuesta.status_code, estado, respuesta.content)
        return respuesta.json()

    def vertices(self, feature) -> list[tuple[int, int]]:
        """Vértices de la ruta en metros desde B, redondeados al metro."""
        utm = LineString(feature["geometry"]["coordinates"], srid=4326).transform(UTM_20S, clone=True)
        return [(round(x - self.b.x), round(y - self.b.y)) for x, y in utm.coords]

    # --- /ruta/ ----------------------------------------------------------------------

    def test_ruta_rodea_por_los_senderos(self):
        ruta = self.get(URL_RUTA, 60, 5, codigo="VAL-002")
        p = ruta["properties"]
        self.assertEqual((ruta["type"], ruta["geometry"]["type"], p["tipo"]), ("Feature", "LineString", "red"))
        self.assertAlmostEqual(p["acceso_origen_m"], 25.0, delta=0.1)
        self.assertAlmostEqual(p["recorrido_m"], 70 + 42 + 30, delta=0.1)
        self.assertAlmostEqual(p["acceso_destino_m"], 12.0, delta=0.1)
        self.assertAlmostEqual(p["longitud_m"], 179.0, delta=0.1)
        self.assertAlmostEqual(p["distancia_recta_m"], 40.3, delta=0.1)
        self.assertEqual(self.vertices(ruta), [(60, 30), (130, 30), (130, -12), (100, -12)])
        destino = Establecimiento.objects.get(codigo="VAL-002").ubicacion
        self.assertEqual(p["destino"], [round(destino.x, 7), round(destino.y, 7)])

    def test_ruta_por_un_mismo_tramo(self):
        ruta = self.get(URL_RUTA, 40, 25, codigo="VAL-001")
        self.assertEqual(ruta["properties"]["tipo"], "red")
        self.assertAlmostEqual(ruta["properties"]["longitud_m"], 5 + 40 + 30, delta=0.1)
        self.assertEqual(self.vertices(ruta), [(40, 30), (0, 30)])

    def test_junto_al_local_va_directo(self):
        ruta = self.get(URL_RUTA, 0, 5, codigo="VAL-001")
        self.assertEqual(ruta["properties"]["tipo"], "directo")
        self.assertAlmostEqual(ruta["properties"]["longitud_m"], 5.0, delta=0.1)

    def test_sin_camino_es_linea_recta(self):
        Sendero.objects.filter(osm_id=900003).delete()  # sin S3, S2 queda aislado
        ruta = self.get(URL_RUTA, 60, 5, codigo="VAL-002")
        self.assertEqual((ruta["properties"]["tipo"], ruta["properties"]["motivo"]), ("linea_recta", "sin_camino"))
        self.assertEqual(ruta["properties"]["longitud_m"], ruta["properties"]["distancia_recta_m"])
        self.assertEqual(self.vertices(ruta), [(60, 5), (100, 0)])

    def test_lejos_de_la_red_es_linea_recta(self):
        ruta = self.get(URL_RUTA, 60, -500, codigo="VAL-002")
        self.assertEqual((ruta["properties"]["tipo"], ruta["properties"]["motivo"]), ("linea_recta", "lejos_de_la_red"))

    def test_ruta_parametros_invalidos(self):
        self.get(URL_RUTA, 0, 0, estado=404, codigo="MOD-999")
        respuesta = self.client.get(f"{URL_RUTA}?codigo=VAL-001", HTTP_ACCEPT="application/json")
        self.assertEqual(respuesta.status_code, 400)

    # --- /mas-cercano/ por la red ----------------------------------------------------

    def test_mas_cercano_caminando_no_en_linea_recta(self):
        feature = self.get(URL_MAS_CERCANO, 60, 5)
        self.assertEqual(feature["id"], "VAL-001")  # VAL-002 está más cerca en línea recta
        self.assertAlmostEqual(feature["properties"]["distancia_red_m"], 115.0, delta=0.1)
        self.assertAlmostEqual(feature["properties"]["distancia_m"], 60.2, delta=0.1)
        # La misma distancia que da /ruta/ para ese local.
        ruta = self.get(URL_RUTA, 60, 5, codigo="VAL-001")
        self.assertEqual(ruta["properties"]["longitud_m"], feature["properties"]["distancia_red_m"])

    def test_mas_cercano_sin_camino_usa_la_linea_recta(self):
        Sendero.objects.filter(osm_id=900003).delete()
        feature = self.get(URL_MAS_CERCANO, 60, 5, categoria="cafeteria")  # solo VAL-002, sin camino
        self.assertEqual(feature["id"], "VAL-002")
        self.assertIsNone(feature["properties"]["distancia_red_m"])

    def test_mas_cercano_lejos_de_la_red_usa_la_linea_recta(self):
        feature = self.get(URL_MAS_CERCANO, 60, -500)
        self.assertEqual(feature["id"], "VAL-002")  # 501,6 m contra 503,6 m en línea recta
        self.assertIsNone(feature["properties"]["distancia_red_m"])
