"""
Django Admin del módulo M02 — Establecimientos (tarea 5.3).

Horarios, precios, fotografías y ambientes no tienen pantalla propia: se editan
como tablas dentro de la ficha de su establecimiento, porque no tienen sentido
sin él. Las reglas de Establecimiento.clean() (código, sector y ubicación
dentro de la zona) se aplican automáticamente al guardar el formulario.
"""

from django.contrib import admin
from django.contrib.gis.admin import GISModelAdmin
from django.contrib.gis.db.models.functions import Area, Transform
from django.utils.html import format_html

from apps.zones.admin import MAPA_UAGRM, SRID_METRICO, formato_numero

from .models import (
    Ambiente,
    Categoria,
    Establecimiento,
    Fotografia,
    Horario,
    PrecioReferencial,
)


@admin.register(Categoria)
class CategoriaAdmin(admin.ModelAdmin):
    list_display = ("nombre", "codigo", "orden", "num_establecimientos")
    list_editable = ("orden",)
    search_fields = ("nombre", "codigo")

    # Son pocas categorías: una consulta por fila no afecta el rendimiento.
    @admin.display(description="establecimientos")
    def num_establecimientos(self, obj):
        return obj.establecimientos.count()


class HorarioInline(admin.TabularInline):
    model = Horario
    extra = 0


class PrecioReferencialInline(admin.TabularInline):
    model = PrecioReferencial
    extra = 0


class FotografiaInline(admin.TabularInline):
    model = Fotografia
    extra = 0
    fields = ("miniatura", "imagen", "tipo", "descripcion", "fecha")
    readonly_fields = ("miniatura",)

    @admin.display(description="vista previa")
    def miniatura(self, obj):
        if not obj.imagen:
            return "—"
        # format_html escapa la URL: no se puede inyectar HTML por el nombre del archivo.
        return format_html('<img src="{}" alt="" style="max-height: 80px;">', obj.imagen.url)


class AmbienteInline(admin.TabularInline):
    model = Ambiente
    extra = 0


@admin.register(Establecimiento)
class EstablecimientoAdmin(GISModelAdmin):
    gis_widget_kwargs = MAPA_UAGRM
    list_display = ("codigo", "nombre", "categoria", "zona", "sector", "estado_validacion", "area")
    list_display_links = ("codigo", "nombre")
    list_filter = ("zona", "categoria", "sector", "estado_validacion")
    search_fields = ("codigo", "nombre", "referencia_ubicacion")
    list_select_related = ("zona", "categoria")
    readonly_fields = ("area",)
    inlines = (HorarioInline, PrecioReferencialInline, FotografiaInline, AmbienteInline)
    fieldsets = (
        ("Identificación", {
            "fields": ("codigo", "nombre", "categoria", "zona", "sector", "referencia_ubicacion"),
        }),
        ("Ubicación (entrada principal)", {
            "fields": ("ubicacion",),
            "description": "El punto debe quedar dentro de la zona elegida.",
        }),
        ("Superficie física", {
            "fields": (
                "superficie", "area", "superficie_criterio", "superficie_confianza",
                "superficie_fuente_imagen", "superficie_observaciones",
            ),
        }),
        ("Datos del levantamiento", {
            "classes": ("collapse",),
            "fields": (
                "fecha_levantamiento", "app_gps", "precision_gps_m",
                ("largo_m", "ancho_m", "metodo_medicion"),
                "cobertura", "capacidad_personas", "tipo_oferta", "atiende_vacaciones",
            ),
        }),
        ("Validación", {"fields": ("estado_validacion", "observaciones")}),
    )

    def get_queryset(self, request):
        # ST_Area(ST_Transform(superficie, 32720)): NULL si no hay superficie.
        return super().get_queryset(request).annotate(
            area_m2=Area(Transform("superficie", SRID_METRICO)),
        )

    @admin.display(description="superficie (m²)", ordering="area_m2")
    def area(self, obj):
        area = getattr(obj, "area_m2", None)
        return formato_numero(area.sq_m if area is not None else None, 1)
