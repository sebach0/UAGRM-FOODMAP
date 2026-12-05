"""
Modelos del módulo M03 — Zonas universitarias y senderos.

Las geometrías se almacenan en EPSG:4326 (WGS 84), igual que en los GeoJSON
de gis/geojson/ (ADR-02). Las medidas (área, longitud) no se guardan: se
calculan en PostGIS transformando a EPSG:32720 cuando se necesitan (ADR-38),
para que nunca queden desactualizadas si se edita una geometría.
"""

from django.contrib.gis.db import models


class ZonaUniversitaria(models.Model):
    """Predio universitario del alcance: Módulos, Campus Universitario o Vallecitos."""

    class Codigo(models.TextChoices):
        MOD = "MOD", "Módulos universitarios"
        CAM = "CAM", "Campus Universitario"
        VAL = "VAL", "Vallecitos"

    class Estado(models.TextChoices):
        PRELIMINAR = "preliminar", "Preliminar"
        VALIDADO = "validado", "Validado"

    codigo = models.CharField("código", max_length=3, choices=Codigo.choices, unique=True)
    nombre = models.CharField(max_length=100)
    # MultiPolygon: MOD tiene dos partes (Ciudadela + Facultad del Hábitat, ADR-32).
    geom = models.MultiPolygonField("límite", srid=4326)

    # Origen y licencia de la geometría (OpenStreetMap, ADR-30).
    fuentes_osm = models.JSONField(
        "fuentes OSM", default=list, blank=True,
        help_text="Elementos de OSM usados: nombre, tipo, ID y versión.",
    )
    fuente = models.CharField(max_length=100)
    fecha_descarga = models.DateTimeField("fecha de descarga", null=True, blank=True)
    licencia = models.CharField(max_length=50)
    atribucion = models.CharField("atribución", max_length=200)
    estado = models.CharField(max_length=10, choices=Estado.choices, default=Estado.PRELIMINAR)
    validacion = models.TextField("validación", blank=True, help_text="Cómo se validó la geometría.")

    class Meta:
        verbose_name = "zona universitaria"
        verbose_name_plural = "zonas universitarias"
        ordering = ["codigo"]

    def __str__(self) -> str:
        return f"{self.codigo} — {self.nombre}"


class Sendero(models.Model):
    """Tramo de vía interna de un predio (peatonal o vehicular), tomado de OSM (ADR-37)."""

    class Tipo(models.TextChoices):
        PEATONAL = "peatonal", "Peatonal"
        VEHICULAR_INTERNO = "vehicular interno", "Vehicular interno"

    zona = models.ForeignKey(
        ZonaUniversitaria, on_delete=models.PROTECT, related_name="senderos",
    )
    geom = models.LineStringField("trazado", srid=4326)
    tipo = models.CharField(max_length=20, choices=Tipo.choices)
    highway = models.CharField(
        max_length=30, help_text="Etiqueta highway de OSM (footway, service, steps…).",
    )
    superficie = models.CharField(
        max_length=30, blank=True, help_text="Etiqueta surface de OSM; vacía si OSM no la tiene.",
    )
    nombre = models.CharField(max_length=150, blank=True)

    # Trazabilidad con OpenStreetMap: una vía de OSM recortada por la zona
    # puede quedar en varias partes, de ahí el par (osm_id, osm_parte).
    osm_id = models.BigIntegerField("ID de OSM")
    osm_parte = models.PositiveSmallIntegerField("parte", default=1)
    osm_version = models.PositiveIntegerField("versión en OSM")
    osm_fecha_edicion = models.DateTimeField("última edición en OSM")
    fuente = models.CharField(max_length=100)
    fecha_descarga = models.DateTimeField("fecha de descarga")
    licencia = models.CharField(max_length=50)
    atribucion = models.CharField("atribución", max_length=200)

    class Meta:
        verbose_name = "sendero"
        verbose_name_plural = "senderos"
        ordering = ["zona", "osm_id", "osm_parte"]
        constraints = [
            models.UniqueConstraint(fields=["osm_id", "osm_parte"], name="sendero_osm_unico"),
        ]

    def __str__(self) -> str:
        nombre = self.nombre or self.get_tipo_display()
        return f"{nombre} (OSM {self.osm_id}/{self.osm_parte})"
