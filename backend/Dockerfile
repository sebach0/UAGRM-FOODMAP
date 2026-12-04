# UAGRM FoodMap — Imagen del backend (Django + GeoDjango) para DESARROLLO.
# Debian trixie provee GDAL 3.10, GEOS 3.13 y PROJ 9, dentro del rango soportado por Django 5.2.
FROM python:3.12-slim-trixie

# No generar archivos .pyc y mostrar los logs de Python sin búfer.
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

# Librerías geoespaciales requeridas por GeoDjango (según la documentación de Django):
#   gdal-bin    -> GDAL (y como dependencias GEOS y PROJ)
#   libproj-dev -> PROJ (transformaciones entre sistemas de coordenadas)
#   binutils    -> utilidades que Django usa para localizar las librerías
RUN apt-get update \
    && apt-get install -y --no-install-recommends gdal-bin libproj-dev binutils \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Instalar dependencias primero para aprovechar la caché de capas de Docker.
# requirements-dev.txt incluye requirements.txt y agrega coverage (tarea 5.8); la
# imagen de producción (tarea 8.6) instalará solo requirements.txt.
COPY requirements.txt requirements-dev.txt ./
RUN pip install --no-cache-dir -r requirements-dev.txt

COPY . .

# Ejecutar como usuario sin privilegios.
RUN useradd --create-home --uid 1000 appuser \
    && chown -R appuser:appuser /app
USER appuser

EXPOSE 8000

# Servidor de desarrollo de Django (gunicorn se incorporará para producción en la tarea 8.6).
CMD ["python", "manage.py", "runserver", "0.0.0.0:8000"]
