#!/bin/sh
# UAGRM FoodMap — Arranque del backend en PRODUCCIÓN (tarea 8.6, ADR-65).
#
# Railway monta los volúmenes como root, así que el usuario de la aplicación no
# podría guardar fotos en /app/media. El contenedor arranca como root solo para
# darle ese volumen a appuser y enseguida ejecuta el comando (gunicorn, migrate,
# importar_gis…) como appuser, sin privilegios. Es el mismo patrón que la imagen
# oficial de PostgreSQL.
set -e

if [ "$(id -u)" = "0" ]; then
    mkdir -p /app/media
    chown -R appuser:appuser /app/media
    # setpriv cambia el usuario pero no el entorno: HOME seguiría siendo /root
    # (gunicorn guarda ahí su socket de control).
    export HOME=/home/appuser
    exec setpriv --reuid=appuser --regid=appuser --init-groups "$@"
fi

exec "$@"
