"""
Pruebas del comando importar_gis (tarea 5.4).

Usan los datos FICTICIOS de datos_prueba/gis_ficticio/ (una zona, un sendero, un
establecimiento con su superficie, dos horarios, un precio, un ambiente y una foto).
"""

import json
import shutil
import tempfile
from io import StringIO
from pathlib import Path

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase, override_settings
from PIL import Image

from apps.establishments.models import (
    Ambiente,
    Categoria,
    Establecimiento,
    Fotografia,
    Horario,
    PrecioReferencial,
)
from apps.zones.models import Sendero, ZonaUniversitaria

FICTICIO = Path(__file__).resolve().parent / "datos_prueba" / "gis_ficticio"


def importar(origen: Path = FICTICIO, **opciones) -> str:
    salida = StringIO()
    call_command("importar_gis", origen=origen, stdout=salida, **opciones)
    return salida.getvalue()


class ImportacionTests(TestCase):
    def setUp(self):
        self.tmp = Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, self.tmp, ignore_errors=True)

    def copia(self) -> Path:
        """Copia editable de los datos ficticios."""
        destino = self.tmp / "gis"
        shutil.copytree(FICTICIO, destino)
        return destino

    def test_importa_todas_las_entidades(self):
        salida = importar()

        self.assertEqual(Categoria.objects.count(), 5)  # fixture de la ficha (sección 1.7)
        self.assertEqual(ZonaUniversitaria.objects.count(), 1)
        self.assertEqual(Sendero.objects.count(), 1)
        self.assertEqual(Establecimiento.objects.count(), 1)
        self.assertEqual(Horario.objects.count(), 2)
        self.assertEqual(PrecioReferencial.objects.count(), 1)
        self.assertEqual(Ambiente.objects.count(), 1)
        self.assertEqual(Fotografia.objects.count(), 0)
        self.assertIn("fotografías omitidas", salida)  # no hay carpeta raw/fotos/

    def test_traduce_los_campos(self):
        importar()
        est = Establecimiento.objects.get(codigo="VAL-001")
        self.assertEqual(est.zona.codigo, "VAL")
        self.assertEqual(est.categoria.codigo, "comedor")
        self.assertIsNone(est.precision_gps_m)        # s/d en un número -> NULL
        self.assertEqual(est.cobertura, "")           # s/d en un texto -> vacío
        self.assertIs(est.atiende_vacaciones, False)
        self.assertEqual(est.ubicacion.srid, 4326)
        self.assertEqual(est.superficie.geom_type, "MultiPolygon")  # unida por código
        self.assertEqual(est.superficie_confianza, "alta")
        self.assertEqual(est.superficie_observaciones, "")
        self.assertEqual(sorted(est.horarios.values_list("dia", flat=True)), [1, 3])  # lunes, miércoles
        self.assertIsNone(Ambiente.objects.get().largo_m)
        sendero = Sendero.objects.get()
        self.assertEqual(sendero.superficie, "")  # null en el GeoJSON
        self.assertEqual(ZonaUniversitaria.objects.get().estado, "validado")

    def test_se_puede_repetir_sin_duplicar(self):
        importar()
        ids = (ZonaUniversitaria.objects.get().pk, Establecimiento.objects.get().pk, Sendero.objects.get().pk)

        salida = importar()

        self.assertEqual(Establecimiento.objects.count(), 1)
        self.assertEqual(Horario.objects.count(), 2)
        self.assertEqual(
            (ZonaUniversitaria.objects.get().pk, Establecimiento.objects.get().pk, Sendero.objects.get().pk), ids,
        )
        self.assertIn("0 creados", salida)

    def test_simular_no_cambia_la_base(self):
        salida = importar(simular=True)

        self.assertIn("Simulación", salida)
        self.assertEqual(Establecimiento.objects.count(), 0)
        self.assertEqual(ZonaUniversitaria.objects.count(), 0)

    def test_un_error_revierte_todo(self):
        origen = self.copia()
        ruta = origen / "geojson" / "establecimientos.geojson"
        datos = json.loads(ruta.read_text(encoding="utf-8"))
        datos["features"][0]["geometry"]["coordinates"] = [-63.10, -17.60]  # fuera de la zona
        ruta.write_text(json.dumps(datos), encoding="utf-8")

        with self.assertRaisesMessage(CommandError, "fuera de la zona"):
            importar(origen)

        # Nada a medias: tampoco quedaron las categorías ni la zona importadas antes del error.
        self.assertEqual(Categoria.objects.count(), 0)
        self.assertEqual(ZonaUniversitaria.objects.count(), 0)

    def test_importa_fotografias_si_existe_la_carpeta(self):
        origen = self.copia()
        (origen / "raw" / "fotos").mkdir()
        Image.new("RGB", (4, 4), "white").save(origen / "raw" / "fotos" / "VAL-001_01.png")
        media = self.tmp / "media"

        with override_settings(MEDIA_ROOT=media):
            importar(origen)

        foto = Fotografia.objects.get()
        self.assertEqual(foto.tipo, "fachada")
        self.assertEqual(foto.descripcion, "cartel en el acceso")
        self.assertTrue((media / foto.imagen.name).exists())
