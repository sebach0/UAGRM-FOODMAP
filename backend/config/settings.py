"""
Configuración de Django para UAGRM FoodMap.

Toda la configuración sensible o dependiente del entorno se lee de variables
de entorno (ver .env.example en la raíz del repositorio). No se almacenan
credenciales en el código.

Referencia: https://docs.djangoproject.com/en/5.2/ref/settings/
"""

import os
from pathlib import Path

from django.core.exceptions import ImproperlyConfigured

# Raíz del backend: backend/
BASE_DIR = Path(__file__).resolve().parent.parent


# ---------------------------------------------------------------------------
# Lectura de variables de entorno
# ---------------------------------------------------------------------------

def env_required(name: str) -> str:
    """Devuelve una variable obligatoria o detiene el arranque con un error claro."""
    value = os.environ.get(name)
    if not value:
        raise ImproperlyConfigured(f"Falta la variable de entorno obligatoria: {name}")
    return value


def env_bool(name: str, default: bool = False) -> bool:
    """Interpreta 'true', '1', 'yes' u 'on' (sin distinguir mayúsculas) como True."""
    value = os.environ.get(name)
    if value is None:
        return default
    return value.strip().lower() in {"true", "1", "yes", "on"}


def env_list(name: str, default: str = "") -> list[str]:
    """Convierte una lista separada por comas en una lista de Python."""
    return [item.strip() for item in os.environ.get(name, default).split(",") if item.strip()]


# ---------------------------------------------------------------------------
# Seguridad
# ---------------------------------------------------------------------------

SECRET_KEY = env_required("DJANGO_SECRET_KEY")

# Por defecto False: el modo depuración debe activarse explícitamente.
DEBUG = env_bool("DJANGO_DEBUG", default=False)

ALLOWED_HOSTS = env_list("DJANGO_ALLOWED_HOSTS", default="localhost,127.0.0.1")

# Orígenes desde los que se aceptan formularios con CSRF (el inicio de sesión del
# Admin). Por HTTPS, Django exige que el origen esté en esta lista, p. ej.
# https://foodtracker.up.railway.app (tarea 8.6).
CSRF_TRUSTED_ORIGINS = env_list("DJANGO_CSRF_TRUSTED_ORIGINS")

# HTTPS detrás de un proxy (Railway, tarea 8.6, ADR-65). El HTTPS termina en el
# borde de Railway, que reenvía en HTTP con la cabecera X-Forwarded-Proto: https;
# nginx (frontend) la pasa al backend, que no tiene dominio público. Solo se activa
# en producción: en el equipo local la aplicación se sirve por HTTP.
if env_bool("DJANGO_HTTPS"):
    SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
    SECURE_SSL_REDIRECT = True
    # La verificación de salud de Railway llega por HTTP directo al contenedor:
    # una redirección la haría fallar.
    SECURE_REDIRECT_EXEMPT = [r"^api/health/$"]
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    # HSTS: el navegador recuerda que el sitio solo se usa por HTTPS. Sin
    # includeSubDomains ni preload: el dominio de Railway no es nuestro.
    SECURE_HSTS_SECONDS = int(os.environ.get("DJANGO_HSTS_SECONDS", "0"))

# Política de Referer: al pedir recursos de otros sitios (teselas de OSM en los
# mapas del Admin) el navegador envía solo el origen (p. ej. http://localhost:8000),
# sin ruta ni parámetros. OSM exige que las aplicaciones web se identifiquen; con
# 'same-origin' (valor por defecto de Django) no se envía nada y OSM bloquea las
# teselas (403 "Access blocked"). Es el valor por defecto de los navegadores.
SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"


# ---------------------------------------------------------------------------
# Aplicaciones
# ---------------------------------------------------------------------------

