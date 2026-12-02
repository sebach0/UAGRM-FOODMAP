"""
Vistas de infraestructura del backend (no pertenecen a un módulo funcional).
"""

import logging

from django.db import DatabaseError, connection
from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response

logger = logging.getLogger(__name__)


@api_view(["GET"])
@permission_classes([AllowAny])
def health(request: Request) -> Response:
    """
    Estado del backend y de la base de datos espacial.

    Consulta PostGIS en cada petición (no usa valores en caché), de modo que
    una respuesta 200 confirma la cadena completa: cliente -> Django -> PostGIS.
    Si la base no responde, devuelve 503 sin exponer el detalle del error.
    """
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT postgis_lib_version()")
            (postgis_version,) = cursor.fetchone()
    except DatabaseError:
        # El detalle queda en los logs del servidor, no en la respuesta pública.
        logger.exception("Health check: la base de datos no respondió")
        return Response(
            {"status": "error", "database": "unavailable"},
            status=status.HTTP_503_SERVICE_UNAVAILABLE,
        )

    return Response({"status": "ok", "database": "ok", "postgis": postgis_version})
