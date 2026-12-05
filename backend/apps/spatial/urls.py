"""Rutas del análisis espacial (tarea 5.7), bajo /api/analisis/."""

from django.urls import path

from apps.spatial.views import CercanosView, MasCercanoView, RutaView, SuperficiesPorZonaView

app_name = "analisis"

urlpatterns = [
    path("cercanos/", CercanosView.as_view(), name="cercanos"),
    path("mas-cercano/", MasCercanoView.as_view(), name="mas-cercano"),
    path("superficies/", SuperficiesPorZonaView.as_view(), name="superficies"),
    path("ruta/", RutaView.as_view(), name="ruta"),
]
