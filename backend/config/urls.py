"""
Rutas principales de UAGRM FoodMap.

- admin/       Django Admin (gestión de datos).
- api/health/  Verificación de estado del backend y de PostGIS.

Referencia: https://docs.djangoproject.com/en/5.2/topics/http/urls/
"""
from django.contrib import admin
from django.urls import path

from config.views import health

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health, name="health"),
]
