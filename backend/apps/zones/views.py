"""
API del módulo M03 — zonas universitarias y senderos (tarea 5.5). Solo lectura.

Las medidas se calculan en PostGIS en cada consulta (ADR-38):
  area_utm     = ST_Area(ST_Transform(geom, 32720))    -> m²
  longitud_utm = ST_Length(ST_Transform(geom, 32720))  -> m
"""

from django.contrib.gis.db.models.functions import Area, Length, Transform
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import viewsets

from apps.zones.filters import SenderoFilter
from apps.zones.models import Sendero, ZonaUniversitaria
from apps.zones.serializers import SenderoSerializer, ZonaSerializer

UTM_20S = 32720


class ZonaViewSet(viewsets.ReadOnlyModelViewSet):
    """Predios universitarios (MOD, CAM, VAL). Detalle: /api/zonas/{codigo}/."""

    serializer_class = ZonaSerializer
    lookup_field = "codigo"
    queryset = ZonaUniversitaria.objects.annotate(area_utm=Area(Transform("geom", UTM_20S)))


class SenderoViewSet(viewsets.ReadOnlyModelViewSet):
    """Vías internas de los predios (OpenStreetMap, ODbL). Filtros: ?zona=, ?tipo=."""

    serializer_class = SenderoSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_class = SenderoFilter
    queryset = Sendero.objects.select_related("zona").annotate(
        longitud_utm=Length(Transform("geom", UTM_20S)),
    )
