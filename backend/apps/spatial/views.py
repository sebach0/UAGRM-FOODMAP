"""
API del módulo M05 — análisis espacial (tarea 5.7). Solo lectura.

Todas las medidas se hacen en EPSG:32720 (UTM 20S, metros) sobre geometrías guardadas
en EPSG:4326 (ADR-02). SQL que genera el ORM, en esencia:

  distancia    ST_Distance(ST_Transform(ubicacion, 32720), ST_Transform(punto, 32720))
  radio        ST_DWithin(ST_Transform(ubicacion, 32720), ST_Transform(punto, 32720), radio)
  superficies  ST_Area(ST_Transform(geom, 32720)) y SUM(ST_Area(ST_Transform(superficie, 32720)))

ST_DWithin usa el índice GiST funcional sobre ST_Transform(ubicacion, 32720) (ADR-52).
Las distancias son en línea recta, no por los senderos (fuera de alcance).
"""

from django.contrib.gis.db.models.functions import Area, Distance, Transform
from django.contrib.gis.geos import Point
from django.db.models import Count, Sum
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import generics
from rest_framework.exceptions import NotFound
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.establishments.filters import EstablecimientoFilter
from apps.establishments.models import UTM_20S, Establecimiento
from apps.spatial.serializers import (
    EstablecimientoDistanciaSerializer,
    PuntoRadioSerializer,
    PuntoSerializer,
    SuperficiesZonaSerializer,
)
from apps.zones.models import ZonaUniversitaria


class DistanciasMixin:
    """Valida el punto y anota la distancia de cada establecimiento, ordenando de menor
    a mayor. Acepta además los filtros de la tarea 5.6 (?zona=, ?categoria=, ?q=)."""

    serializer_class = EstablecimientoDistanciaSerializer
    filter_backends = [DjangoFilterBackend]
    filterset_class = EstablecimientoFilter
    parametros_class = PuntoSerializer

    def parametros(self) -> dict:
        parametros = self.parametros_class(data=self.request.query_params)
        parametros.is_valid(raise_exception=True)  # 400 con el motivo
        return parametros.validated_data

    def get_queryset(self):
        datos = self.parametros()
        punto = Point(datos["lon"], datos["lat"], srid=4326)  # Point(x=lon, y=lat)
        # GeoDjango envuelve el punto en ST_Transform(punto, 32720) porque su SRID
        # (4326) no coincide con el de la expresión anotada (32720).
        queryset = (
            Establecimiento.objects.select_related("zona", "categoria")
            .annotate(ubicacion_utm=Transform("ubicacion", UTM_20S))
            .annotate(distancia=Distance("ubicacion_utm", punto))
        )
        if "radio" in datos:
            queryset = queryset.filter(ubicacion_utm__dwithin=(punto, datos["radio"]))
        return queryset.order_by("distancia", "codigo")


class CercanosView(DistanciasMixin, generics.ListAPIView):
    """Establecimientos ordenados por distancia al punto (?lat=&lon=), con distancia_m.

    Con ?radio=300 (1 a 1000 m) solo los que están a esa distancia o menos.
    """

    parametros_class = PuntoRadioSerializer


class MasCercanoView(DistanciasMixin, generics.GenericAPIView):
    """El establecimiento más cercano al punto (?lat=&lon=), como un Feature.

    Con filtros: la cafetería más cercana es ?lat=&lon=&categoria=cafeteria.
    """

    def get(self, request, *args, **kwargs):
        establecimiento = self.filter_queryset(self.get_queryset()).first()
        if establecimiento is None:
            raise NotFound("Ningún establecimiento cumple los filtros.")
        return Response(self.get_serializer(establecimiento).data)


class SuperficiesPorZonaView(APIView):
    """Tabla de superficies: área de cada predio y suma de las superficies de sus
    establecimientos, en m².

    Se suma por la zona asignada a cada establecimiento, sin recortar con el límite
    del predio: una superficie puede cruzar el límite de OSM (ADR-36).
    """

    def get(self, request, *args, **kwargs):
        zonas = ZonaUniversitaria.objects.annotate(
            area_predio=Area(Transform("geom", UTM_20S)),
            total_establecimientos=Count("establecimientos"),
            con_superficie=Count("establecimientos__superficie"),
            superficie_total=Sum(Area(Transform("establecimientos__superficie", UTM_20S))),
        )
        orden = list(ZonaUniversitaria.Codigo.values)  # MOD, CAM, VAL como en el frontend
        zonas = sorted(zonas, key=lambda zona: orden.index(zona.codigo))
        return Response(SuperficiesZonaSerializer(zonas, many=True).data)
