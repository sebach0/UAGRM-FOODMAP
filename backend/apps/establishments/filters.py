"""
Filtros de la API de establecimientos y superficies (tarea 5.6).

  ?zona=MOD                     una zona, por código
  ?categoria=cafeteria,comedor  una o varias categorías (se combinan con O)
  ?q=gabrieleno                 texto en el nombre o en la referencia de ubicación,
                                sin distinguir mayúsculas ni tildes (extensión unaccent)

Los filtros distintos se combinan con Y. Un código inexistente responde 400 con el
motivo (la validación la hace el formulario de django-filter); una combinación válida
sin resultados responde una FeatureCollection vacía.
"""

import django_filters as df
from django.db.models import Q

from apps.establishments.models import Categoria, Establecimiento
from apps.zones.models import ZonaUniversitaria


class EstablecimientoFilter(df.FilterSet):
    zona = df.ChoiceFilter(field_name="zona__codigo", choices=ZonaUniversitaria.Codigo.choices)
    # CSVWidget lee "a,b" como lista; cada código debe existir (si no, 400). Con
    # to_field_name, django-filter filtra por field_name = valor del código, así que
    # field_name tiene que ser el código (categoria__codigo) y no la clave foránea.
    categoria = df.ModelMultipleChoiceFilter(
        field_name="categoria__codigo", to_field_name="codigo",
        queryset=Categoria.objects.all(), widget=df.widgets.CSVWidget,
    )
    q = df.CharFilter(method="buscar", label="Texto en nombre o referencia")

    class Meta:
        model = Establecimiento
        fields = ("zona", "categoria", "q")

    def buscar(self, queryset, name, value):
        texto = value.strip()
        return queryset.filter(
            Q(nombre__unaccent__icontains=texto) | Q(referencia_ubicacion__unaccent__icontains=texto),
        )


class SuperficieFilter(df.FilterSet):
    zona = df.ChoiceFilter(field_name="zona__codigo", choices=ZonaUniversitaria.Codigo.choices)

    class Meta:
        model = Establecimiento
        fields = ("zona",)
