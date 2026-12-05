"""
Serializadores del módulo M05 — análisis espacial (tarea 5.7).

- Parámetros: validan el punto (lat, lon en EPSG:4326) y el radio en metros.
- Respuestas: la lista liviana de establecimientos más su distancia al punto, y la
  tabla de superficies por zona.
"""

from rest_framework import serializers

from apps.establishments.serializers import EstablecimientoListaSerializer

RADIO_MAXIMO_M = 1000  # el deslizador del diseño va de 50 a 1000 m


class PuntoSerializer(serializers.Serializer):
    """Ubicación del usuario. Se piden lat y lon por nombre para no confundir el orden
    (GeoJSON usa lon,lat y Leaflet lat,lng)."""

    lat = serializers.FloatField(min_value=-90, max_value=90)
    lon = serializers.FloatField(min_value=-180, max_value=180)


class PuntoRadioSerializer(PuntoSerializer):
    radio = serializers.FloatField(min_value=1, max_value=RADIO_MAXIMO_M, required=False)


class EstablecimientoDistanciaSerializer(EstablecimientoListaSerializer):
    """Feature de la lista con la distancia en línea recta al punto, en metros (UTM 20S)."""

    distancia_m = serializers.SerializerMethodField()

    class Meta(EstablecimientoListaSerializer.Meta):
        fields = (*EstablecimientoListaSerializer.Meta.fields, "distancia_m")

    def get_distancia_m(self, establecimiento) -> float:
        return round(establecimiento.distancia.m, 1)


class EstablecimientoMasCercanoSerializer(EstablecimientoDistanciaSerializer):
    """El más cercano (ADR-67): además de la distancia en línea recta, la distancia
    caminando por los senderos (null si no se llega por la red)."""

    distancia_red_m = serializers.SerializerMethodField()

    class Meta(EstablecimientoDistanciaSerializer.Meta):
        fields = (*EstablecimientoDistanciaSerializer.Meta.fields, "distancia_red_m")

    def get_distancia_red_m(self, establecimiento) -> float | None:
        metros = getattr(establecimiento, "distancia_red", None)
        return None if metros is None else round(metros, 1)


class RutaParametrosSerializer(PuntoSerializer):
    codigo = serializers.CharField(max_length=7)


class SuperficiesZonaSerializer(serializers.Serializer):
    """Fila de la tabla de superficies (tarea 7.5)."""

    zona = serializers.CharField(source="codigo")
    nombre = serializers.CharField()
    area_predio_m2 = serializers.SerializerMethodField()
    establecimientos = serializers.IntegerField(source="total_establecimientos")
    con_superficie = serializers.IntegerField()
    superficie_establecimientos_m2 = serializers.SerializerMethodField()

    def get_area_predio_m2(self, zona) -> float:
        return round(zona.area_predio.sq_m, 1)

    def get_superficie_establecimientos_m2(self, zona) -> float:
        # Sin superficies digitalizadas la suma es NULL: se informa 0 m² y
        # con_superficie = 0 deja claro que no hay datos.
        return 0.0 if zona.superficie_total is None else round(zona.superficie_total.sq_m, 1)
