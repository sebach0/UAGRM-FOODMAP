"""
Serializadores del módulo M02 — establecimientos (tarea 5.5).

- Lista (mapa): FeatureCollection liviana de puntos.
- Detalle (ficha): Feature con todos los atributos, horarios, precios y fotografías.
- Superficies: FeatureCollection de polígonos con criterio, confianza y área.

`zona` y `categoria` salen como códigos (MOD, cafeteria), igual que en los GeoJSON de
gis/geojson/, que es lo que usa el frontend. Las áreas las calcula PostGIS (ADR-38).
"""

from rest_framework import serializers
from rest_framework_gis.fields import GeometryField
from rest_framework_gis.serializers import GeoFeatureModelSerializer

from apps.establishments.models import Categoria, Establecimiento, Fotografia, Horario, PrecioReferencial
from apps.zones.serializers import TextoONulo

DECIMALES = 7


def metros_cuadrados(area) -> float | None:
    """Area de GeoDjango (o None si no hay geometría) -> m² con un decimal."""
    return None if area is None else round(area.sq_m, 1)


class CategoriaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Categoria
        fields = ("codigo", "nombre", "criterio", "orden")


class HorarioSerializer(serializers.ModelSerializer):
    dia_nombre = serializers.CharField(source="get_dia_display", read_only=True)
    hora_apertura = serializers.TimeField(format="%H:%M")
    hora_cierre = serializers.TimeField(format="%H:%M")

    class Meta:
        model = Horario
        fields = ("dia", "dia_nombre", "hora_apertura", "hora_cierre")


class PrecioSerializer(serializers.ModelSerializer):
    class Meta:
        model = PrecioReferencial
        fields = ("producto", "precio_bs", "fecha_consulta")


class FotografiaSerializer(serializers.ModelSerializer):
    # URL absoluta de la imagen (MEDIA_URL; en desarrollo la sirve Django).
    url = serializers.ImageField(source="imagen", read_only=True)

    class Meta:
        model = Fotografia
        fields = ("url", "tipo", "descripcion", "fecha")


class EstablecimientoListaSerializer(GeoFeatureModelSerializer):
    # djangorestframework-gis saca de "properties" el campo que usa como "id" del Feature:
    # un campo dedicado (feature_id) deja el código como id y conserva "codigo" en las
    # propiedades, que es lo que usa el frontend.
    feature_id = serializers.CharField(source="codigo", read_only=True)
    nombre = TextoONulo()  # null si el local no tiene nombre visible
    categoria = serializers.CharField(source="categoria.codigo", read_only=True)
    zona = serializers.CharField(source="zona.codigo", read_only=True)
    ubicacion = GeometryField(precision=DECIMALES)

    class Meta:
        model = Establecimiento
        geo_field = "ubicacion"
        id_field = "feature_id"
        fields = ("feature_id", "codigo", "nombre", "categoria", "zona", "sector")


class EstablecimientoFichaSerializer(EstablecimientoListaSerializer):
    categoria_nombre = serializers.CharField(source="categoria.nombre", read_only=True)
    zona_nombre = serializers.CharField(source="zona.nombre", read_only=True)
    superficie_m2 = serializers.SerializerMethodField()
    horarios = HorarioSerializer(many=True, read_only=True)
    precios = PrecioSerializer(many=True, read_only=True)
    fotografias = FotografiaSerializer(many=True, read_only=True)

    class Meta(EstablecimientoListaSerializer.Meta):
        fields = (
            "feature_id", "codigo", "nombre", "categoria", "categoria_nombre", "zona", "zona_nombre", "sector",
            "referencia_ubicacion", "superficie_m2", "superficie_criterio", "superficie_confianza",
            "cobertura", "capacidad_personas", "tipo_oferta", "atiende_vacaciones",
            "fecha_levantamiento", "precision_gps_m", "app_gps", "largo_m", "ancho_m", "metodo_medicion",
            "estado_validacion", "observaciones", "horarios", "precios", "fotografias",
        )

    def get_superficie_m2(self, establecimiento) -> float | None:
        return metros_cuadrados(establecimiento.superficie_utm)


class SuperficieSerializer(GeoFeatureModelSerializer):
    feature_id = serializers.CharField(source="codigo", read_only=True)  # ver EstablecimientoListaSerializer
    criterio = serializers.CharField(source="superficie_criterio", read_only=True)
    confianza = serializers.CharField(source="superficie_confianza", read_only=True)
    area_m2 = serializers.SerializerMethodField()
    superficie = GeometryField(precision=DECIMALES)

    class Meta:
        model = Establecimiento
        geo_field = "superficie"
        id_field = "feature_id"
        fields = ("feature_id", "codigo", "criterio", "confianza", "area_m2")

    def get_area_m2(self, establecimiento) -> float | None:
        return metros_cuadrados(establecimiento.superficie_utm)
