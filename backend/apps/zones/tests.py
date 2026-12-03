"""
Pruebas del Admin de zonas y senderos (tarea 5.3).

Requieren PostGIS (PC con Docker) y las migraciones de la tarea 5.2:
    python manage.py test apps.zones

Los datos son ficticios (prefijo [FICTICIO]) y viven solo en la base de
prueba temporal que Django crea y borra.
"""

from django.contrib.auth import get_user_model
from django.contrib.gis.geos import LineString, MultiPolygon, Polygon
from django.db import connection
from django.test import TestCase
from django.urls import reverse

from .models import Sendero, ZonaUniversitaria

# Cuadrado de 0,002° (≈ 210 m) alrededor de la Ciudadela, en EPSG:4326.
CUADRADO = Polygon.from_bbox((-63.196, -17.776, -63.194, -17.774))
CUADRADO.srid = 4326


def crear_zona(**extra):
    datos = {
        "codigo": "MOD",
        "nombre": "[FICTICIO] Zona de prueba",
        "geom": MultiPolygon(CUADRADO, srid=4326),
        "fuente": "[FICTICIO]",
        "licencia": "ODbL 1.0",
        "atribucion": "[FICTICIO]",
    }
    datos.update(extra)
    return ZonaUniversitaria.objects.create(**datos)


def fila_del_listado(respuesta, pk):
    """Objeto de la página del listado del Admin (ya trae las anotaciones)."""
    return next(obj for obj in respuesta.context["cl"].result_list if obj.pk == pk)


def medir_en_postgis(sql, pk):
    """Ejecuta ST_Area/ST_Length directamente en PostGIS, sin pasar por el ORM."""
    with connection.cursor() as cursor:
        cursor.execute(sql, [pk])
        return cursor.fetchone()[0]


class ZonasAdminTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = get_user_model().objects.create_superuser("admin_prueba", password="clave-de-prueba")
        cls.zona = crear_zona()
        cls.sendero = Sendero.objects.create(
            zona=cls.zona,
            geom=LineString((-63.1955, -17.7755), (-63.1945, -17.7745), srid=4326),
            tipo=Sendero.Tipo.PEATONAL,
            highway="footway",
            nombre="[FICTICIO] Sendero de prueba",
            osm_id=1,
            osm_version=1,
            osm_fecha_edicion="2026-01-01T00:00:00Z",
            fuente="[FICTICIO]",
            fecha_descarga="2026-01-01T00:00:00Z",
            licencia="ODbL 1.0",
            atribucion="[FICTICIO]",
        )

    def setUp(self):
        self.client.force_login(self.admin)

    def test_paginas_del_admin_responden(self):
        urls = [
            reverse("admin:zones_zonauniversitaria_changelist"),
            reverse("admin:zones_zonauniversitaria_add"),
            reverse("admin:zones_zonauniversitaria_change", args=[self.zona.pk]),
            reverse("admin:zones_sendero_changelist"),
            reverse("admin:zones_sendero_add"),
            reverse("admin:zones_sendero_change", args=[self.sendero.pk]),
        ]
        for url in urls:
            with self.subTest(url=url):
                self.assertEqual(self.client.get(url).status_code, 200)

    def test_mapa_centrado_en_la_uagrm(self):
        respuesta = self.client.get(reverse("admin:zones_zonauniversitaria_add"))
        self.assertContains(respuesta, "-63.195")
        self.assertContains(respuesta, "-17.775")

    def test_area_del_admin_coincide_con_st_area_en_32720(self):
        esperado = medir_en_postgis(
            "SELECT ST_Area(ST_Transform(geom, 32720)) FROM zones_zonauniversitaria WHERE id = %s",
            self.zona.pk,
        )
        respuesta = self.client.get(reverse("admin:zones_zonauniversitaria_changelist"))
        zona = fila_del_listado(respuesta, self.zona.pk)
        self.assertAlmostEqual(zona.area_m2.sq_m, esperado, places=3)
        # Un cuadrado de ~210 m de lado: el área debe rondar los 44 000 m².
        self.assertTrue(40_000 < esperado < 50_000, esperado)

    def test_longitud_del_admin_coincide_con_st_length_en_32720(self):
        esperado = medir_en_postgis(
            "SELECT ST_Length(ST_Transform(geom, 32720)) FROM zones_sendero WHERE id = %s",
            self.sendero.pk,
        )
        respuesta = self.client.get(reverse("admin:zones_sendero_changelist"))
        sendero = fila_del_listado(respuesta, self.sendero.pk)
        self.assertAlmostEqual(sendero.longitud_m.m, esperado, places=3)

    def test_busqueda_de_senderos_con_texto_no_falla(self):
        # "=osm_id" es numérico: un término de texto no debe provocar un error.
        url = reverse("admin:zones_sendero_changelist")
        self.assertEqual(self.client.get(url, {"q": "sendero"}).status_code, 200)
        self.assertContains(self.client.get(url, {"q": "1"}), "Sendero de prueba")
