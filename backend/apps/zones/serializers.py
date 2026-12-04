"""
Serializadores GeoJSON del módulo M03 (tarea 5.5).

Las geometrías salen en EPSG:4326 con 7 decimales (RFC 7946, ~1 cm). Las medidas
(area_m2, longitud_m) no son campos del modelo: las calcula PostGIS en la consulta,
transformando a EPSG:32720 (ver apps/zones/views.py y ADR-38).
"""

from rest_framework import serializers
from rest_framework_gis.fields import GeometryField
from rest_framework_gis.serializers import GeoFeatureModelSerializer

from apps.zones.models import Sendero, ZonaUniversitaria

DECIMALES = 7


class TextoONulo(serializers.CharField):
    """Texto opcional que sale como null cuando está vacío (tarea 5.8, ADR-53).

    En la base, un texto desconocido se guarda vacío (ADR-42); en el GeoJSON se entrega
    null, igual que en gis/geojson/. El frontend muestra "Sin nombre visible" con
    `nombre ?? …`, que no actúa sobre una cadena vacía.
    """

    def __init__(self, **kwargs):
        super().__init__(read_only=True, **kwargs)

    def to_representation(self, value):
        return super().to_representation(value) or None


class ZonaSerializer(GeoFeatureModelSerializer):
    # djangorestframework-gis saca de "properties" el campo que usa como "id" del Feature.
    # Un campo dedicado (feature_id) deja el código como id y conserva "zona" en las
    # propiedades, con el mismo nombre que en gis/geojson/zonas.geojson (lo usa el frontend).
    feature_id = serializers.CharField(source="codigo", read_only=True)
    zona = serializers.CharField(source="codigo", read_only=True)
    area_m2 = serializers.SerializerMethodField()
    geom = GeometryField(precision=DECIMALES)

    class Meta:
        model = ZonaUniversitaria
        geo_field = "geom"
        id_field = "feature_id"
        fields = ("feature_id", "zona", "nombre", "area_m2", "estado", "fuente", "licencia", "atribucion")

    def get_area_m2(self, zona) -> float:
        return round(zona.area_utm.sq_m, 1)


class SenderoSerializer(GeoFeatureModelSerializer):
    nombre = TextoONulo()  # la mayoría de los tramos de OSM no tienen nombre
    zona = serializers.CharField(source="zona.codigo", read_only=True)
    longitud_m = serializers.SerializerMethodField()
    geom = GeometryField(precision=DECIMALES)

    class Meta:
        model = Sendero
        geo_field = "geom"
        # "id" (clave primaria) pasa a ser el id del Feature; no queda en las propiedades.
        fields = (
            "id", "zona", "tipo", "highway", "superficie", "nombre", "longitud_m",
            "osm_id", "osm_parte", "licencia", "atribucion",
        )

    def get_longitud_m(self, sendero) -> float:
        return round(sendero.longitud_utm.m, 1)
