"""
Filtros de la API de senderos (tarea 5.6).

  ?zona=VAL                    una zona, por código
  ?tipo=peatonal               peatonal o "vehicular interno"

Un valor fuera de la lista responde 400 con el motivo.
"""

import django_filters as df

from apps.zones.models import Sendero, ZonaUniversitaria


class SenderoFilter(df.FilterSet):
    zona = df.ChoiceFilter(field_name="zona__codigo", choices=ZonaUniversitaria.Codigo.choices)
    tipo = df.ChoiceFilter(choices=Sendero.Tipo.choices)

    class Meta:
        model = Sendero
        fields = ("zona", "tipo")
