"""
Django Admin del módulo M03 — Zonas universitarias y senderos (tarea 5.3).

Las geometrías se editan sobre un mapa de OpenStreetMap (widget OSMWidget de
GeoDjango, que trabaja en EPSG:3857 y guarda en EPSG:4326). Las medidas que
se muestran (área, longitud) no se guardan: se calculan en cada consulta con
PostGIS, transformando antes a EPSG:32720 (ADR-43).
"""

from django.contrib import admin
from django.contrib.gis.admin import GISModelAdmin
from django.contrib.gis.db.models.functions import Area, Length, Transform
from django.utils.formats import number_format

from .models import Sendero, ZonaUniversitaria

# El mapa del Admin arranca por defecto en Europa (lon 5, lat 47). Se centra
# en la Ciudadela de la UAGRM, en Santa Cruz de la Sierra.
MAPA_UAGRM = {"attrs": {"default_lat": -17.775, "default_lon": -63.195, "default_zoom": 15}}

# Sistema proyectado (UTM 20S, metros) en el que se mide.
SRID_METRICO = 32720


def formato_numero(valor, decimales=0):
    """Número con separador de miles según el idioma del sitio (es: 119.898)."""
    if valor is None:
        return "—"
    return number_format(valor, decimales, use_l10n=True, force_grouping=True)


@admin.register(ZonaUniversitaria)
class ZonaUniversitariaAdmin(GISModelAdmin):
    gis_widget_kwargs = MAPA_UAGRM
    list_display = ("codigo", "nombre", "estado", "area", "num_establecimientos", "num_senderos")
    readonly_fields = ("area",)
    fieldsets = (
        (None, {"fields": ("codigo", "nombre", "estado")}),
        ("Límite del predio", {
            "fields": ("geom", "area"),
            "description": (
                "La geometría proviene de OpenStreetMap (ADR-30). Si la modificas, "
                "anota el motivo y la fuente en «validación»."
            ),
        }),
        ("Origen del dato", {
            "classes": ("collapse",),
            "fields": ("fuente", "fuentes_osm", "fecha_descarga", "licencia", "atribucion", "validacion"),
        }),
    )

    def get_queryset(self, request):
        # ST_Area(ST_Transform(geom, 32720)): área en m² calculada por PostGIS.
        return super().get_queryset(request).annotate(
            area_m2=Area(Transform("geom", SRID_METRICO)),
        )

    @admin.display(description="área (m²)", ordering="area_m2")
    def area(self, obj):
        area = getattr(obj, "area_m2", None)
        return formato_numero(area.sq_m if area is not None else None)

    # Solo hay 3 zonas: contar con una consulta por fila es más simple y
    # seguro que combinar dos COUNT con la anotación del área.
    @admin.display(description="establecimientos")
    def num_establecimientos(self, obj):
        return obj.establecimientos.count()

    @admin.display(description="senderos")
    def num_senderos(self, obj):
        return obj.senderos.count()


@admin.register(Sendero)
class SenderoAdmin(GISModelAdmin):
    gis_widget_kwargs = MAPA_UAGRM
    list_display = ("__str__", "zona", "tipo", "highway", "osm_id", "longitud")
    list_filter = ("zona", "tipo", "highway")
    # "=osm_id": búsqueda exacta del ID; los términos que no son números se ignoran.
    search_fields = ("nombre", "=osm_id")
    list_select_related = ("zona",)
    list_per_page = 50
    readonly_fields = ("longitud",)
    fieldsets = (
        (None, {"fields": ("zona", "tipo", "nombre", "highway", "superficie")}),
        ("Trazado", {"fields": ("geom", "longitud")}),
        ("Origen del dato (OpenStreetMap)", {
            "classes": ("collapse",),
            "fields": (
                "osm_id", "osm_parte", "osm_version", "osm_fecha_edicion",
                "fuente", "fecha_descarga", "licencia", "atribucion",
            ),
        }),
    )

    def get_queryset(self, request):
        # ST_Length(ST_Transform(geom, 32720)): longitud en metros.
        return super().get_queryset(request).annotate(
            longitud_m=Length(Transform("geom", SRID_METRICO)),
        )

    @admin.display(description="longitud (m)", ordering="longitud_m")
    def longitud(self, obj):
        longitud = getattr(obj, "longitud_m", None)
        return formato_numero(longitud.m if longitud is not None else None, 1)
