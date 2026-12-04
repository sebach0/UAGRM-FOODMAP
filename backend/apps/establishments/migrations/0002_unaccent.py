# Tarea 5.6: instala la extensión unaccent de PostgreSQL (incluida en la imagen
# postgis/postgis), que permite buscar sin distinguir tildes ni la ñ:
# "gabrieleno" encuentra "Comedor Gabrieleño". La usa el filtro ?q= de la API.

from django.contrib.postgres.operations import UnaccentExtension
from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('establishments', '0001_initial'),
    ]

    operations = [
        UnaccentExtension(),
    ]