INSTALLED_APPS = [
    # Django
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    # GeoDjango: campos geométricos, consultas espaciales y mapas en Django Admin
    "django.contrib.gis",
    # Búsquedas de PostgreSQL, p. ej. nombre__unaccent__icontains (tarea 5.6)
    "django.contrib.postgres",
    # Terceros
    "rest_framework",
    "rest_framework_gis",   # serializadores GeoJSON (tarea 5.5)
    "django_filters",       # filtros de la API y su formulario en la API navegable (tarea 5.6)
    "corsheaders",
    # Proyecto
    "apps.zones",           # M03 — Zonas universitarias y senderos
    "apps.establishments",  # M02 — Establecimientos, categorías, fotografías y horarios
    "apps.spatial",         # M05 — Operaciones de análisis espacial
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    # CORS debe ir antes de CommonMiddleware para agregar sus encabezados
    # también a las respuestas que CommonMiddleware genera (p. ej. redirecciones).
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"


# ---------------------------------------------------------------------------
# CORS: orígenes (esquema + host + puerto) autorizados a consumir la API desde
# el navegador. Lista blanca explícita; nunca CORS_ALLOW_ALL_ORIGINS.
# ---------------------------------------------------------------------------

CORS_ALLOWED_ORIGINS = env_list("CORS_ALLOWED_ORIGINS", default="http://localhost:5173")


# ---------------------------------------------------------------------------
# API REST (tarea 5.5): pública y de solo lectura; los datos se editan en el Admin.
# ---------------------------------------------------------------------------

REST_FRAMEWORK = {
    # Los decimales (precios, medidas) se devuelven como números JSON, no como texto.
    "COERCE_DECIMAL_TO_STRING": False,
    # Sin paginación: la capa más grande (senderos) tiene 349 elementos y el mapa
    # la necesita completa en una sola petición.
    "DEFAULT_PAGINATION_CLASS": None,
}

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"


# ---------------------------------------------------------------------------
# Base de datos: PostgreSQL + PostGIS (motor espacial de GeoDjango)
# Las geometrías se almacenan en EPSG:4326; los cálculos métricos se hacen
# transformando a EPSG:32720 (UTM 20S).
# ---------------------------------------------------------------------------

DATABASES = {
    "default": {
        "ENGINE": "django.contrib.gis.db.backends.postgis",
        "NAME": env_required("POSTGRES_DB"),
        "USER": env_required("POSTGRES_USER"),
        "PASSWORD": env_required("POSTGRES_PASSWORD"),
        "HOST": env_required("POSTGRES_HOST"),
        "PORT": os.environ.get("POSTGRES_PORT", "5432"),
    }
}


# ---------------------------------------------------------------------------
# Validación de contraseñas (usuarios administradores)
# ---------------------------------------------------------------------------

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]


# ---------------------------------------------------------------------------
# Internacionalización
# ---------------------------------------------------------------------------

LANGUAGE_CODE = "es"
TIME_ZONE = "America/La_Paz"
USE_I18N = True
USE_TZ = True


# ---------------------------------------------------------------------------
# Archivos estáticos y subidos (fotografías de establecimientos)
# ---------------------------------------------------------------------------

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

MEDIA_URL = "media/"
MEDIA_ROOT = BASE_DIR / "media"

# Producción (DEBUG=False, tarea 8.6): WhiteNoise sirve desde gunicorn los archivos
# estáticos del Admin, recopilados con collectstatic al construir la imagen
# (backend/Dockerfile.prod), comprimidos con gzip. En desarrollo (DEBUG=True) los
# sirve runserver, como hasta ahora.
if not DEBUG:
    MIDDLEWARE.insert(1, "whitenoise.middleware.WhiteNoiseMiddleware")  # después de SecurityMiddleware
    STORAGES = {
        "default": {"BACKEND": "django.core.files.storage.FileSystemStorage"},
        "staticfiles": {"BACKEND": "whitenoise.storage.CompressedStaticFilesStorage"},
    }

    # Con DEBUG=False, Django no escribe los errores en la consola (los enviaría
    # por correo a ADMINS). En Railway los registros son la salida estándar del
    # contenedor: se envían ahí las advertencias y los errores.
    LOGGING = {
        "version": 1,
        "disable_existing_loggers": False,
        "handlers": {"consola": {"class": "logging.StreamHandler"}},
        "root": {"handlers": ["consola"], "level": "WARNING"},
    }


DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"
