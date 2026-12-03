"""
Rutas principales de UAGRM FoodMap.

- admin/       Django Admin (gestión de datos).
- api/health/  Verificación de estado del backend y de PostGIS.
- media/       Fotografías subidas, solo en desarrollo (DEBUG=True).

Referencia: https://docs.djangoproject.com/en/5.2/topics/http/urls/
"""
from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import path

from config.views import health

admin.site.site_header = "UAGRM FoodMap — Administración"
admin.site.site_title = "UAGRM FoodMap"
admin.site.index_title = "Gestión de datos"

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health, name="health"),
]

# static() solo agrega la ruta si DEBUG=True; con DEBUG=False devuelve una
# lista vacía. Cómo servir las fotos en producción se define en la tarea 8.6.
urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
