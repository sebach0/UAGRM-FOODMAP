"""
Pruebas de la API con los DATOS REALES de gis/ (tarea 5.8).

Se ejecutan solo si la carpeta gis/ está disponible; si no, se omiten (skip):

    docker compose run --rm -v ./gis:/gis backend python manage.py test config.test_datos_reales

Comprueban invariantes y no cantidades, para seguir valiendo cuando el levantamiento
cambie (fotografías, locales nuevos): geometrías válidas, cada local dentro de su zona,
la API completa y coherente consigo misma y con PostGIS.
"""

import shutil
import tempfile
from collections import defaultdict
from io import StringIO
from pathlib import Path
from unittest import skipUnless

from django.conf import settings
from django.core.management import call_command
from django.db import connection
from django.test import override_settings
from rest_framework.test import APITestCase

GIS = Path(settings.BASE_DIR).parent / "gis"  # mismo valor por defecto que importar_gis


@skipUnless((GIS / "geojson").is_dir(), f"sin datos reales en {GIS} (montar con -v ./gis:/gis)")
class DatosRealesTests(APITestCase):
    @classmethod
    def setUpClass(cls):
        # Si existe gis/raw/fotos/, importar_gis copia las fotos: a una carpeta temporal.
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
        call_command("importar_gis", origen=GIS, stdout=StringIO())

    def get(self, url: str):
        respuesta = self.client.get(url, HTTP_ACCEPT="application/json")
        self.assertEqual(respuesta.status_code, 200, url)
        return respuesta.json()

    def sql(self, consulta: str, parametros=()) -> list[tuple]:
        with connection.cursor() as cur:
            cur.execute(consulta, parametros)
            return cur.fetchall()

    def punto_de_consulta(self) -> tuple[float, float]:
        """Centroide del predio MOD (lat, lon): un punto real dentro del campus."""
        ((lat, lon),) = self.sql(
            "SELECT ST_Y(c), ST_X(c) FROM (SELECT ST_PointOnSurface(geom) c"
            " FROM zones_zonauniversitaria WHERE codigo = 'MOD') t"
        )
        return lat, lon

    # --- Integridad de los datos en PostGIS ---------------------------------------------

    def test_geometrias_validas(self):
        for tabla, columna in (
            ("zones_zonauniversitaria", "geom"),
            ("zones_sendero", "geom"),
            ("establishments_establecimiento", "ubicacion"),
            ("establishments_establecimiento", "superficie"),
        ):
            ((invalidas,),) = self.sql(f"SELECT count(*) FROM {tabla} WHERE NOT ST_IsValid({columna})")
            self.assertEqual(invalidas, 0, f"{tabla}.{columna}")

    def test_cada_establecimiento_dentro_de_su_zona(self):
        fuera = self.sql(
            "SELECT e.codigo FROM establishments_establecimiento e"
            " JOIN zones_zonauniversitaria z ON z.id = e.zona_id WHERE NOT ST_Covers(z.geom, e.ubicacion)"
        )
        self.assertEqual(fuera, [])

    # --- La API entrega todo y es coherente -------------------------------------------

    def test_las_listas_entregan_todas_las_filas(self):
        for url, tabla, condicion in (
            ("/api/zonas/", "zones_zonauniversitaria", "TRUE"),
            ("/api/senderos/", "zones_sendero", "TRUE"),
            ("/api/establecimientos/", "establishments_establecimiento", "TRUE"),
            ("/api/superficies/", "establishments_establecimiento", "superficie IS NOT NULL"),
        ):
            ((filas,),) = self.sql(f"SELECT count(*) FROM {tabla} WHERE {condicion}")
            self.assertEqual(len(self.get(url)["features"]), filas, url)

    def test_cada_ficha_responde(self):
        for feature in self.get("/api/establecimientos/")["features"]:
            propiedades = self.get(f"/api/establecimientos/{feature['id']}/")["properties"]
            nombre = propiedades["nombre"]
            self.assertTrue(nombre is None or nombre.strip(), feature["id"])  # nunca ""
            if propiedades["superficie_m2"] is not None:
                self.assertGreater(propiedades["superficie_m2"], 0, feature["id"])

    def test_cada_sendero_tiene_longitud(self):
        for sendero in self.get("/api/senderos/")["features"]:
            self.assertGreater(sendero["properties"]["longitud_m"], 0, sendero["id"])

    def test_los_filtros_de_categoria_reparten_todos_los_locales(self):
        total = len(self.get("/api/establecimientos/")["features"])
        por_categoria = sum(
            len(self.get(f"/api/establecimientos/?categoria={c['codigo']}")["features"])
            for c in self.get("/api/categorias/")
        )
        self.assertEqual(por_categoria, total)

    # --- Operaciones espaciales ------------------------------------------------------

    def test_cercanos_ordenados_y_cercanos_a_la_geodesica(self):
        lat, lon = self.punto_de_consulta()
        features = self.get(f"/api/analisis/cercanos/?lat={lat}&lon={lon}")["features"]
        self.assertEqual(len(features), len(self.get("/api/establecimientos/")["features"]))
        distancias = [f["properties"]["distancia_m"] for f in features]
        self.assertEqual(distancias, sorted(distancias))
        geodesicas = dict(self.sql(
            "SELECT codigo, ST_Distance(ubicacion::geography, ST_SetSRID(ST_MakePoint(%s, %s), 4326)::geography)"
            " FROM establishments_establecimiento", [lon, lat],
        ))
        for feature in features:
            utm, geodesica = feature["properties"]["distancia_m"], geodesicas[feature["id"]]
            self.assertLess(abs(utm - geodesica), max(0.1, geodesica * 0.001), feature["id"])

    def test_radio_y_mas_cercano_coherentes_con_cercanos(self):
        lat, lon = self.punto_de_consulta()
        todos = self.get(f"/api/analisis/cercanos/?lat={lat}&lon={lon}")["features"]
        for radio in (50, 300, 1000):
            esperados = [f["id"] for f in todos if f["properties"]["distancia_m"] <= radio]
            dentro = self.get(f"/api/analisis/cercanos/?lat={lat}&lon={lon}&radio={radio}")["features"]
            self.assertEqual([f["id"] for f in dentro], esperados, radio)
        self.assertEqual(self.get(f"/api/analisis/mas-cercano/?lat={lat}&lon={lon}")["id"], todos[0]["id"])

    def test_superficies_por_zona_coherentes_con_las_capas(self):
        areas_zona = {z["id"]: z["properties"]["area_m2"] for z in self.get("/api/zonas/")["features"]}
        suma = defaultdict(float)
        cuenta = defaultdict(int)
        for est in self.get("/api/establecimientos/")["features"]:
            cuenta[est["properties"]["zona"]] += 1
        zona_de = {e["id"]: e["properties"]["zona"] for e in self.get("/api/establecimientos/")["features"]}
        for sup in self.get("/api/superficies/")["features"]:
            suma[zona_de[sup["id"]]] += sup["properties"]["area_m2"]
        for fila in self.get("/api/analisis/superficies/"):
            zona = fila["zona"]
            self.assertAlmostEqual(fila["area_predio_m2"], areas_zona[zona], delta=0.05, msg=zona)
            self.assertEqual(fila["establecimientos"], cuenta[zona], zona)
            # Cada área individual está redondeada a 0,1 m²: tolerancia de 0,05 por local.
            self.assertAlmostEqual(
                fila["superficie_establecimientos_m2"], suma[zona], delta=0.05 * max(1, cuenta[zona]), msg=zona,
            )
