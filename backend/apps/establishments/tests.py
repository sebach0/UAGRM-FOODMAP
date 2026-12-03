"""
Pruebas del Admin de establecimientos (tarea 5.3) y de las reglas de los
modelos que el Admin aplica al guardar (tarea 5.1).

Requieren PostGIS (PC con Docker) y las migraciones de la tarea 5.2:
    python manage.py test apps.establishments

Los datos son ficticios (prefijo [FICTICIO]) y viven solo en la base de
prueba temporal que Django crea y borra.
"""

import datetime
from decimal import Decimal

from django.contrib.auth import get_user_model
from django.contrib.gis.geos import MultiPolygon, Point, Polygon
from django.core.exceptions import ValidationError
from django.db import IntegrityError, connection
from django.test import TestCase
from django.urls import reverse

from apps.zones.tests import crear_zona, fila_del_listado

from .models import Categoria, Establecimiento, Horario, PrecioReferencial

# Local de ~20 × 20 m dentro de la zona de prueba (EPSG:4326).
LOCAL = Polygon.from_bbox((-63.1951, -17.7751, -63.1949, -17.7749))
LOCAL.srid = 4326


class DatosDePrueba(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = get_user_model().objects.create_superuser("admin_prueba", password="clave-de-prueba")
        cls.zona = crear_zona()
        cls.categoria = Categoria.objects.create(
            codigo="cafeteria", nombre="[FICTICIO] Cafetería", criterio="[FICTICIO]",
        )
        cls.establecimiento = Establecimiento.objects.create(
            codigo="MOD-001",
            zona=cls.zona,
            sector="MOD-NE",
            nombre="[FICTICIO] Local de prueba",
            categoria=cls.categoria,
            ubicacion=Point(-63.195, -17.775, srid=4326),
            superficie=MultiPolygon(LOCAL, srid=4326),
            fecha_levantamiento=datetime.date(2026, 1, 1),
        )

    def nuevo_establecimiento(self, **cambios):
        """Copia sin guardar del establecimiento de prueba, con cambios."""
        datos = {
            "codigo": "MOD-002",
            "zona": self.zona,
            "sector": "MOD-NE",
            "categoria": self.categoria,
            "ubicacion": Point(-63.195, -17.775, srid=4326),
            "fecha_levantamiento": datetime.date(2026, 1, 1),
        }
        datos.update(cambios)
        return Establecimiento(**datos)


class EstablecimientosAdminTests(DatosDePrueba):
    def setUp(self):
        self.client.force_login(self.admin)

    def test_paginas_del_admin_responden(self):
        urls = [
            reverse("admin:establishments_categoria_changelist"),
            reverse("admin:establishments_categoria_add"),
            reverse("admin:establishments_categoria_change", args=[self.categoria.pk]),
            reverse("admin:establishments_establecimiento_changelist"),
            reverse("admin:establishments_establecimiento_add"),
            reverse("admin:establishments_establecimiento_change", args=[self.establecimiento.pk]),
        ]
        for url in urls:
            with self.subTest(url=url):
                self.assertEqual(self.client.get(url).status_code, 200)

    def test_ficha_incluye_las_tablas_asociadas(self):
        respuesta = self.client.get(
            reverse("admin:establishments_establecimiento_change", args=[self.establecimiento.pk]),
        )
        for prefijo in ("horarios", "precios", "fotografias", "ambientes"):
            with self.subTest(tabla=prefijo):
                self.assertContains(respuesta, f'name="{prefijo}-TOTAL_FORMS"')

    def test_tablas_asociadas_sin_pantalla_propia(self):
        for modelo in ("horario", "precioreferencial", "fotografia", "ambiente"):
            with self.subTest(modelo=modelo):
                url = f"/admin/establishments/{modelo}/"
                self.assertEqual(self.client.get(url).status_code, 404)

    def test_superficie_del_admin_coincide_con_st_area_en_32720(self):
        with connection.cursor() as cursor:
            cursor.execute(
                "SELECT ST_Area(ST_Transform(superficie, 32720)) "
                "FROM establishments_establecimiento WHERE id = %s",
                [self.establecimiento.pk],
            )
            esperado = cursor.fetchone()[0]
        respuesta = self.client.get(reverse("admin:establishments_establecimiento_changelist"))
        establecimiento = fila_del_listado(respuesta, self.establecimiento.pk)
        self.assertAlmostEqual(establecimiento.area_m2.sq_m, esperado, places=3)
        # ~21 × 21 m: el área debe rondar los 450 m².
        self.assertTrue(400 < esperado < 500, esperado)

    def test_busqueda_por_nombre(self):
        url = reverse("admin:establishments_establecimiento_changelist")
        self.assertContains(self.client.get(url, {"q": "Local de prueba"}), "MOD-001")


class ReglasDelEstablecimientoTests(DatosDePrueba):
    """Establecimiento.clean(): lo que el Admin rechaza al guardar."""

    def errores(self, establecimiento):
        with self.assertRaises(ValidationError) as ctx:
            establecimiento.full_clean()
        return ctx.exception.message_dict

    def test_establecimiento_valido(self):
        self.nuevo_establecimiento().full_clean()  # no debe lanzar errores

    def test_codigo_de_otra_zona(self):
        self.assertIn("codigo", self.errores(self.nuevo_establecimiento(codigo="CAM-002")))

    def test_codigo_con_formato_incorrecto(self):
        self.assertIn("codigo", self.errores(self.nuevo_establecimiento(codigo="MOD-2")))

    def test_sector_de_otra_zona(self):
        self.assertIn("sector", self.errores(self.nuevo_establecimiento(sector="VAL-O")))

    def test_ubicacion_fuera_de_la_zona(self):
        # Unos 1000 m al oeste: coordenadas válidas, pero fuera del predio.
        fuera = Point(-63.205, -17.775, srid=4326)
        self.assertIn("ubicacion", self.errores(self.nuevo_establecimiento(ubicacion=fuera)))


class RestriccionesDeLaBaseDeDatosTests(DatosDePrueba):
    """Restricciones CHECK y UNIQUE: se cumplen aunque no se pase por clean()."""

    def test_horario_con_cierre_anterior_a_la_apertura(self):
        with self.assertRaises(IntegrityError):
            Horario.objects.create(
                establecimiento=self.establecimiento, dia=Horario.Dia.LUNES,
                hora_apertura=datetime.time(14, 0), hora_cierre=datetime.time(11, 30),
            )

    def test_franja_horaria_repetida(self):
        franja = {
            "establecimiento": self.establecimiento, "dia": Horario.Dia.LUNES,
            "hora_apertura": datetime.time(7, 0), "hora_cierre": datetime.time(12, 0),
        }
        Horario.objects.create(**franja)
        with self.assertRaises(IntegrityError):
            Horario.objects.create(**franja)

    def test_precio_no_positivo(self):
        with self.assertRaises(IntegrityError):
            PrecioReferencial.objects.create(
                establecimiento=self.establecimiento, producto="[FICTICIO] Producto",
                precio_bs=Decimal("0"), fecha_consulta=datetime.date(2026, 1, 1),
            )

    def test_codigo_con_formato_incorrecto_en_la_base(self):
        with self.assertRaises(IntegrityError):
            self.nuevo_establecimiento(codigo="XYZ-001").save()
