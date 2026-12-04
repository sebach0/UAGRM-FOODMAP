"""
API del módulo M02 — establecimientos, superficies y categorías (tarea 5.5). Solo lectura.

superficie_utm = ST_Area(ST_Transform(superficie, 32720)) en m², calculada por PostGIS
en cada consulta (ADR-38); es NULL si el establecimiento no tiene superficie.
"""

from django.contrib.gis.db.models.functions import Area, Transform
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import viewsets

from apps.establishments.filters import EstablecimientoFilter, SuperficieFilter
from apps.establishments.models import Categoria, Establecimiento
from apps.establishments.serializers import (
    CategoriaSerializer,
    EstablecimientoFichaSerializer,
    EstablecimientoListaSerializer,
    SuperficieSerializer,
)

UTM_20S = 32720


class EstablecimientoViewSet(viewsets.ReadOnlyModelViewSet):
    """Lista: puntos para el mapa. Detalle /api/establecimientos/{codigo}/: ficha completa.

    Filtros de la lista (tarea 5.6): ?zona=MOD, ?categoria=cafeteria,comedor, ?q=texto.
    """

    lookup_field = "codigo"
    filter_backends = [DjangoFilterBackend]
    filterset_class = EstablecimientoFilter
    queryset = Establecimiento.objects.select_related("zona", "categoria").annotate(
        superficie_utm=Area(Transform("superficie", UTM_20S)),
    )

    def get_queryset(self):
        # Horarios, precios y fotografías solo los usa la ficha: en la lista serían
        # 3 consultas de más (tarea 5.8). La ficha hace 1 + 3 consultas, sin N+1.
        queryset = super().get_queryset()
        if self.action == "retrieve":
            queryset = queryset.prefetch_related("horarios", "precios", "fotografias")
        return queryset

    def get_serializer_class(self):
        return EstablecimientoFichaSerializer if self.action == "retrieve" else EstablecimientoListaSerializer


class SuperficieViewSet(viewsets.ReadOnlyModelViewSet):
    """Superficie física de los establecimientos que la tienen (ADR-36). Filtro: ?zona=."""

    serializer_class = SuperficieSerializer
    lookup_field = "codigo"
    filter_backends = [DjangoFilterBackend]
    filterset_class = SuperficieFilter  # ?zona=MOD
    queryset = Establecimiento.objects.filter(superficie__isnull=False).annotate(
        superficie_utm=Area(Transform("superficie", UTM_20S)),
    )


class CategoriaViewSet(viewsets.ReadOnlyModelViewSet):
    """Categorías con su criterio de clasificación (ficha, sección 1.7)."""

    serializer_class = CategoriaSerializer
    lookup_field = "codigo"
    queryset = Categoria.objects.all()
