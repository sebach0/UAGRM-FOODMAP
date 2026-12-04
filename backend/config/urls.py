"""
Rutas principales de UAGRM FoodMap.

- admin/       Django Admin (gestión de datos).
- api/health/  Verificación de estado del backend y de PostGIS.
- api/         API REST de solo lectura (tarea 5.5): zonas, senderos, establecimientos,
               superficies y categorías, en GeoJSON. La raíz lista los endpoints.
- api/analisis/ Operaciones espaciales (tarea 5.7): cercanos, mas-cercano y
               superficies por zona, medidas en EPSG:32720.
- media/       Fotografías de los establecimientos (MEDIA_ROOT).

Referencia: https://docs.djangoproject.com/en/5.2/topics/http/urls/
"""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.static import serve
from rest_framework.routers import DefaultRouter

from apps.establishments.views import CategoriaViewSet, EstablecimientoViewSet, SuperficieViewSet
from apps.zones.views import SenderoViewSet, ZonaViewSet
from config.views import health

router = DefaultRouter()
router.register("zonas", ZonaViewSet, basename="zona")
router.register("senderos", SenderoViewSet, basename="sendero")
router.register("establecimientos", EstablecimientoViewSet, basename="establecimiento")
router.register("superficies", SuperficieViewSet, basename="superficie")
router.register("categorias", CategoriaViewSet, basename="categoria")

admin.site.site_header = "UAGRM FoodMap — Administración"
admin.site.site_title = "UAGRM FoodMap"
admin.site.index_title = "Gestión de datos"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health, name="health"),
    path("api/analisis/", include("apps.spatial.urls")),
    path("api/", include(router.urls)),
]

# Fotografías (MEDIA_ROOT). static() solo agrega la ruta con DEBUG=True; en
# producción (tarea 8.6, ADR-65) las sirve Django con la misma vista: en Railway
# están en un volumen del backend, que nginx (otro servicio) no puede leer. Son
# pocas fotos y livianas; serve() impide salir de MEDIA_ROOT y no lista carpetas.
if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
else:
    urlpatterns += [
        re_path(r"^media/(?P<path>.+)$", serve, {"document_root": settings.MEDIA_ROOT}),
    ]
