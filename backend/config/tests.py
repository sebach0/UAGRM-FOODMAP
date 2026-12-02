"""
Pruebas del endpoint de estado (tarea 2.9).

Se ejecutan con: python manage.py test
Django crea una base de datos de prueba temporal con PostGIS y la elimina al terminar.
"""

from unittest import mock

from django.db import DatabaseError
from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

FRONTEND_ORIGIN = "http://localhost:5173"


@override_settings(CORS_ALLOWED_ORIGINS=[FRONTEND_ORIGIN])
class HealthEndpointTests(APITestCase):
    url = reverse("health")

    def test_responde_ok_con_version_de_postgis(self):
        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["status"], "ok")
        self.assertEqual(response.json()["database"], "ok")
        self.assertRegex(response.json()["postgis"], r"^\d+\.\d+")

    def test_cors_permite_el_origen_del_frontend(self):
        response = self.client.get(self.url, HTTP_ORIGIN=FRONTEND_ORIGIN)

        self.assertEqual(response.headers.get("Access-Control-Allow-Origin"), FRONTEND_ORIGIN)

    def test_cors_rechaza_un_origen_no_autorizado(self):
        response = self.client.get(self.url, HTTP_ORIGIN="http://otro-sitio.example")

        self.assertNotIn("Access-Control-Allow-Origin", response.headers)

    def test_responde_503_si_la_base_no_responde(self):
        with mock.patch("config.views.connection.cursor", side_effect=DatabaseError("simulado")):
            with self.assertLogs("config.views", level="ERROR"):
                response = self.client.get(self.url)

        self.assertEqual(response.status_code, 503)
        self.assertEqual(response.json(), {"status": "error", "database": "unavailable"})
        self.assertNotIn("simulado", response.content.decode())

    def test_solo_acepta_get(self):
        response = self.client.post(self.url)

        self.assertEqual(response.status_code, 405)
