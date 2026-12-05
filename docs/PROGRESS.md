# Registro de progreso — UAGRM FoodMap

Registro cronológico del avance **real**. Cada entrada distingue lo **implementado** de lo **probado**. No se registran pruebas no ejecutadas como exitosas.

---

## Fase 1 — Planificación ✅

- Alcance, stack, módulos, casos de uso, modelo de datos preliminar, arquitectura y roadmap definidos y aprobados (tareas 1.1 a 1.5).
- Implementado: documentación de planificación (ver `CLAUDE.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`).
- Probado: no aplica.

---

## Tarea 2.1 — Verificación del repositorio y del entorno ✅

**Fecha:** 2026-11-30 · **Equipo:** laptop del trabajo · **Modo:** solo lectura (sin cambios).

### Evidencias del repositorio

| Verificación | Resultado |
|---|---|
| `git rev-parse --is-inside-work-tree` | `true` |
| Rama actual | `main`, al día con `origin/main` |
| `git status` | Árbol de trabajo limpio |
| `git remote -v` | `origin` → https://github.com/sebach0/UAGRM-FOODMAP.git |
| `git ls-remote --heads origin` | Responde `refs/heads/main` (acceso a GitHub OK) |
| `git log` | 1 commit: `bd0c8a5 Initial commit` |
| Archivos versionados | `README.md` |
| `core.autocrlf` | `true` (configuración del sistema) |

### Evidencias del entorno

| Herramienta | Versión / estado |
|---|---|
| Git | 2.56.0.windows.4 |
| Node.js | v26.13.0 |
| npm | 12.2.1 |
| Python 3.12 | 3.12.10 en `%LOCALAPPDATA%\Programs\Python\Python312\` — **no está en el PATH** |
| pip | 25.0.1 (Python 3.12, invocado por ruta completa) |
| Lanzador `py` | Instalado, no en el PATH; versión por defecto 3.12 |
| Python 3.14.3 | Instalado por `uv` (no se usará) |
| Docker / WSL | No disponibles (restricción conocida) |

### Problemas detectados

1. Python 3.12 fuera del PATH; `python` apunta al alias de Microsoft Store. → Usar ruta completa / entorno virtual (tarea 2.5).
2. Coexisten Python 3.12 y 3.14. → Fijar 3.12 explícitamente.
3. GeoDjango requiere GDAL/GEOS/PROJ nativos no disponibles en la laptop. → Ejecución en PC con Docker.
4. Node 26 muy reciente. → Verificar compatibilidad con Vite en 2.3; fijar Node LTS en Dockerfile.
5. `autocrlf=true`. → `.gitattributes` con LF (tarea 2.2).
6. PowerShell 5.1 muestra mal UTF-8 sin BOM. → Escribir archivos en UTF-8 explícito.

- Implementado: diagnóstico (sin cambios en archivos).
- Probado: comandos de verificación ejecutados (salidas resumidas arriba).
- Aprobación del usuario: sí.

---

## Tarea 2.2 — Estructura de carpetas y documentación ✅

**Fecha:** 2026-11-30 · **Equipo:** laptop del trabajo.

- Implementado:
  - `.gitattributes` (LF en repositorio; CRLF para `.ps1/.bat/.cmd`; binarios marcados).
  - `.gitignore` (Python, Node, `.env`, editores, temporales QGIS, fotos originales y videos).
  - `.env.example` (valores de ejemplo, sin credenciales reales).
  - Carpetas `backend/`, `gis/{raw,processed,geojson,qgis,maps}/`, `docs/{requirements,diagrams,planning,tests}/` con `.gitkeep`.
  - `CLAUDE.md`, `README.md` ampliado, `docs/ROADMAP.md`, `docs/PROGRESS.md`, `docs/ARCHITECTURE.md`.
- Decisiones: versionar datos de levantamiento livianos y fotos reducidas; excluir originales pesados y videos. Sin archivo LICENSE por ahora.
- Probado:
  - `git check-ignore`: `.env`, `node_modules/`, `.venv/`, `gis/raw/fotos_originales/` y `*.mp4` ignorados; `.env.example` no ignorado.
  - `git check-attr`: `.md` → `eol=lf`; `.ps1` → `eol=crlf`; `.jpg`/`.gpkg` → binarios.
  - Archivos de texto en UTF-8 sin BOM y sin CRLF.
  - Búsqueda de credenciales: solo valores de ejemplo (`cambiar_esto`).
  - `frontend/` no existe (se crea en 2.3).
- Aprobación del usuario: sí. Commit y push a `origin/main` autorizados.

---

## Tarea 2.3 — Inicializar React + TypeScript ✅

**Fecha:** 2026-11-30 · **Equipo:** laptop del trabajo.

### Versiones verificadas (registro npm) e instaladas (`npm ls --depth=0`)

| Paquete | Versión | Requisito Node |
|---|---|---|
| vite | 8.4.0 | ^20.19 \|\| >=22.12 |
| react / react-dom | 19.3.1 | — |
| typescript | 7.0.2 | >=16.20 |
| @vitejs/plugin-react | 6.3.0 | ^20.19 \|\| >=22.12 |
| tailwindcss / @tailwindcss/vite | 4.3.5 | — |
| oxlint | 1.96.0 | — |
| @types/react / @types/react-dom / @types/node | 19.3.3 / 19.3.0 / 26.6.11 | — |

Node 26.13.0 cumple todos los requisitos.

- Implementado:
  - Pasos 1–3 (realizados por el usuario): `npm create vite frontend -- --template react-ts` (create-vite 9.4.0), `npm install` e instalación de `tailwindcss` y `@tailwindcss/vite`.
  - `vite.config.ts`: plugin `tailwindcss()` agregado.
  - `src/index.css`: reemplazado por `@import "tailwindcss";`.
  - `src/App.tsx`: pantalla provisional "UAGRM FoodMap — En construcción" con clases de Tailwind.
  - `index.html`: `lang="es"` y título "UAGRM FoodMap".
  - Eliminados archivos de demostración: `src/App.css`, `src/assets/*`, `public/icons.svg`.
- Probado:
  - `npm run build` (tsc -b + vite build): exit 0, 16 módulos, CSS 7.60 kB, JS 219.49 kB.
  - `npm run lint` (oxlint): exit 0.
  - `npm audit`: 0 vulnerabilidades.
  - CSS generado contiene `text-emerald-700`, `bg-slate-50`, `min-h-svh`, `rounded-full`, `bg-amber-100`.
  - `npm run dev` (Vite 8.4.0): `http://localhost:5173/` → HTTP 200, `lang="es"`, título correcto; `/src/index.css` → HTTP 200. Servidor detenido luego.
  - `git check-ignore`: `frontend/node_modules` y `frontend/dist` ignorados.
  - Verificación visual en navegador: confirmada por el usuario (estilos de Tailwind visibles).
- Eliminado `frontend/README.md` de la plantilla (instrucciones centralizadas en el README principal).
- Aprobación del usuario: sí. Commit y push a `origin/main` autorizados.

---

## Tarea 2.4 — Inicializar mapa interactivo con Leaflet ✅

**Fecha:** 2026-11-30 · **Equipo:** laptop del trabajo.

### Versiones instaladas (`npm ls`)

| Paquete | Versión | Compatibilidad |
|---|---|---|
| leaflet | 1.9.4 | Última estable (2.x en alfa/beta, descartada). |
| react-leaflet | 5.0.0 | Peers: react ^19, react-dom ^19, leaflet ^1.9 ✅ |
| @react-leaflet/core | 3.0.0 | Dependencia de react-leaflet. |
| @types/leaflet | 1.9.23 | Publicado para TypeScript 7.0. Incluye `@types/geojson` 7946.0.16. |

- Implementado:
  - `src/features/map/mapConfig.ts`: centro inicial (coordenadas generales públicas de Santa Cruz de la Sierra, zoom 13), mosaicos OSM y atribución.
  - `src/features/map/fixLeafletIcons.ts`: ícono por defecto del marcador con imágenes importadas por Vite.
  - `src/features/map/MapView.tsx`: `MapContainer`, `TileLayer` OSM, capa `GeoJSON` cargada con `fetch`, simbología por tipo de geometría y popups (texto seguro con `textContent`).
  - `public/data/prueba_ficticio.geojson`: 1 Point, 1 LineString, 1 Polygon, todos `[FICTICIO]` y `ficticio: true`. No representan predios ni establecimientos reales.
  - `src/main.tsx`: importa `leaflet/dist/leaflet.css`. `src/App.tsx`: encabezado con aviso "Datos de prueba ficticios" y mapa a pantalla completa.
- Probado:
  - `npm install`: 0 vulnerabilidades; `npm ls` sin conflictos de peers.
  - `npm run build`: exit 0, 64 módulos (CSS 25.05 kB, JS 379.84 kB); los 3 íconos del marcador embebidos en el JS; `dist/data/prueba_ficticio.geojson` copiado.
  - `npm run lint` (oxlint): exit 0. `npm audit`: 0 vulnerabilidades.
  - Validación del GeoJSON (script Node): FeatureCollection; geometrías Point/LineString/Polygon; todas `ficticio=true` y nombre `[FICTICIO]`; orden [lon, lat] dentro de Santa Cruz; anillo del polígono cerrado.
  - Servidor de desarrollo (ya en ejecución por el usuario en el puerto 5173): `/` → 200; `/data/prueba_ficticio.geojson` → 200 `application/geo+json`; `MapView.tsx` → 200; mosaico OSM de prueba → 200 `image/png`.
  - Verificación visual en navegador: confirmada por el usuario (mapa OSM, 3 geometrías, ícono del marcador, popups, zoom y desplazamiento).
- Aprobación del usuario: sí. Commit y push a `origin/main` autorizados.

---

## Tarea 2.5 — Preparar estructura de Django ✅

**Fecha:** 2026-11-30 · **Equipo:** laptop del trabajo.

### Versiones (verificadas en PyPI e instaladas en `backend/.venv`)

| Paquete | Versión | Compatibilidad |
|---|---|---|
| Django | 5.2.19 (LTS) | Python 3.10–3.13 |
| djangorestframework | 3.18.3 | Django 5.2/6.0/6.1, Python 3.12 |
| psycopg[binary] | 3.3.9 | Python ≥3.10; incluye libpq |
| Dependencias transitivas | asgiref 3.13.0, sqlparse 0.6.1, typing_extensions 4.16.0, tzdata 2026.6 | — |

- Implementado:
  - `backend/.venv` creado con la ruta completa de Python 3.12 (ignorado por Git).
  - `backend/requirements.txt` con versiones fijas.
  - Proyecto `config/` (`django-admin startproject`) y apps `apps/zones`, `apps/establishments`, `apps/spatial` (`startapp`), con `name = "apps.<app>"` en cada `apps.py`.
  - `config/settings.py`: variables de entorno (`DJANGO_SECRET_KEY` y `POSTGRES_*` obligatorias; `DEBUG` falso por defecto), `django.contrib.gis`, `rest_framework`, motor PostGIS, `es` / `America/La_Paz`, `STATIC_ROOT` y `MEDIA_ROOT`. Eliminada la `SECRET_KEY` generada por `startproject`.
  - Eliminado `backend/.gitkeep`.
- Probado:
  - `python --version` en el venv: 3.12.10.
  - `pip install -r requirements.txt`: correcto. `pip check`: "No broken requirements found."
  - `python -m compileall config apps manage.py`: exit 0.
  - `manage.py check` sin variables de entorno: falla con `ImproperlyConfigured: Falta la variable de entorno obligatoria: DJANGO_SECRET_KEY` (comportamiento esperado).
  - `manage.py check` con variables de prueba: **falla** con `ImproperlyConfigured: Could not find the GDAL library`. Es una limitación conocida de la laptop (sin GDAL/GEOS/PROJ), no un error del código. **Validación completa de GeoDjango pendiente para la tarea 2.8 (PC con Docker).**
  - Búsqueda de `django-insecure` en el código: sin resultados. `git check-ignore`: `.venv/` y `__pycache__/` ignorados.
- Aprobación del usuario: sí. Commit y push a `origin/main` autorizados.
- Pendiente para la tarea 2.8: `manage.py check` completo con GDAL/GEOS/PROJ y PostGIS disponibles.

---

## Tarea 2.6 — Preparar Dockerfiles y Docker Compose ✅ (validación pendiente en 2.7–2.9)

**Fecha:** 2026-11-30 · **Equipo:** laptop del trabajo (sin Docker). **Estado: implementado, NO ejecutado.**

### Versiones verificadas (Docker Hub y documentación oficial de Django 5.2)

| Componente | Imagen | Justificación |
|---|---|---|
| Base de datos | `postgis/postgis:17-3.4` | Django 5.2 soporta PostGIS 3.1–3.4 y PostgreSQL ≥14. Imagen solo x86-64 (PC de escritorio: x86-64 ✅). |
| Backend | `python:3.12-slim-trixie` | Debian trixie: GDAL 3.10, GEOS 3.13, PROJ 9 (soportados por Django 5.2: GDAL 3.1–3.10, GEOS 3.8–3.13, PROJ 6–9). |
| Frontend | `node:24-trixie-slim` | Node 24 LTS cumple Vite 8 (^20.19 \|\| >=22.12). |

- Implementado:
  - `backend/Dockerfile`: instala `gdal-bin`, `libproj-dev`, `binutils`; `requirements.txt`; usuario sin privilegios; `runserver 0.0.0.0:8000`.
  - `frontend/Dockerfile`: `npm ci`; `npm run dev -- --host 0.0.0.0`.
  - `backend/.dockerignore` y `frontend/.dockerignore`.
  - `docker-compose.yml`: servicios `db` (volumen `postgres_data`, puerto 5432, healthcheck `pg_isready`), `backend` (`env_file: .env`, espera a `db` sano, código montado, puerto 8000) y `frontend` (código montado, volumen anónimo para `node_modules`, puerto 5173).
  - Decisión: gunicorn se difiere a la tarea 8.6 (despliegue).
- Probado (verificación estática, sin Docker):
  - Rutas referenciadas existen: `requirements.txt`, `manage.py`, `config/wsgi.py`, `package.json`, `package-lock.json`.
  - Variables `${...}` de Compose y variables obligatorias de `settings.py` presentes en `.env.example`.
  - Imágenes fijadas por versión (sin `latest`); sin credenciales literales.
  - Fin de línea LF en los 5 archivos (`git ls-files --eol`).
- **No validado:** sintaxis YAML, construcción de imágenes y arranque de servicios. Se validará con `docker compose config` y `docker compose up --build` en las tareas 2.7–2.9 (PC de escritorio, Windows + Docker Desktop).
- Riesgo a observar en 2.7–2.9: con Docker Desktop en Windows, Vite podría no detectar cambios en archivos montados (solución prevista: `server.watch.usePolling`).
- Aprobación del usuario: sí. Commit y push a `origin/main` autorizados.

---

## Tarea 3.2 — Preparar ficha de levantamiento ✅

**Fecha:** 2026-11-30 · **Equipo:** laptop del trabajo. Adelantada con autorización del usuario (2.7–2.9 esperan la PC con Docker).

- Decisiones aprobadas:
  - Categorías preliminares: comedor, cafetería, kiosco, restaurante, puesto.
  - Registrar **ambientes** por establecimiento (clasificación de ambientes y tabla de infraestructura) → entidad `Ambiente` propuesta para 5.1.
  - Captura con ficha (impresa o en celular) + app GPS del celular; transcripción a CSV. QField descartado (no está en el stack).
  - Coordenada tomada en el **acceso principal** del establecimiento.
- Implementado:
  - `docs/planning/ficha_levantamiento.md`: instructivo (alcance, materiales, códigos `ZONA-NNN`, coordenadas EPSG:4326 con 6 decimales y orden latitud/longitud, medidas de control, ambientes, categorías, horarios, precios, fotografías, ética y privacidad, formato CSV, validación), ficha imprimible (secciones A–H) y correspondencia con el modelo de datos.
  - `gis/raw/plantillas/`: `establecimientos.csv`, `horarios.csv`, `precios.csv`, `fotografias.csv`, `ambientes.csv` (solo encabezados).
  - `docs/ARCHITECTURE.md`: cambios propuestos al modelo (`Ambiente`, `PrecioReferencial`, atributos adicionales de `Establecimiento`).
- Probado: cada CSV tiene una única línea (encabezados); sin datos reales ni ficticios.
- Aprobación del usuario: sí. Commit y push a `origin/main` autorizados.
- Abierto para 5.1: entidad `PrecioReferencial` (propuesta surgida al diseñar la ficha, aún no aprobada).
- Uso real de la ficha en las tareas 3.3–3.6.

---

## Tarea 2.7 — Levantar PostgreSQL + PostGIS ✅

**Fecha:** 2026-12-02 · **Equipo:** PC de escritorio (Windows 10, Docker 29.8.1, Docker Compose v5.5.1, Docker Desktop).

### Problema detectado y decisión

- La PC tiene PostgreSQL nativo de Windows: servicio `postgresql-x64-17` en el puerto **5432** y `postgresql-x64-18` en el **5433**. Publicar el contenedor en `5432:5432` habría fallado, o QGIS se habría conectado a la base equivocada.
- Decisión aprobada por el usuario: parametrizar el puerto del anfitrión con `POSTGRES_HOST_PORT` (por defecto 5432) y usar **5434** en el `.env` de esta PC. No se modificaron los servicios de Windows. Dentro de la red de Compose, el backend sigue usando `db:5432` (`POSTGRES_PORT`).

- Implementado:
  - `docker-compose.yml`: puerto de `db` → `"${POSTGRES_HOST_PORT:-5432}:5432"`.
  - `.env.example`: nueva variable `POSTGRES_HOST_PORT=5432` documentada.
  - `README.md`: puerto configurable y nota sobre PostgreSQL nativo.
  - `.env` local (no versionado): contraseña de PostgreSQL y `DJANGO_SECRET_KEY` aleatorias (`openssl rand`), `POSTGRES_HOST_PORT=5434`.
- Probado:
  - `git check-ignore -v .env` → ignorado por `.gitignore:6`. `git status` no lo lista.
  - `docker compose config --services` → `db`, `backend`, `frontend` (la sintaxis de Compose es válida; antes pendiente desde 2.6).
  - `docker compose up -d db`: imagen `postgis/postgis:17-3.4` descargada; contenedor `uagrm-foodmap-db-1` en estado **`Up (healthy)`**, `0.0.0.0:5434->5432/tcp`.
  - Logs: el script de inicialización creó las extensiones y el servidor final quedó `ready to accept connections`.
  - `SELECT version();` → PostgreSQL 17.0 (Debian 17.0-1.pgdg110+1), x86_64.
  - `SELECT postgis_full_version();` → `POSTGIS="3.4.3" [EXTENSION] PGSQL="170" GEOS="3.9.0" PROJ="7.2.1" … TOPOLOGY`.
  - `pg_extension`: `postgis` 3.4.3, `postgis_topology` 3.4.3, `postgis_tiger_geocoder` 3.4.3, `fuzzystrmatch` 1.2, `plpgsql` 1.0.
  - `spatial_ref_sys` contiene los SRID del proyecto: 4326 (WGS 84), 32720 (WGS 84 / UTM zone 20S), 3857 (WGS 84 / Pseudo-Mercator).
  - Prueba de transformación con un punto **genérico, no real** (lon −63, lat −17): `ST_Transform` 4326→32720 → `POINT(500000 8120444.96)`. X = 500000 es correcto porque −63° es el meridiano central de la zona 20. La distancia entre lat −17 y −17,01 da 1106,25 m (≈ 0,01° de latitud).
  - `Test-NetConnection localhost -Port 5434` → `TcpTestSucceeded: True` (accesible desde el anfitrión para QGIS).
- Observaciones:
  - En el primer arranque, el healthcheck marca `healthy` mientras corre el servidor temporal de inicialización, que luego se reinicia. Una consulta en ese intervalo falló con `the database system is shutting down`; al repetirla tras el reinicio funcionó. Solo ocurre con un volumen vacío y no afecta a 2.8, porque `pg_isready` vuelve a validar.
  - GEOS 3.9 y PROJ 7.2 son las librerías **internas de PostGIS** (imagen basada en Debian bullseye). GeoDjango usará las del contenedor backend (GDAL 3.10, GEOS 3.13, PROJ 9). Son independientes.
- Aprobación del usuario: plan aprobado; decisión del puerto aprobada. Commit y push a `origin/main` autorizados (`fd394bb`).

---

## Tarea 2.8 — Configurar y probar GeoDjango ✅

**Fecha:** 2026-12-02 · **Equipo:** PC de escritorio (Docker Desktop).

- Alcance: solo las migraciones propias de Django (`admin`, `auth`, `contenttypes`, `sessions`). Las apps `zones`, `establishments` y `spatial` todavía no tienen modelos; se definen en la fase 5.
- Implementado: sin cambios de código. La configuración de las tareas 2.5 y 2.6 funcionó sin correcciones.

### Versiones reales en el contenedor backend

| Componente | Versión | Rango soportado por Django 5.2 |
|---|---|---|
| Sistema base | Debian 13 (trixie) | — |
| Python | 3.12.16 | 3.10–3.13 ✅ |
| Django / DRF / psycopg | 5.2.19 / 3.18.3 / 3.3.9 | — |
| GDAL (`libgdal36`) | 3.10.3 | 3.1–3.10 ✅ |
| GEOS (`libgeos-c1t64`) | 3.13.1 | 3.8–3.13 ✅ |
| PROJ (`libproj25`) | 9.6.0 | 6–9 ✅ |

- Probado:
  - `docker compose build backend`: imagen `uagrm-foodmap-backend` construida sin errores.
  - Django carga GDAL y GEOS mediante ctypes: `gdal_full_version()` → GDAL 3.10.3; `geos_version()` → 3.13.1-CAPI-1.19.2.
  - `python manage.py check --database default` → `System check identified no issues (0 silenced).` Cierra el pendiente de la tarea 2.5 (en la laptop fallaba por falta de GDAL).
  - Conexión desde Django: motor `django.contrib.gis.db.backends.postgis`, host `db:5432`, BD `foodmap`, usuario `foodmap_user`; `connection.ops.spatial_version` → `(3, 4, 3)`.
  - Transformación en el backend (GEOS + PROJ de Python) con un punto **genérico, no real** (lon −63, lat −17): 4326→32720 → `POINT (500000 8120444.96)`. Distancia entre lat −17 y −17,01: 1106,25 m. Coincide exactamente con el resultado de PostGIS en la tarea 2.7, es decir, las dos implementaciones de PROJ son consistentes.
  - `showmigrations` antes: 18 migraciones `[ ]`. `migrate`: 18 migraciones `OK`. `showmigrations` después: todas `[X]`.
  - `makemigrations --check --dry-run` → `No changes detected` (exit 0).
  - `\dt public.*`: 10 tablas de Django (`auth_*`, `django_*`) + `spatial_ref_sys`, todas de `foodmap_user`.
  - `docker compose up -d backend`: contenedor `uagrm-foodmap-backend-1` en ejecución, `0.0.0.0:8000->8000/tcp`, iniciado después de que `db` estuvo `Healthy`.
  - `GET /admin/login/` → 200, título "Iniciar sesión | Sitio de administración de Django" (`LANGUAGE_CODE = "es"` aplicado). `GET /admin/` → 302 a `/admin/login/?next=/admin/`.
  - `git status --ignored backend`: los contenedores no crearon archivos en el código montado (`PYTHONDONTWRITEBYTECODE=1`).
- No realizado: creación del superusuario (paso opcional que ejecuta el usuario con `docker compose exec backend python manage.py createsuperuser`, para que la contraseña no pase por el asistente).
- Pendiente para 2.9: `CORS_ALLOWED_ORIGINS` existe en `.env.example`, pero `settings.py` no lo usa (`django-cors-headers` no está instalado). Hay que decidir entre esa dependencia y el proxy de Vite.
- Aprobación del usuario: plan aprobado. Commit y push a `origin/main` autorizados (`cc6a78c`).

---

## Tarea 2.9 — Verificar comunicación entre servicios ✅

**Fecha:** 2026-12-02 · **Equipo:** PC de escritorio (Docker Desktop).

### Decisiones aprobadas

- CORS con `django-cors-headers` 4.9.0 (opción A; prevista en ADR-20). Lista blanca leída de `CORS_ALLOWED_ORIGINS`. Se descartó el proxy de Vite porque solo funciona en desarrollo (ADR-27).
- Endpoint de prueba `GET /api/health/` que consulta PostGIS en cada petición (ADR-28).
- Vigilancia por sondeo en Vite dentro de Docker (ADR-29), aprobada tras detectar el problema en esta tarea.

- Implementado:
  - Backend:
    - `requirements.txt`: `django-cors-headers==4.9.0` (verificado en PyPI: Django 5.2, Python 3.12).
    - `config/settings.py`: app `corsheaders`, `CorsMiddleware` antes de `CommonMiddleware` y `CORS_ALLOWED_ORIGINS` leído del entorno.
    - `config/views.py`: vista DRF `health` (solo GET, `AllowAny`). Ejecuta `SELECT postgis_lib_version()`. Si ocurre un `DatabaseError`, responde 503 `{"status":"error","database":"unavailable"}` y registra el detalle solo en los logs.
    - `config/urls.py`: ruta `api/health/` (nombre `health`); docstring de plantilla reemplazado.
    - `config/tests.py`: 5 pruebas (`APITestCase`).
  - Frontend:
    - `src/vite-env.d.ts`: tipado de `VITE_API_URL`.
    - `src/lib/api.ts`: `API_URL` (desde `VITE_API_URL`; por defecto `http://localhost:8000/api`) y `fetchHealth()`, con cancelación (`AbortController`) y tiempo máximo de 5 s.
    - `src/features/health/ApiStatus.tsx`: indicador con estados "Verificando API…", "API conectada · PostGIS x.y.z" y "API sin conexión" (`role="status"`).
    - `src/App.tsx`: indicador en el encabezado (con `flex-wrap` para pantallas angostas).
    - `vite.config.ts`: `server.watch.usePolling` controlado por `WATCH_POLLING`, intervalo de 300 ms.
  - `docker-compose.yml`: `WATCH_POLLING: "true"` en el servicio `frontend`.
- Probado:
  - Imagen del backend reconstruida; `pip show django-cors-headers` → 4.9.0; `pip check` → sin dependencias rotas; `manage.py check` → 0 issues; `makemigrations --check` → sin cambios.
  - `manage.py test -v 2` → **5 pruebas OK** (base temporal `test_foodmap` con PostGIS, eliminada al terminar):
    `test_responde_ok_con_version_de_postgis`, `test_cors_permite_el_origen_del_frontend`, `test_cors_rechaza_un_origen_no_autorizado`, `test_responde_503_si_la_base_no_responde` (fallo simulado con `mock`; la respuesta no incluye el texto del error) y `test_solo_acepta_get` (POST → 405).
  - `curl`:
    - `GET /api/health/` → 200 `application/json` `{"status":"ok","database":"ok","postgis":"3.4.3"}`.
    - Con `Origin: http://localhost:5173` → `access-control-allow-origin: http://localhost:5173`.
    - Con `Origin: http://otro-sitio.example` → sin encabezado `Access-Control-Allow-Origin`.
    - Preflight `OPTIONS` → `access-control-allow-origin`, `-methods` y `-headers` presentes, `max-age 86400`.
  - Contenedor del frontend (primera ejecución en Docker): imagen `node:24-trixie-slim` construida con `npm ci`; Node 24.23.0, Vite 8.4.0 listo en 1238 ms; `/` → 200; `VITE_API_URL=http://localhost:8000/api` inyectada en el código servido.
  - En el contenedor: `npm run lint` → 0 advertencias y 0 errores; `tsc -b` + `vite build` (salida en `/tmp/dist`, fuera del repositorio) → 66 módulos, OK.
  - **Verificación visual (usuario):** http://localhost:5173 muestra el indicador verde "API conectada · PostGIS 3.4.3".
  - Vigilancia de archivos:
    - Diagnóstico: `/app` está montado como `9p` (`aname=drvfs`). `fs.watch` recibió 0 eventos en `/app/src` y sí los recibió en `/tmp` (control).
    - Antes de la corrección: tras modificar `src/lib/api.ts` desde Windows, Vite seguía sirviendo la versión en caché.
    - Después (`WATCH_POLLING=true`): Vite sirvió el cambio en menos de 3 s. El archivo de prueba se restauró (sin cambios residuales).
    - Consumo del contenedor del frontend con sondeo: ~2 % CPU, ~106 MiB.
  - Backend: `runserver` usa `StatReloader` (sondeo propio de Django); no le afecta el montaje 9p.
- Aprobación del usuario: plan, opción A de CORS y corrección del sondeo aprobados. Commit y push a `origin/main` autorizados (`2aac294`).
- **Fase 2 completada.**

---

## Tarea 3.1 — Delimitar los tres predios universitarios ✅

**Fecha:** 2026-12-02 · **Equipo:** PC de escritorio (Docker + QGIS). Detalle completo en `docs/planning/delimitacion_predios.md`.

### Decisiones aprobadas por el usuario

- Correspondencia de predios:
  - **MOD** = Ciudadela Universitaria (way 326801503) **+ Facultad de Ciencias del Hábitat** (way 411738469), como MultiPolygon de 2 partes. Se respeta el alcance de tres predios (ADR-32).
  - **CAM** = Campus Universitario, cercano al primer anillo (way 165843591).
  - **VAL** = UAGRM El Vallecito (way 352339564).
- Fuente: OpenStreetMap con licencia ODbL 1.0, con atribución, y la capa de predios publicada bajo ODbL (ADR-30).
- Alcance: la 3.1 produce los límites con su fuente documentada y validados; la 4.3 los integra a la capa definitiva y los refina si hace falta.

- Implementado:
  - `gis/raw/predios/overpass_consulta.txt`: consulta Overpass QL de 4 vías por ID (`out geom meta`) y comando de reproducción.
  - `gis/raw/predios/overpass_respuesta.json`: respuesta original sin modificar (`timestamp_osm_base` 2026-12-02T05:35:33Z).
  - `gis/scripts/osm_a_geojson.py`: conversión a GeoJSON RFC 7946 (solo librería estándar, ADR-31). Agrupa las vías por zona y genera una Feature `MultiPolygon` por zona, con la trazabilidad de cada parte en `fuentes_osm`.
  - `gis/processed/predios_osm.geojson`: 3 zonas (CAM, MOD con 2 partes, VAL).
  - `docs/planning/delimitacion_predios.md`; ADR-30, ADR-31 y ADR-32 y nota de zonas en ARCHITECTURE; README (fuentes y licencias; carpeta `gis/scripts/`); CLAUDE.md (estructura).
- Probado:
  - Búsqueda inicial en Overpass por nombre: 33 elementos UAGRM; 3 vías cerradas candidatas a predio.
  - Reproducción con el comando documentado:
    - Primer intento: **HTTP 406**, porque Overpass rechaza el User-Agent por defecto de curl. Se agregó `-A "uagrm-foodmap/0.1"` al comando documentado.
    - Durante el análisis de las discrepancias, Overpass respondió **502/504** (saturado) en 4 intentos con espera creciente. Las 2 geometrías de análisis se obtuvieron de la API oficial de OSM (`/api/0.6/way/{id}/full.json`).
    - Descarga final de 4 vías: HTTP 200. Las 3 vías originales conservan sus versiones (v21, v15, v2); el Hábitat es la v6.
  - Script ejecutado con Python 3.12.16 (imagen del backend): exit 0. CAM 1 parte (42 vértices); MOD 2 partes (70 + 15); VAL 1 parte (32).
  - PostGIS, leyendo el GeoJSON generado: las 3 zonas `ST_MultiPolygon`, SRID 4326, `ST_IsValid` = Valid Geometry y `ST_IsPolygonCCW` = true; `ST_NumGeometries` MOD 2, CAM 1, VAL 1.
  - Superficies en EPSG:32720 (con `ST_Dump` por parte):
    - CAM 11,99 ha.
    - MOD 34,74 ha (Ciudadela 33,53 + Hábitat 1,21).
    - VAL 34,86 ha.
  - Perímetros: CAM 1441 m, MOD 3402 m, VAL 2427 m.
  - Distancias: partes de MOD 369,4 m; CAM–MOD 50 m; CAM–VAL 9423 m; MOD–VAL 8812 m. Sin superposiciones.
  - Comparación con la respuesta de OSM: vértices idénticos. 3 anillos invertidos de horario a antihorario; el del Hábitat ya era antihorario. Coordenadas en rango (orden `[lon, lat]` correcto).
  - Discrepancias:
    - **D1** (Módulo de Servicio #4 "13 m fuera"): falsa. El punto usado era el `center` de Overpass (centro del rectángulo envolvente). Con la geometría del edificio, `ST_Intersection` da **100 %** dentro de MOD.
    - **D2** (Facultad del Hábitat fuera): recinto UAGRM de 1,21 ha a 369 m; incorporado a MOD.
  - Errores propios detectados y corregidos durante el análisis:
    - Un `CASE` sobre un `LEFT JOIN` clasificaba los puntos sin polígono como "Vallecito".
    - El método del punto `center` generó la falsa discrepancia D1.
  - **Validación visual del usuario en QGIS** (sobre Esri World Imagery): límites de MOD (incluidas la muesca noreste y los entrantes del borde sur), CAM y VAL confirmados como correctos.
  - Fin de línea LF en los archivos nuevos.
- Aprobación del usuario: plan, correspondencia de predios, fuente OSM/ODbL e incorporación del Hábitat a MOD aprobados. Commit y push a `origin/main` autorizados (`fca4e99`).

---

## Tareas 3.3–3.5 — Preparación del levantamiento en campo ✅ (cerradas en la 8.2)

**Fecha:** 2026-12-02 · **Equipo:** laptop del trabajo.

### Decisiones aprobadas por el usuario

- Una sola salida por predio: en cada visita se completa la ficha entera (3.3, 3.4 y 3.5 juntas). En la documentación cada tarea se cierra por separado.
- No se registran vendedores ambulantes. Un puesto que ocupa siempre el mismo lugar se anota en observaciones y se decide después.
- Se usa una lista de pistas de OSM (lugares de comida ya mapeados dentro de los predios) como control cruzado. Las pistas no son datos del proyecto: se confirman o descartan en campo.

- Implementado:
  - `docs/planning/plan_recorrido.md`: preparación de la salida, método de sectorización, 11 sectores (MOD-NO/NE/SO/SE, MOD-HAB, CAM-NO/NE/SO/SE, VAL-O/E) con referencias de orientación de OSM, formato de la lista de pistas, hoja de cobertura, orden sugerido de salidas y criterios de cierre de 3.3, 3.4 y 3.5.
- Método de sectorización: cuadrantes del rectángulo envolvente de cada polígono de `predios_osm.geojson` (VAL solo oeste/este; el Hábitat es un solo sector). Las referencias son elementos OSM con nombre cuyo centro cae en el sector (punto en polígono con Python 3.12, librería estándar, sobre una descarga de Overpass guardada solo en el scratchpad, fuera del repositorio). Se usan únicamente para orientarse en campo; a propósito no se listan los lugares de comida, que van a la lista de pistas.
- Incidencias: Overpass respondió 502 (servidor saturado) en el primer intento; funcionó al reintentar con espera.
- No realizado todavía:
  - Lista de pistas de OSM: requiere PostGIS (`ST_Covers` con geometrías completas), se genera en la PC de escritorio.
  - Recorrido en campo (usuario).
- Aprobación del usuario: plan de la 3.3, decisiones anteriores y la lista de pistas aprobados. Commit y push a `origin/main` autorizados (`334b2a5`).

---

## Validador del levantamiento (apoyo a las tareas 3.3–3.6) ✅

**Fecha:** 2026-12-02 · **Equipo:** laptop del trabajo (Python 3.12.10, sin Docker).

- Objetivo: detectar errores de campo y de transcripción apenas se pasan las fichas a CSV, antes de que lleguen a QGIS o PostGIS (ADR-33).
- Implementado:
  - `gis/scripts/validar_levantamiento.py`: valida los 5 CSV de `gis/raw/levantamiento/` contra las columnas de `gis/raw/plantillas/`. Separa **ERROR** (corregir) de **AVISO** (revisar). Código de salida 0/1/2. No modifica los datos.
    - Formato: código `ZONA-NNN` coherente con la zona, valores de lista, fechas, horas `HH:MM`, números con punto decimal (detecta la coma decimal), `s/d`, UTF-8 (acepta el BOM de Excel).
    - Geografía: rango de latitud/longitud, detección de coordenadas invertidas, punto dentro del predio de su zona (*ray casting* contra `predios_osm.geojson`; indica la distancia aproximada al límite y si el punto cae en otro predio), 6 decimales, precisión GPS ≤ 10 m.
    - Relaciones: códigos únicos y correlativos por zona; horarios, precios, fotos y ambientes apuntan a códigos existentes; apertura anterior al cierre; franjas superpuestas; foto de fachada obligatoria; nombre de foto `CODIGO_NN.jpg` coherente con su código; números de ambiente únicos.
  - `gis/scripts/pruebas/valido_ficticio/` y `errores_ficticio/`: CSV **ficticios** (nombres con `[FICTICIO]`; coordenadas elegidas dentro o fuera de los polígonos a propósito, no corresponden a establecimientos).
  - `gis/scripts/pruebas/test_validar_levantamiento.py`: 11 pruebas `unittest`.
  - `docs/planning/ficha_levantamiento.md`: valores permitidos de cada campo de lista (1.11) y uso del validador (1.12). Referencia en `plan_recorrido.md` (sección 8). ADR-33.
- Probado:
  - Datos válidos ficticios (4 establecimientos, uno por predio y uno en el recinto del Hábitat): `0 errores, 0 avisos`, exit 0.
  - Datos con errores ficticios: los **30 errores y 6 avisos** puestos a propósito se reportan, y nada más (prueba de falsos positivos), exit 1.
  - `python -m unittest discover -s gis/scripts/pruebas -v` → **11 pruebas OK**: datos válidos, cada error esperado, ausencia de falsos positivos, archivo en ANSI (cp1252), BOM de Excel aceptado, columnas distintas a la plantilla, archivo faltante, punto en anillo, punto en hueco, segunda parte de un MultiPolygon y distancia aproximada (≈ 110,6 m para 0,001°).
  - Sin carpeta `gis/raw/levantamiento/`: mensaje explicativo y exit 2.
  - Salida con tildes correcta en PowerShell y al redirigir (se fuerza UTF-8 en stdout).
- Aprobación del usuario: plan aprobado. Commit y push a `origin/main` autorizados (`78e304d`).

---

## Tarea 3.3 — Transcripción del primer levantamiento ✅ (cerrada en la 8.2)

**Fecha:** 2026-12-02 · **Equipo:** laptop del trabajo. Levantamiento realizado por un compañero que ayuda al autor en campo (el proyecto sigue siendo individual).

### Datos recibidos y decisiones del usuario

- 13 establecimientos (secciones A y B de la ficha), con una columna **Sector** agregada en campo.
- Sectores recorridos: los 11. Sin establecimientos en CAM (4 sectores) ni en VAL-E; en MOD-NO solo uno.
- Decisiones aprobadas:
  - Códigos de campo `MODH-001` y `MODH-002` (Facultad del Hábitat) → **MOD-010** y **MOD-011**, porque el Hábitat es parte de MOD (ADR-32).
  - Columna `sector` incorporada a la plantilla `establecimientos.csv` (después de `zona`) y a la ficha (sección A). El validador comprueba que el sector exista en la zona y que coincida con las coordenadas (aviso si no).
  - MOD-007 (Módulo 292): anotado en MOD-SO, sus coordenadas caen en **MOD-NO**, a unos 40 m del corte. Se transcribe como MOD-NO, con la observación.
  - Nombres genéricos puestos en campo ("Puesto-1", "Cafeteria-1", "Comedor 1") → `s/d`, con la etiqueta de campo en observaciones. "Comedor Gabrileños" confirmado tal cual.
  - Errores de tipeo corregidos en las referencias ("Entreda de la Bush" → "Entrada de la Busch", "Ingeniera" → "Ingeniería", "Rafel" → "Rafael", tildes). "Sin referencia" del Hábitat → nombre del recinto.
  - Sección C (medidas, mesas, capacidad): **sin datos** (`s/d`); no es posible volver. Consecuencia: los locales dentro de edificios (MOD-007, MOD-008, MOD-009) no tendrán superficie, porque tampoco se ven en la imagen satelital.
  - Precisión GPS: el valor 4.00 no se leyó de la app → `s/d`. App: Google Maps.
- Responsable: iniciales (repositorio público), aprobado por el usuario.
- Fechas: en la tabla recibida estaban autocompletadas (una por día, del 02 al 14 de diciembre). El usuario confirmó que todo el levantamiento se hizo el **2026-12-02**.
- "Economia" (MOD-009) es el nombre real del local (confirmado).

- Implementado:
  - `gis/raw/levantamiento/establecimientos.csv` (13 filas) y `cobertura.csv` (11 sectores). `horarios`, `precios`, `fotografias` y `ambientes` copiados de las plantillas, sin filas todavía.
  - `gis/raw/plantillas/establecimientos.csv`: columna `sector`.
  - `gis/scripts/validar_levantamiento.py`: validación de `sector` y función `sector_por_coordenadas` (cortes del plan de recorrido).
  - Pruebas: datos ficticios con la columna nueva y 4 pruebas de sectores (15 en total).
- Probado:
  - Comprobación previa con las funciones del validador: los 13 puntos caen dentro de su predio; 12 en el sector anotado y 1 en el límite (MOD-007).
  - `python -m unittest discover -s gis/scripts/pruebas` → **15 pruebas OK**.
  - Validador sobre el levantamiento: **0 errores en los datos de establecimientos**; 13 avisos (precisión GPS sin dato) y 13 errores por falta de foto de fachada (tarea 3.5 pendiente).
- Horarios (3.4): recibidos de los 13 establecimientos y transcritos a `horarios.csv` (73 filas, un día por fila; "Lun–Vie" desplegado). Los días sin atención no llevan fila. Los 13 no atienden en vacaciones. Corrección del usuario: los horarios de MOD-005 y MOD-006 venían cruzados y se intercambiaron (MOD-005 atiende de 18:00 a 23:00). Validador: 0 errores en horarios.
- Fotografías (3.5): 13 fotos de fachada en `gis/raw/fotos_originales/` (no versionada). Revisión: 900×1600 px (una de 1316×1600), 109–331 KB, **sin EXIF** (sin GPS ni datos del dispositivo), así que no requieren reducción. `MOD_011_01.jpeg` renombrada a `MOD-011_01.jpeg`. `fotografias.csv` con 13 filas. Revisión visual: caras reconocibles en MOD-004, MOD-006, MOD-010 y MOD-011 → el usuario las difumina (opción A, sin dependencias nuevas) antes de copiarlas a `gis/raw/fotos/` (versionada).
- Nombres según los carteles de las fotos (decisión del usuario): MOD-002 "Chicken Salsa Express", MOD-003 "ABC Burger", MOD-006 "Comedor Gabrieleño" (en campo se anotó "Gabrileños"), MOD-011 "Fit Bar". El nombre anotado en campo queda en observaciones.
- Precios exhibidos en los carteles (`precios.csv`): MOD-003 "Super combo" Bs 10; MOD-006 "Almuerzo con refresco" Bs 12.
- Validador: **0 errores**; 13 avisos (precisión GPS sin dato).
- Pendiente:
  - Fotos con caras difuminadas (MOD-004, MOD-006, MOD-010, MOD-011) y copia de las 13 a `gis/raw/fotos/`.
  - ~~Horario del sábado de MOD-008: el usuario confirmó que abre los sábados, pero falta la hora (queda en observaciones).~~ Hecho en la 8.2: de 09:00 a 13:00. MOD-005 confirmado: no ofrece desayunos; su horario 18:00–23:00 se mantiene.
  - Oferta y ambientes (3.4): sin datos.
  - ~~Lista de pistas de OSM (PC) para el control cruzado.~~ Hecho: ver "Control cruzado OSM vs. levantamiento".
- Aprobación del usuario: correcciones y columna `sector` aprobadas. Commit y push a `origin/main` autorizados (`42da8b9`).

---

## Tarea 4.1 — Configurar sistemas de coordenadas (proyecto QGIS) ✅

**Fecha:** 2026-12-02 · **Equipo:** PC de escritorio (QGIS 3.44.16 'Solothurn', instalado con OSGeo4W). El usuario hizo la configuración en QGIS con guía paso a paso; el asistente revisó el `.qgs` y verificó las mediciones con PostGIS.

### Decisiones aprobadas (ADR-34)

- SRC del **proyecto**: EPSG:32720 (WGS 84 / UTM zona 20S), para digitalizar y medir en metros. Las **capas** conservan su SRC: predios en EPSG:4326; mapas base XYZ en EPSG:3857. QGIS reproyecta al vuelo (todos usan el datum WGS 84: no se requiere transformación de datum).
- Formato `.qgs` (XML) en lugar de `.qgz` (ZIP), con **rutas relativas**.

- Implementado:
  - `gis/qgis/uagrm_foodmap.qgs`:
    - SRC del proyecto `EPSG:32720`; elipsoide `EPSG:7030` (WGS 84); unidades de distancia `meters` y de área `m2`; coordenadas mostradas en metros; `Absolute=false`.
    - Capas: `predios_osm` (`../processed/predios_osm.geojson`, EPSG:4326), `Esri World Imagery` y `OpenStreetMap` (XYZ, EPSG:3857; OSM desactivada, al fondo).
    - Metadatos del proyecto: título "UAGRM FoodMap — Proyecto SIG", autor, resumen y atribución. Metadatos de la capa de predios: licencia "ODbL 1.0" y derechos "© colaboradores de OpenStreetMap".
  - `gis/qgis/uagrm_foodmap_attachments.zip`: base de estilos del proyecto. El `.qgs` la referencia como `attachment:///…_styles.db`; se versiona junto con él.
  - `gis/qgis/estilos/predios.qml`: borde rojo de 0,6 mm sin relleno; etiquetas del campo `zona` con búfer blanco.
  - Eliminado `gis/qgis/.gitkeep` (la carpeta ya tiene contenido).
  - ADR-34; README (sección "Proyecto QGIS").
- Incidencias durante la configuración:
  - El primer guardado quedó como `.qgz`, porque el desplegable "Tipo" estaba en su valor por defecto. Se volvió a guardar como `.qgs` y el usuario eliminó el `.qgz`.
  - El estilo se exportó en `gis/qgis/` y se movió a `gis/qgis/estilos/`. El `.qgs` no referencia el `.qml` (el estilo va también embebido), así que moverlo no rompe nada.
  - Los metadatos de proyecto de QGIS 3.44 no tienen sección de licencias (solo los de capa). La licencia quedó en la capa de predios y la atribución, en el resumen del proyecto.
- Revisión del `.qgs` (asistente):
  - Ninguna credencial. Fin de línea LF.
  - La cabecera registra `saveUserFull` (nombre del autor; QGIS lo escribe al guardar).
  - `ProjectGpsSettings` guarda una ruta absoluta (`D:\Workspace\…\predios_osm.geojson`) aunque las rutas sean relativas. Es un comportamiento de QGIS, solo afecta a la digitalización con GPS conectado y no impide abrir el proyecto en otro equipo.
- Probado (verificación de mediciones, CAM):
  - QGIS, herramienta Identificar sobre CAM: área elipsoidal **119 992 m²**, perímetro elipsoidal **1442 m**, área "cartesiana" **1e-05 grados²**; 1 parte, 43 vértices (42 + cierre).
  - PostGIS (`docker compose up -d db`), leyendo el GeoJSON:

    | Zona | `ST_Area` en 4326 (grados²) | UTM 32720 (m²) | Elipsoide, `geography` (m²) | Diferencia |
    |---|---|---|---|---|
    | CAM | 1,022e-05 | 119 898 | **119 992** | +95 m² (+0,079 %) |
    | MOD | 2,963e-05 | 347 430 | 347 704 | +274 m² (+0,079 %) |
    | VAL | 2,972e-05 | 348 628 | 348 905 | +277 m² (+0,079 %) |

  - Perímetros (UTM / elipsoide): CAM 1441 / 1442 m; MOD 3402 / 3404 m; VAL 2427 / 2428 m.
  - **QGIS y PostGIS coinciden** en el área elipsoidal de CAM (119 992 m²) y en su perímetro (1442 m).
  - La diferencia entre el elipsoide y UTM (+0,079 % en las tres zonas) coincide con la predicha por el factor de escala UTM en los centroides. Los centroides están a unos 15–21 km del meridiano central (−63°); con k ≈ 0,999605 la proyección reduce las áreas en 1/k² − 1 ≈ 0,079 %.
  - Errores propios corregidos:
    - El asistente predijo que el área "cartesiana" de QGIS coincidiría con la UTM de PostGIS. QGIS la calcula en el SRC **de la capa** (4326), por eso sale en grados². Esto confirma el ADR-02: medir siempre en un SRC proyectado (32720) o sobre el elipsoide.
    - Primer intento de la consulta: `to_char` con `FM` y `EEEE` no es compatible en PostgreSQL. Se corrigió el formato.
- Aprobación del usuario: plan (EPSG:32720 y `.qgs`) aprobado. Commit y push a `origin/main` autorizados (`7a5a279` y `1a34829`; este último elimina `gis/qgis/.gitkeep`, que había quedado fuera del primero).

---

## Control cruzado OSM vs. levantamiento en campo (apoyo a las tareas 3.3 y 3.6) ✅

**Fecha:** 2026-12-02 · **Equipo:** PC de escritorio (PostGIS en Docker). La lista de pistas se generó después del levantamiento, así que se usó como control en gabinete y no como guía de campo. Detalle en `docs/planning/plan_recorrido.md`, sección 5.

- Implementado:
  - `gis/raw/osm/comida_consulta.txt`: consulta Overpass por etiquetas de comida (`amenity` restaurant/cafe/fast_food/food_court/ice_cream/bar/canteen; `shop` kiosk/bakery/convenience/pastry/deli) en dos rectángulos ajustados a los predios (envolvente + ~150 m).
  - `gis/raw/osm/comida_respuesta.json`: respuesta original (66 elementos, `timestamp_osm_base` 2026-12-03T00:40:02Z; ODbL).
  - Sección 5 del plan de recorrido completada con P01–P03, el criterio de coincidencia y el resultado.
- Probado:
  - Primer intento con un rectángulo amplio (−17.79, −63.21, −17.68, −63.13): 1563 elementos (763 KB), casi todos fuera de los predios. Se reemplazó por los dos rectángulos ajustados: 66 elementos (41 KB).
  - PostGIS (tablas temporales con los 66 elementos de OSM —nodos como Point y vías cerradas como Polygon—, los 13 establecimientos de `establecimientos.csv` y los predios):
    - `ST_Intersects` con los predios: **3 elementos**. MOD: "Comedor Universitario" (food_court) y "Snack" (kiosk). CAM: "Cafecito" (restaurant).
    - Vecino más cercano a cada establecimiento de campo (`<->` y `ST_Distance` en EPSG:32720): MOD-007 coincide con "Comedor Universitario" a **4,2 m**. Para los otros 12, el elemento de OSM más cercano está a entre 89,7 y 348,3 m, siempre fuera de los predios.
    - Distancia al borde del predio (`ST_Distance` a `ST_Boundary`): Cafecito 96,7 m dentro de CAM; Snack 99,4 m dentro de MOD; Comedor Universitario 31,0 m.
    - Sector de cada pista (función `sector_por_coordenadas` del validador): P01 MOD-NO, P02 MOD-NE, P03 CAM-SO.
- Resultado:
  - **P01** confirmada (MOD-007).
  - **P02** "Snack": excluida por decisión del autor (no se toma en cuenta en el inventario).
  - **P03** "Cafecito": descartada. Según el equipo de campo, el local está fuera del Campus; el punto de OSM está unos 97 m dentro del límite de CAM (validado en la 3.1), lo que indica un error de ubicación en OSM.
  - **OSM conocía 1 de los 13 establecimientos (7,7 %).** El levantamiento en campo es la fuente de los datos.
- Aprobación del usuario: control cruzado aprobado; decisiones sobre P02 y P03 del usuario. Commit y push a `origin/main` autorizados (`8049a01`).

---

## Tarea 4.2 — Digitalizar puntos (capa de establecimientos) ✅

**Fecha:** 2026-12-02 · **Equipo:** PC de escritorio (Docker + QGIS 3.44.16). Las coordenadas vienen del GPS de campo: "digitalizar" consiste en convertir el CSV validado en una capa vectorial de puntos, cargarla en QGIS y verificarla sobre la imagen satelital.

### Decisiones aprobadas (ADR-35)

1. `s/d` → `null` en la capa (tipos correctos para QGIS y PostGIS). El usuario no lo objetó.
2. `responsable` no se incluye (dato personal; queda en el CSV de campo). `num_mesas` tampoco (el usuario lo considera irrelevante); en el CSV y en la ficha se mantiene.
3. Horarios, precios, fotografías y ambientes siguen en sus CSV; se unen por código al importar a PostGIS (5.4).
4. En principio no se mueve ningún punto. Una corrección solo se hace con evidencia, en el CSV y conservando la coordenada original.

- Implementado:
  - `gis/scripts/establecimientos_a_geojson.py` (librería estándar). Ejecuta `validar_levantamiento.validar()` y **no genera la capa si hay errores** (exit 1). Genera una FeatureCollection de `Point` en EPSG:4326 (`[lon, lat]`), con `id` = código, ordenada por código, UTF-8 y LF.
  - `gis/scripts/pruebas/test_establecimientos_a_geojson.py`: 7 pruebas con `valido_ficticio` y `errores_ficticio`. Cubren la cantidad de puntos, el orden lon/lat, los campos excluidos, los tipos y `null`, y que la capa no se genere si hay errores.
  - `gis/processed/establecimientos.geojson`: 13 puntos (MOD 11, VAL 2; restaurante 5, cafetería 4, comedor 4).
  - QGIS (realizado por el usuario): capa agregada a `uagrm_foodmap.qgs` (ruta relativa `../processed/establecimientos.geojson`), simbología **categorizada por `categoria`** y etiquetas por `codigo`. Estilo exportado a `gis/qgis/estilos/establecimientos.qml`.
  - ADR-35; README (estilos y cómo regenerar la capa).
- Probado:
  - `python -m unittest discover -s gis/scripts/pruebas` con Python 3.12.16 (imagen del backend): **22 pruebas OK** (15 del validador + 7 del conversor).
  - Conversión con los datos reales: validación con 0 errores y 13 avisos (precisión GPS sin dato); 13 establecimientos escritos.
  - PostGIS sobre la capa: 13 puntos y 13 códigos únicos, todos `ST_Point`, SRID 4326 y `ST_IsValid`. **13/13 dentro de su predio** (`ST_Covers`). Vecino más cercano: el par más próximo es MOD-002/MOD-003, a 9,1 m (locales distintos, contiguos): sin duplicados.
  - **Verificación visual en QGIS (usuario)**, sobre Esri World Imagery: MOD-006 a MOD-011, VAL-001 y VAL-002 correctos. **MOD-001 a MOD-005** (entrada de la Busch) caían en la calzada; los locales están sobre la acera, dentro del predio (confirmado por el usuario).
- Corrección de ubicación de MOD-001 a MOD-005:
  - El usuario copió en QGIS la coordenada de la acera frente a cada local, en **EPSG:32720** (el SRC del proyecto). PostGIS la transformó a EPSG:4326 (`ST_Transform`, redondeo a 6 decimales).
  - En `establecimientos.csv` solo cambiaron esas 5 filas: `latitud`/`longitud` corregidas y, en `observaciones`, la coordenada GPS de campo, la fuente (Esri World Imagery), el SRC de origen (E/N en 32720) y el desplazamiento. Git conserva además la versión anterior.

    | Código | Desplazamiento | Dentro de MOD | Distancia al borde |
    |---|---|---|---|
    | MOD-001 | 8,3 m | sí | 2,6 m |
    | MOD-002 | 3,1 m | sí | 2,5 m |
    | MOD-003 | 6,5 m | sí | 1,9 m |
    | MOD-004 | 4,0 m | sí | 1,5 m |
    | MOD-005 | 11,6 m | sí | 1,5 m |

  - Desplazamientos de 3 a 12 m, coherentes con el error de un GPS de celular. Los 5 siguen en el sector MOD-NE (el validador no da avisos de sector).
  - Capa regenerada: validación con 0 errores; 22 pruebas OK. El usuario confirmó en QGIS que los puntos ahora están sobre la acera.
- Observaciones:
  - Los 5 puntos corregidos quedan a 1,5–2,6 m del límite de MOD. Si en la 4.3 se ajusta ese límite, hay que volver a comprobar que sigan dentro.
  - La simbología conserva la categoría vacía "todos los demás valores", que agrega QGIS por defecto (oculta en el proyecto, sin elementos). No afecta.
  - `ProjectGpsSettings` del `.qgs` ahora apunta a la ruta absoluta de `establecimientos.geojson`. Es el mismo comportamiento de QGIS documentado en la 4.1.
  - Error propio: el asistente indicó al usuario un orden equivocado de los locales sobre la acera (001, 003, 002…). El orden correcto, por latitud, es 001 → 005. Se corrigió antes de aplicar los cambios.
- Aprobación del usuario: plan y decisiones aprobados; corrección de MOD-001 a MOD-005 aprobada por el usuario con evidencia visual. Commit y push a `origin/main` autorizados (`46fd98f`).

---

## Tarea 4.3 — Digitalizar polígonos (zonas y superficies de establecimientos) ✅

**Fecha:** 2026-12-02 · **Equipo:** PC de escritorio (QGIS 3.44.16 + PostGIS en Docker). Los polígonos los digitalizó el usuario en QGIS; el asistente guió, actualizó los atributos y validó.

### Decisiones aprobadas (ADR-36)

1. Imagen: **Esri World Imagery** (opción A). Se revisaron los términos. Según fuentes secundarias (wiki de OSM, blog de Esri), Esri otorga un derecho no exclusivo de usar World Imagery para *trazar elementos al crear datos vectoriales*; ese permiso se difundió para OSM, y los términos vigentes no pudieron leerse directamente. Uso académico con atribución; riesgo documentado. Se descartó la opción B (digitalizar en OSM con la cuenta del usuario).
2. Polígono solo para contornos identificables; el resto, estimado y etiquetado (ver 4 y 5).
3. Formato GeoJSON editado en QGIS (no GeoPackage), exportado con `RFC7946=YES`.
4. **Zonas = `predios_osm.geojson`, sin cambios** (MultiPolygon válido, verificado en la 3.1).
5. Cuando se vio que se habían dibujado polígonos de locales no visibles, el usuario eligió la **opción B**: conservarlos, etiquetados como estimados, con un campo `confianza`.
6. MOD-002 a MOD-005: según el usuario, cada edificio de la Busch tiene dos locales espalda con espalda. Se registró el que tiene la entrada desde el campus; el otro abre hacia la avenida y no pertenece a la U. El usuario confirmó que los polígonos tienen el tamaño correcto. **La pertenencia al predio se determina por la entrada (el punto)**; el polígono puede cruzar el límite de OSM, que en esa franja sigue el frente de los edificios.

### Correcciones de ubicación durante la tarea (misma metodología que en la 4.2)

Al revisar los locales a escala 1:500, el usuario corrigió 5 puntos más. Las coordenadas se tomaron en EPSG:32720 y PostGIS las transformó a 4326; la original de campo quedó en `observaciones`:

| Código | Desplazamiento | Dentro del predio |
|---|---|---|
| VAL-002 | 14,3 m | sí |
| VAL-001 | 15,6 m | sí |
| MOD-008 | 19,3 m | sí |
| MOD-010 | 8,4 m | sí |
| MOD-011 | 21,0 m | sí |

En total, **10 de los 13 puntos** se corrigieron sobre la imagen (entre 3 y 21 m; mediana ≈ 10 m). Solo MOD-006, MOD-007 y MOD-009 conservan la coordenada GPS de campo. Conclusión: un GPS de celular sin registro de precisión no alcanza para ubicar locales pequeños bajo árboles o junto a edificios (rebote de la señal), y la verificación sobre imagen fue necesaria. Tras cada corrección: validador con 0 errores, capa regenerada y 22 pruebas OK.

- Implementado:
  - `gis/processed/superficies_establecimientos.geojson`: 13 `MultiPolygon` (EPSG:4326, 7 decimales, RFC 7946), con los campos `codigo`, `criterio`, `confianza`, `fuente_imagen` y `observaciones`. Proceso:
    - el usuario creó una capa temporal en QGIS, dibujó y exportó con `RFC7946=YES`;
    - el asistente actualizó los atributos con un script que **comprueba que las geometrías no cambian**: agregó `confianza`, normalizó `criterio` y corrigió erratas de las observaciones.
  - `gis/qgis/estilos/superficies_establecimientos.qml`: categorizado por `criterio`; relleno sólido para el contorno visible y **relleno de líneas (rayado)** para las superficies estimadas (convención cartográfica de dato incierto).
  - `uagrm_foodmap.qgs`: capa de superficies con ruta relativa.
  - `establecimientos.csv` y `establecimientos.geojson`: las 5 correcciones de la tabla anterior.
  - Eliminado `gis/processed/superficies_establecimientos.qmd`: archivo de metadatos vacío que QGIS creó al exportar.
  - ADR-36; README (estilos, superficies y atribución de la imagen).
- Probado (PostGIS, EPSG:32720 para medir):
  - 13 polígonos válidos (`ST_IsValid`), `ST_MultiPolygon` con anillos antihorarios. Códigos únicos y todos existentes en `establecimientos`. Sin superposiciones.
  - Relación con el predio: 8 completamente dentro (`ST_Covers`); MOD-001 a 005 intersecan el predio con la entrada dentro (regla del punto 6). Ninguno queda fuera.
  - Punto de entrada: dentro de su polígono o a menos de 1 m del borde.
  - Clasificación final:

    | Criterio | Confianza | Códigos | Área |
    |---|---|---|---|
    | contorno de techo visible | alta | MOD-002 a 005, MOD-007, MOD-010, MOD-011, VAL-001, VAL-002 | ≈ 3151 m² |
    | estimado | media | MOD-001, MOD-006 | — |
    | estimado | alta | MOD-008, MOD-009 | — |
    | estimado (total) | | 4 polígonos | ≈ 363 m² |

  - Superficie total ≈ 3514 m²: MOD 3031 m², VAL 483 m². Rango por local: 21 m² (MOD-001) a 1740 m² (MOD-007). **El cálculo oficial y la tabla de infraestructura corresponden a la 4.5.**
- Incidencias:
  - En la primera exportación los 13 polígonos tenían `criterio = "contorno de techo completo"`, aunque varias observaciones decían "Tapado por los árboles". El asistente señaló la contradicción y el usuario la resolvió: opción B para los no visibles; luego reclasificó MOD-002 a 005, MOD-010 y MOD-011 como visibles (opción a: las observaciones "Tapado por los árboles" de MOD-010 y MOD-011 eran incorrectas y se reemplazaron por "Techo visible en la imagen").
  - El primer cálculo mostró MOD-002 a 005 con un 88–94 % del área fuera del límite de MOD. Se aclaró con el usuario (punto 6 de las decisiones) y quedó documentado como imprecisión del límite de OSM en la franja de la Busch.
  - `Ctrl+J` no funcionó para acercar el mapa a un objeto. Se usó el clic derecho → "Acercar al objeto espacial".
  - Riesgo de pérdida de datos: QGIS mantiene en memoria la versión anterior de la capa. Para que no sobrescriba los atributos actualizados, se recargó el proyecto en lugar de guardar ediciones.
- Aprobación del usuario: opción A (imagen), decisiones 2–4, opción B para estimados, criterio de pertenencia por entrada, confianzas y reclasificación aprobadas. Commit y push a `origin/main` autorizados (`1b1bf07`).

---

## Tarea 4.4 — Digitalizar senderos ✅

**Fecha:** 2026-12-02 · **Equipo:** PC de escritorio (PostGIS en Docker + QGIS 3.44.16).

### Análisis previo

Consulta exploratoria a Overpass (vías `highway` en los rectángulos de los predios) cruzada con los predios en PostGIS: 368 vías intersecan los predios, con **25,9 km** dentro (MOD 15,3 km; CAM 5,9 km; VAL 4,8 km), casi todas `footway` y `service`. Conclusión: OSM ya tiene la red interna y digitalizarla a mano no se justifica.

### Decisiones aprobadas (ADR-37)

1. Fuente: OpenStreetMap (ODbL), como los predios.
2. Tipos: `footway`, `pedestrian`, `path`, `steps` → `peatonal`; `service` → `vehicular interno`. Sin calles de la ciudad.
3. Recorte en el límite de cada predio.

- Implementado:
  - `gis/raw/osm/senderos_consulta.txt` y `senderos_respuesta.json`: 493 vías, `timestamp_osm_base` 2026-12-03T03:26:34Z.
  - `gis/scripts/senderos_osm.py`, en el contenedor del backend (Python 3.12 + psycopg, credenciales `POSTGRES_*`). Carga las vías y los predios en tablas temporales; luego `ST_Intersects` → `ST_Intersection` → `ST_Dump` → `ST_Length(ST_Transform(…, 32720))` → `ST_AsGeoJSON(…, 7)`. Descarta tramos de menos de 1 m, verifica `ST_IsValid` y hace `rollback`: no deja nada en la base.
  - `gis/processed/senderos_osm.geojson`: **349 tramos `LineString`** (EPSG:4326), con `zona`, `tipo`, `highway`, `superficie`, `nombre`, `osm_id`, `osm_parte`, `osm_version`, `osm_fecha_edicion`, `longitud_m`, `fuente`, `fecha_descarga`, `licencia` y `atribucion`. Id `ZONA-osm_id-parte`.
  - QGIS (usuario): capa agregada al proyecto y estilo categorizado por `tipo` (`gis/qgis/estilos/senderos.qml`). El `.qgs` con la capa todavía no se había guardado al hacer el commit de esta tarea; se versiona en el siguiente.
  - ADR-37; README (cómo regenerar la capa y atribución).
- Probado:
  - Ejecución del script: 493 vías leídas; 349 tramos (2 restos de menos de 1 m descartados).

    | Zona | Peatonal | Vehicular interno | Total |
    |---|---|---|---|
    | MOD | 166 tramos · 10 379 m | 56 tramos · 4885 m | 15 264 m |
    | CAM | 88 tramos · 4605 m | 15 tramos · 1247 m | 5852 m |
    | VAL | 2 tramos · 422 m | 22 tramos · 4381 m | 4804 m |
    | **Total** | **256 · 15 407 m** | **93 · 10 513 m** | **25 920 m** |

  - Coincide con la exploración previa (25 921 m): la diferencia son los 2 restos descartados y el redondeo.
  - Validación independiente del archivo en PostGIS: 349 ids únicos, todos `ST_LineString` válidos y simples (`ST_IsSimple`), SRID 4326. Longitudes de 1,1 a 753,8 m; diferencia máxima entre `longitud_m` y el recálculo: 0,05 m.
  - Dentro de su predio: 348 exactos (`ST_Covers`); 1 sobresale 5 mm por el redondeo a 7 decimales (despreciable).
  - Revisión visual por muestreo en QGIS (usuario):
    - la **Facultad del Hábitat** no tiene senderos peatonales (solo 1 tramo vehicular interno de 60 m);
    - **VAL** tiene solo 2 peatonales (352 m por el borde sur y este, y 70 m cerca de VAL-001).

    El usuario confirmó que **en la realidad no hay caminos peatonales marcados** en esos recintos: se circula por las vías internas (opción a). También confirmó que el camino del borde de VAL existe. La capa refleja la realidad; no hay datos faltantes.
  - Errores propios corregidos durante el análisis: un archivo SQL generado sin UTF-8 explícito falló por los nombres con tilde ("invalid byte sequence"). Se corrigió escribiendo en UTF-8.
- Aprobación del usuario: plan y decisiones 1–3 aprobados; revisión visual conforme. Commit y push a `origin/main` autorizados (`1ce66ef`). El `.qgs` con la capa de senderos se versionó en el commit de la 4.5.

---

## Tarea 4.5 — Calcular superficies ✅

**Fecha:** 2026-12-02 · **Equipo:** PC de escritorio (PostGIS en Docker + QGIS 3.44.16).

### Alcance y decisiones (ADR-38)

- La **tabla de infraestructura** y la **clasificación de ambientes** son de la tarea **8.4**. La 4.5 calcula las superficies que la alimentan.
- Decisión 1: resultados en **CSV derivados**, sin campos de área en las capas fuente.
- Decisión 2: las 4 superficies estimadas entran en los totales, pero siempre separadas de las visibles.

- Implementado:
  - `gis/scripts/calcular_superficies.py`: en el contenedor del backend (Python 3.12 + psycopg), con tablas temporales. Calcula `ST_Area` y `ST_Perimeter` sobre `ST_Transform(…, 32720)`. Como **control**, también calcula `ST_Area(geography)` y se detiene si la diferencia elipsoide/UTM no está entre 0 y 0,2 %. Comprueba que cada polígono tenga su establecimiento y que las geometrías sean válidas.
  - `gis/processed/superficies_zonas.csv`: zona, parte (con el nombre de OSM), área en m² y en ha, y perímetro. MOD lleva además una fila `total`.
  - `gis/processed/superficies_establecimientos.csv`: código, nombre, zona, categoría, criterio, confianza, área en m² y perímetro.
  - QGIS (usuario): campo virtual `area_utm_m2` = `round(area(transform($geometry, 'EPSG:4326', 'EPSG:32720')), 1)` en la capa de superficies. Vive solo en el `.qgs`; el GeoJSON no cambia.
  - ADR-38; README (cómo volver a calcular).
- Probado:
  - Ejecución: exit 0. **Control elipsoide vs UTM: +0,079 % en todos los polígonos** (zonas y locales), el valor que predice el factor de escala UTM.
  - Zonas:

    | Zona | Parte | Área | Perímetro |
    |---|---|---|---|
    | CAM | Campus Universitario | 119 897,7 m² (11,99 ha) | 1441,4 m |
    | MOD | Ciudadela Universitaria | 335 290,6 m² (33,53 ha) | 2941,1 m |
    | MOD | Fac. Ciencias del Hábitat | 12 139,1 m² (1,21 ha) | 461,2 m |
    | MOD | total | 347 429,7 m² (34,74 ha) | 3402,3 m |
    | VAL | UAGRM El Vallecito | 348 628,1 m² (34,86 ha) | 2426,8 m |

    Coinciden con los valores de las tareas 3.1 y 4.1.
  - Establecimientos: 13 superficies, de 21,3 m² (MOD-001) a 1740,4 m² (MOD-007). Total 3513,7 m²: 3150,7 m² visibles y 363,0 m² estimados.
  - Indicadores por zona:

    | Zona | Locales | Superficie (visible / estimada) | Ocupación del predio | Densidad |
    |---|---|---|---|---|
    | MOD | 11 | 3031,0 m² (2668,0 / 363,0) | 0,87 % | 0,317 locales/ha |
    | VAL | 2 | 482,7 m² (482,7 / 0) | 0,14 % | 0,057 locales/ha |
    | CAM | 0 | — | 0 % | 0 |

    Nota: la ocupación de MOD cuenta completos los polígonos de MOD-002 a 005, que cruzan levemente el límite de OSM en la franja de la Busch (ADR-36).
  - **Verificación cruzada QGIS ↔ PostGIS:** el campo virtual de QGIS coincide con el CSV en los 8 polígonos revisados por el usuario (MOD-006 261,8; MOD-007 1740,4; MOD-008 50,2; MOD-009 29,7; MOD-010 198,7; MOD-011 253,5; VAL-001 442,7; VAL-002 40,0 m²). La vista previa de MOD-001 dio 21,3 m².
  - Incidencia: el primer intento del campo virtual tenía tipo `Entero (32 bit)` y longitud 1, lo que habría truncado los decimales; se corrigió a `Decimal (doble)` antes de aceptar.
- Pendiente para la tarea 8.4: tabla de infraestructura y **clasificación de ambientes** (aún sin datos; hay que decidir cómo cubrirla).
- Aprobación del usuario: plan y decisiones 1–2 aprobados. Commit y push a `origin/main` autorizados (`a238970`).

---

## Tarea 4.6 — Clasificar establecimientos ✅

**Fecha:** 2026-12-02 · **Equipo:** PC de escritorio.

### Situación inicial

Los 13 establecimientos tenían categoría asignada en campo (restaurante 5, cafetería 4, comedor 4). Pero la lista de la ficha era **preliminar** y solo tenía nombres, sin un criterio para distinguir, por ejemplo, un comedor de un restaurante.

### Decisiones aprobadas (ADR-39)

- **Criterios por categoría** (ficha, sección 1.7, ahora definitiva):
  - comedor: almuerzo de mediodía con mesas;
  - cafetería: bebidas, snacks o repostería, con horario extendido;
  - restaurante: platos de un rubro o a la carta, local con nombre propio;
  - kiosco: local pequeño con productos envasados;
  - puesto: sin local fijo, no se registra.
- Revisión de los 13 con la evidencia disponible (nombre, horario, superficie, foto y precios). 11 encajan. Dos casos dudosos los resolvió el usuario:
  - **MOD-001**: restaurante → **cafetería** (en campo, "Puesto-1"; 21,3 m²; 11:30–14:00).
  - **VAL-002**: comedor → **cafetería** (40,0 m²; 07:00–20:00, el mismo horario que las cafeterías MOD-010 y MOD-011).

- Implementado:
  - `establecimientos.csv`: categoría de MOD-001 y VAL-002 cambiada; en `observaciones` queda la categoría de campo y el motivo.
  - Regenerados con los scripts: `establecimientos.geojson` (validación con 0 errores) y `superficies_establecimientos.csv` (exit 0; control elipsoide +0,079 %). Solo cambiaron esas 2 filas.
  - Ficha, sección 1.7: categorías definitivas con su criterio. ADR-39.
  - QGIS: sin cambios en el estilo (no aparecen categorías nuevas; la simbología por `categoria` ya existía desde la 4.2).
- Probado:
  - 22 pruebas OK.
  - Clasificación final:

    | Zona | Cafetería | Comedor | Restaurante | Total |
    |---|---|---|---|---|
    | MOD | 5 | 2 | 4 | 11 |
    | VAL | 1 | 1 | 0 | 2 |
    | CAM | 0 | 0 | 0 | 0 |
    | **Total** | **6** | **3** | **4** | **13** |

  - Superficie por categoría (EPSG:32720): comedor 2444,9 m² (incluye el Comedor Universitario, 1740,4 m²); cafetería 593,4 m²; restaurante 475,4 m².
  - `kiosco` y `puesto` quedan sin establecimientos.
- Incidencia: una ejecución de `calcular_superficies.py` terminó con `BrokenPipeError` porque el asistente cortó su salida con `| head -1`. Los CSV ya estaban escritos; se volvió a ejecutar sin cortar la salida (exit 0).
- Aprobación del usuario: criterios y reclasificaciones aprobados. Commit y push a `origin/main` autorizados (`7922768`).

---

## Tarea 4.7 — Exportar archivos GeoJSON ✅

**Fecha:** 2026-12-03 · **Equipo:** PC de escritorio (PostGIS en Docker).

### Decisiones aprobadas (ADR-40)

1. Nombres finales: `zonas`, `establecimientos`, `superficies` y `senderos` (`.geojson`). El origen queda en los atributos y en el manifiesto.
2. Atributos sin cambios: el esquema definitivo es de la tarea 5.1.
3. El `estado` de las zonas pasa de `preliminar` a `validado`, con un campo `validacion` que indica las tareas (3.1 y 4.3).
4. No se agregan áreas: se calculan en PostGIS cuando se necesitan (ADR-38).

- Implementado:
  - `gis/scripts/exportar_geojson.py`, en el contenedor del backend (Python 3.12 + psycopg). Valida en dos niveles y **solo escribe si no hay errores**:
    - estructura en Python: FeatureCollection sin `crs`, tipo de geometría esperado, coordenadas en rango, anillos cerrados y orientados según RFC 7946 (exterior antihorario, huecos horarios), ids únicos, campos obligatorios y referencias entre capas;
    - PostGIS: `ST_IsValid`, no vacías; establecimientos dentro de su zona (`ST_Covers`); superficies que intersecan su zona (ADR-36); senderos dentro de su zona con tolerancia de 5 cm.

    Deja en la raíz solo `type` y `features` (quita el `name` que agrega QGIS).
  - `gis/geojson/`: `zonas.geojson` (3 MultiPolygon), `establecimientos.geojson` (13 Point), `superficies.geojson` (13 MultiPolygon), `senderos.geojson` (349 LineString) y `README.md` (manifiesto: geometría, cantidad, descripción, fuente, licencia y campos de cada capa). Eliminado `gis/geojson/.gitkeep`.
  - ADR-40; README (comando de exportación y estado del proyecto).
- Probado:
  - Exportación real: validación de estructura sin errores; PostGIS: 3 + 13 + 13 + 349 geometrías válidas; 4 capas y manifiesto escritos (exit 0).
  - Comparación: las features de establecimientos, superficies y senderos son **idénticas** a las de `gis/processed/`. Las 3 zonas tienen `estado = validado`. UTF-8 y LF.
  - **Pruebas negativas** (copias temporales con errores puestos a propósito, borradas después):
    - **A**, estructura: anillo de superficie invertido y código de establecimiento repetido. Detectó los 3 errores (incluida la superficie que quedó sin establecimiento) y no exportó (exit 1).
    - **B**, PostGIS: VAL-001 movido unos 1000 m al oeste, con coordenadas aún en rango. Detectó "fuera de su zona" y no exportó (exit 1).
- **Fase 4 completada:** puntos (13), líneas (349 tramos) y polígonos (3 zonas + 13 superficies) en `gis/geojson/`, listos para la importación de la tarea 5.4.
- Aprobación del usuario: plan y decisiones 1–4 aprobados. Commit y push a `origin/main` autorizados (`8a44f3f`).

---

## Tarea 5.1 — Implementar modelos ✅ (validada en la PC el 2026-12-03)

**Fecha:** 2026-12-03 · **Equipo:** laptop del trabajo (sin Docker ni GDAL: solo se escribe el código).

### Decisiones aprobadas (ADR-41 a ADR-44)

1. `s/d` se guarda como `NULL` (números, fechas, booleanos) o texto vacío; `si`/`no` como booleano que admite vacío.
2. No se guardan medidas derivadas (`longitud_m` de senderos, `partes` de zonas, áreas): se calculan en EPSG:32720.
3. `Categoria` es una tabla (código, nombre, criterio y orden), como en el ER.
4. La superficie y sus atributos (`superficie_criterio`, `_confianza`, `_fuente_imagen`, `_observaciones`) van dentro de `Establecimiento`.
5. `Fotografia` con `ImageField` y Pillow 13.0.0 (`MEDIA_ROOT` y `MEDIA_URL` ya estaban en `settings.py` desde la tarea 2.5).
6. Validaciones en `Establecimiento.clean()`: prefijo del código y del sector igual a la zona, y la zona cubre la ubicación (`covers`). La superficie no se comprueba contra la zona (ADR-36).
7. Nombres de modelos y campos en español; las apps conservan su nombre en inglés.
8. No se guardan `responsable` ni `num_mesas` (ADR-35).

Ajuste al implementar: en `fotografias.csv`, `descripcion` empieza con `fachada`, `interior` u `otro` y puede seguir un detalle (ficha, sección 1.11). En el modelo se separa en `tipo` (lista) y `descripcion` (detalle opcional).

### Modelos

| App | Modelo | Campos destacados |
|---|---|---|
| `zones` | `ZonaUniversitaria` | `codigo` (MOD/CAM/VAL, único), `nombre`, `geom` MultiPolygon 4326, origen OSM (`fuentes_osm` JSON, `fuente`, `fecha_descarga`, `licencia`, `atribucion`), `estado`, `validacion`. |
| `zones` | `Sendero` | `zona` (FK, PROTECT), `geom` LineString 4326, `tipo`, `highway`, `superficie`, `nombre`, `osm_id` + `osm_parte` (únicos juntos), `osm_version`, `osm_fecha_edicion`, licencia. |
| `establishments` | `Categoria` | `codigo` (slug único), `nombre`, `criterio`, `orden`. |
| `establishments` | `Establecimiento` | `codigo` (`^(MOD\|CAM\|VAL)-\d{3}$`, validador y `CHECK`), `zona` y `categoria` (FK, PROTECT), `sector` (11 sectores), `ubicacion` Point 4326, `superficie` MultiPolygon 4326 opcional, atributos de la ficha. |
| `establishments` | `Horario` | `dia` (1 = lunes … 7 = domingo), `hora_apertura`, `hora_cierre`; `CHECK` cierre > apertura; franja única. |
| `establishments` | `PrecioReferencial` | `producto`, `precio_bs` (`CHECK` > 0), `fecha_consulta`. |
| `establishments` | `Fotografia` | `imagen` (`ImageField`, `fotos/`), `tipo`, `descripcion`, `fecha`. |
| `establishments` | `Ambiente` | `numero` (único por establecimiento), `tipo`, `largo_m`, `ancho_m`, `observaciones`. |

- Implementado:
  - `backend/apps/zones/models.py` y `backend/apps/establishments/models.py`.
  - `backend/requirements.txt`: `Pillow==13.0.0`.
  - `docs/ARCHITECTURE.md`: sección 3 con el modelo definitivo y ADR-41 a ADR-44.
  - Sin cambios en el Admin (5.3), sin archivos de migración (5.2) y sin importación (5.4).
- Probado (en la laptop):
  - `py_compile` de los dos `models.py`: sin errores.
  - Correspondencia de campos (lectura estática del código con `ast`, sin importar Django): los 65 campos de las 4 capas de `gis/geojson/` y de los 4 CSV con columnas tienen destino en un modelo, salvo los 2 derivados excluidos a propósito (`partes`, `longitud_m`). 0 campos sin destino.
  - Datos reales contra el esquema: todos los textos caben en su `max_length` (el más justo: `codigo` y `sector`, 7/7); los valores de `tipo`, `estado`, `confianza`, `estado_validacion` y `categoria` están en sus listas; los 73 horarios cumplen cierre > apertura y no repiten franja.
  - Pillow 13.0.0: tiene rueda `cp312` para `manylinux_2_28_x86_64` (descargada con `pip download` y borrada).
  - `manage.py check`: **falla en la laptop** con `Could not find the GDAL library`, igual que en la tarea 2.5. No es un error del código.
- Validación en la PC con Docker (2026-12-03):
  - `docker compose build backend`: imagen reconstruida; `Successfully installed … Pillow-13.0.0` (rueda `cp312-manylinux_2_28_x86_64`). En el contenedor, `PIL.__version__` → 13.0.0.
  - `python manage.py check --database default` → `System check identified no issues (0 silenced).`
  - `python manage.py makemigrations --dry-run` (exit 0): `zones/0001_initial` (ZonaUniversitaria, Sendero) y `establishments/0001_initial` (Categoria, Establecimiento, Ambiente, Fotografia, Horario, PrecioReferencial): **8 modelos**. Restricciones:
    - `establecimiento_codigo_formato`, `ambiente_numero_unico`, `horario_cierre_posterior`, `horario_franja_unica` y `precio_positivo`, como operaciones aparte;
    - `sendero_osm_unico`, dentro del `CreateModel` de `Sendero`. Es el mismo efecto: Django la deja dentro porque `Sendero` no depende de otra app.

    En total, 6.
  - `-v 3`, campos geométricos: `ZonaUniversitaria.geom` MultiPolygon, `Sendero.geom` LineString, `Establecimiento.ubicacion` Point y `Establecimiento.superficie` MultiPolygon (null); **todos `srid=4326`**.
  - No se escribió ningún archivo de migración (las carpetas `migrations/` solo tienen `__init__.py`): eso es de la tarea 5.2.
  - Las pruebas de `clean()` y de las restricciones necesitan las tablas: se ejecutan después de la 5.2 (junto con las de la 5.3).
- Aprobación del usuario: validación de la 5.1 en la PC realizada. Commit y push a `origin/main` autorizados (`61f7182`).

---

## Tarea 5.3 — Configurar Django Admin ✅ (validada en la PC el 2026-12-03)

**Fecha:** 2026-12-03 · **Equipo:** laptop del trabajo (sin Docker ni GDAL: solo se escribe el código).

### Decisiones aprobadas (ADR-45)

1. Mapa del Admin centrado en la UAGRM (lat −17.775, lon −63.195, zoom 15). El widget de GeoDjango (OSMWidget, OpenLayers) dibuja en EPSG:3857 y guarda en EPSG:4326.
2. Área (zonas y superficies) y longitud (senderos) calculadas en cada consulta con `Area`/`Length` sobre `Transform(…, 32720)`, de solo lectura y sin guardarse (ADR-43). Adelanta en parte la 5.7, con aprobación del usuario.
3. Las zonas se pueden editar; la sección del límite avisa que la geometría viene de OSM y que un cambio se anota en `validacion`.
4. Fotos servidas en desarrollo con `static(MEDIA_URL, …)`, que solo actúa con `DEBUG=True`.
5. Las reglas de `Establecimiento.clean()` (tarea 5.1) se aplican solas al guardar desde el Admin.
6. Sin dependencias nuevas (OpenLayers se carga desde el CDN que usa Django).

### Qué muestra el Admin

| Pantalla | Listado | Ficha |
|---|---|---|
| Zonas universitarias | código, nombre, estado, área (m²), n.º de establecimientos y de senderos | mapa del límite + área; origen OSM plegado |
| Senderos | nombre o tipo, zona, tipo, `highway`, ID de OSM, longitud (m); filtros por zona, tipo y `highway`; búsqueda por nombre o ID exacto; 50 por página | mapa del trazado + longitud; origen OSM plegado |
| Categorías | nombre, código, orden (editable en el listado), n.º de establecimientos | — |
| Establecimientos | código, nombre, categoría, zona, sector, estado, superficie (m²); filtros por zona, categoría, sector y estado; búsqueda por código, nombre o referencia | secciones Identificación, Ubicación (mapa del punto), Superficie (mapa del polígono + área + atributos), Datos del levantamiento (plegada) y Validación; tablas de horarios, precios, fotografías (con miniatura) y ambientes |

Horarios, precios, fotografías y ambientes no tienen pantalla propia.

- Implementado:
  - `backend/apps/zones/admin.py` y `backend/apps/establishments/admin.py`.
  - `backend/config/urls.py`: encabezados del sitio y ruta de media en desarrollo.
  - Pruebas automáticas (19 métodos: 5 en zones y 14 en establishments, algunos con `subTest`; datos `[FICTICIO]` en la base de prueba temporal):
    - `apps/zones/tests.py`: páginas de listado, alta y edición (200); mapa centrado en la UAGRM; área y longitud del Admin iguales a `ST_Area`/`ST_Length` en 32720 ejecutados en SQL directo; búsqueda de senderos con texto.
    - `apps/establishments/tests.py`: páginas del Admin (200); la ficha incluye las 4 tablas asociadas; esas tablas no tienen pantalla propia (404); superficie igual a `ST_Area` en 32720; búsqueda por nombre. Además, las pruebas pendientes de la 5.1: `clean()` rechaza código de otra zona, código mal formado, sector de otra zona y ubicación fuera de la zona; la base rechaza cierre ≤ apertura, franja repetida, precio ≤ 0 y código mal formado aunque no se pase por `clean()`.
- Probado (en la laptop):
  - `py_compile` de los 5 archivos: sin errores.
  - Revisión estática con `ast`: los 103 nombres usados en `list_display`, `list_filter`, `search_fields`, `fieldsets`, etc. existen en su modelo o son métodos del Admin; todos los campos de zonas, senderos y establecimientos aparecen en algún `fieldset`. 0 problemas.
  - **No ejecutado:** `manage.py check` y `manage.py test` (necesitan GDAL y PostGIS).
- Validación automática en la PC (2026-12-03, después de la 5.2):
  - `manage.py check`: 0 issues (tarea 5.1).
  - `manage.py test -v 2`: **24 pruebas OK** en 2,8 s:
    - 14 de `establishments`: Admin, reglas de `clean()` y restricciones de la base;
    - 5 de `zones`: Admin, mapa centrado y medidas que coinciden con `ST_Area`/`ST_Length` en EPSG:32720;
    - 5 del endpoint de estado.
- **Revisión manual en el navegador (usuario, con un superusuario creado por él):**
  - **Problema encontrado:** el mapa del Admin mostraba las teselas de OSM bloqueadas (403 "Access blocked… tile usage policy").
    - Diagnóstico: el Admin respondía con `Referrer-Policy: same-origin` (valor por defecto del `SecurityMiddleware` de Django), así que el navegador no enviaba `Referer` a `tile.openstreetmap.org`, y OSM exige que las aplicaciones web se identifiquen. El frontend (Leaflet, misma URL de teselas, sin esa cabecera: el navegador envía el origen) sí cargaba. Con curl no se pudo reproducir: OSM usa señales del navegador real.
    - Corrección aprobada (ADR-48): `SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"` en `settings.py`, que envía solo el origen, sin ruta. Prueba nueva `PoliticaDeReferrerTests` (verifica la cabecera). Tras reiniciar: cabecera correcta, **25 pruebas OK** y, con Ctrl+F5, el usuario confirmó que el mapa carga.
  - Datos `[FICTICIO]`, creados para la revisión y borrados al terminar:
    - **Mapa centrado en la UAGRM** ✅ (la etiqueta "Universidad Autónoma Gabriel René Moreno" en el centro).
    - **Polígono** (zona de prueba): guardado; el Admin muestra 1182 m² y PostGIS da `ST_Area(ST_Transform(geom, 32720))` = 1182,3 m², `ST_IsValid` verdadero, SRID 4326. Al guardar sin "Fuente", "Licencia" y "Atribución", el formulario los marcó como requeridos y no guardó.
    - **Punto fuera de la zona**: el Admin no guardó y mostró "La ubicación queda fuera de la zona VAL." (`clean()` con `covers`) ✅.
    - **Punto dentro de la zona y superficie**: guardado; `ST_Covers` verdadero. La superficie (1310 m², igual en el Admin y en PostGIS) es mayor que la zona y queda fuera de ella. Se permite a propósito: la pertenencia se decide por la entrada (ADR-36).
    - **Foto**: subida como `ImageField` a `backend/media/fotos/` (ignorada por Git); **miniatura visible** en la ficha del establecimiento ✅.
  - Limpieza: el usuario borró el establecimiento, la zona y la categoría (registro del Admin: 3 altas y 3 bajas; la base quedó con 0 filas). El archivo de la foto **quedó en el disco**, porque Django no borra archivos al borrar el registro; el asistente lo eliminó.
  - `PROTECT`/`CASCADE`: la captura del intento de borrar la zona no llegó, y Django no registra los borrados rechazados. Se verificó en `manage.py shell`, dentro de una transacción revertida: borrar la zona o la categoría con un establecimiento → `ProtectedError` (protege a VAL-999); borrar el establecimiento → `CASCADE` de 2 registros (establecimiento + horario); después, la zona y la categoría se borran. Base en 0 al terminar.
- Observación: los títulos de las apps en el Admin aparecen en inglés ("ESTABLISHMENTS", "ZONES"); se pueden traducir con `verbose_name` en cada `apps.py` (cambio cosmético, no aplicado).
- Aprobación del usuario: corrección de la política de Referer aprobada; revisión manual realizada. Commit y push a `origin/main` autorizados (`adfa261`, junto con la 5.2).

---

## Tarea 5.2 — Ejecutar migraciones ✅

**Fecha:** 2026-12-03 · **Equipo:** PC de escritorio (PostGIS en Docker).

### Decisiones aprobadas

1. Nombres por defecto (`0001_initial`).
2. Probar que las migraciones se pueden revertir antes de cargar datos (la base no tenía filas en las tablas nuevas).

- Implementado:
  - `manage.py makemigrations` escribió `apps/zones/migrations/0001_initial.py` (ZonaUniversitaria y Sendero, con `sendero_osm_unico` dentro del `CreateModel`) y `apps/establishments/migrations/0001_initial.py` (6 modelos y 5 restricciones; depende de `zones.0001_initial`). Ambos con LF.
  - `manage.py migrate`: `Applying zones.0001_initial... OK`, `Applying establishments.0001_initial... OK`.
- Probado:
  - `sqlmigrate`, revisado antes de aplicar:
    - columnas `geometry(MULTIPOLYGON,4326)`, `geometry(LINESTRING,4326)` y `geometry(POINT,4326)`;
    - 4 índices `USING GIST`;
    - los `CHECK` (`codigo ~ '^(MOD|CAM|VAL)-[0-9]{3}$'`, `hora_cierre > hora_apertura`, `precio_bs > 0`) y los `UNIQUE`;
    - las claves foráneas, `DEFERRABLE INITIALLY DEFERRED` y **sin `ON DELETE`**: `PROTECT` y `CASCADE` los aplica Django en el ORM, no PostgreSQL.
  - `showmigrations`: `[X] 0001_initial` en `zones` y en `establishments`; `makemigrations --check --dry-run` → `No changes detected`.
  - En la base (psql):
    - 8 tablas;
    - `geometry_columns` registra 4 columnas en SRID 4326 y 2 dimensiones (`zonauniversitaria.geom` MULTIPOLYGON, `sendero.geom` LINESTRING, `establecimiento.ubicacion` POINT, `establecimiento.superficie` MULTIPOLYGON);
    - `pg_indexes`: 4 índices GiST;
    - `pg_constraint`: las 6 restricciones de los modelos (3 `u`, 3 `c`).
  - **Reversión:** con 0 filas en las tablas nuevas, `migrate establishments zero` y `migrate zones zero` dejaron 0 tablas y 0 entradas en `geometry_columns`. `migrate` las recreó: 8 tablas, 4 columnas geométricas y 4 índices GiST.
  - `manage.py test -v 2`: **24 pruebas OK**. Valida las reglas y restricciones de la 5.1 y la parte automática de la 5.3.
- Aprobación del usuario: plan y decisiones 1–2 aprobados. Commit y push a `origin/main` autorizados (`adfa261`).

---

## Tarea 5.4 — Importar información geográfica ✅ (fotografías pendientes)

**Fecha:** 2026-12-03 · **Equipo:** PC de escritorio (Docker).

### Decisiones aprobadas (ADR-49)

1. Comando `python manage.py importar_gis` en la app `establishments`.
2. Al repetirlo, **actualiza** por clave natural (`codigo`, `osm_id` + `osm_parte`, etc.) y no borra y recarga: los identificadores internos no cambian y no se pierden correcciones hechas en el Admin. Nada se borra; lo que está en la base y no en los archivos solo se informa.
3. **Fotografías fuera por ahora**: el comando las importa desde `gis/raw/fotos/` cuando esa carpeta exista con las fotos reducidas y sin rostros (las 4 por difuminar están en la laptop).
4. Categorías como *fixture* de Django (`fixtures/categorias.json`, criterios de la ficha, sección 1.7).

- Implementado:
  - `backend/apps/establishments/fixtures/categorias.json`: las 5 categorías con su nombre, criterio y orden.
  - `backend/apps/establishments/management/commands/importar_gis.py`:
    - todo en una transacción;
    - cada registro pasa por `full_clean()` (las reglas del Admin: punto dentro de la zona, prefijos de código y sector, restricciones);
    - `s/d` → `NULL` o texto vacío según el campo;
    - el día en texto (sin tildes) pasa a número;
    - la superficie se une al establecimiento por código;
    - la foto `fachada (detalle)` se separa en `tipo` y `descripcion`;
    - los campos derivados (`partes`, `longitud_m`) no se importan;
    - opciones `--origen` (carpeta `gis/`, montada con `-v ./gis:/gis`) y `--simular` (revierte al final y no copia archivos).
  - `backend/apps/establishments/test_importacion.py` y `datos_prueba/gis_ficticio/` (datos `[FICTICIO]`: 1 zona, 1 sendero, 1 establecimiento con superficie, 2 horarios, 1 precio, 1 ambiente y 1 foto). Son 6 pruebas: importa todo, traduce los campos, se puede repetir sin duplicar (mismos ids), `--simular` no cambia la base, un error revierte todo (incluidas las categorías y la zona ya cargadas) y las fotos se importan si existe la carpeta (imagen generada con Pillow y `MEDIA_ROOT` temporal).
  - ADR-49; README (comando de importación).
- Probado:
  - `--simular` con los datos reales: 444 registros validados (5 categorías, 3 zonas, 349 senderos, 13 establecimientos, 73 horarios, 2 precios), las 13 fotos omitidas con aviso; base en 0 filas después.
  - `manage.py test`: **31 pruebas OK** (25 anteriores + 6 nuevas). Las pruebas no dejan archivos en `backend/media/`.
  - Importación real: exit 0; las mismas cantidades, todas creadas.
  - **Verificación en PostGIS contra los archivos de origen:**
    - conteos 5 / 3 / 349 / 13 (13 con superficie) / 73 / 2;
    - **`ST_IsValid`: 0 geometrías inválidas** en zonas, senderos, ubicaciones y superficies;
    - 0 establecimientos fuera de su zona (`ST_Covers`);
    - áreas en EPSG:32720 de las 3 zonas y las 13 superficies iguales a los CSV de la 4.5 (diferencia 0,0 m²);
    - longitudes de los 349 senderos iguales a `longitud_m` de la 4.4 (diferencia máxima 0,05 m, por el redondeo del archivo; total 25 919,8 m).
  - Repetición con los datos reales: 0 creados y todos actualizados; ids de los establecimientos iguales (16–28). No empiezan en 1 porque PostgreSQL no reutiliza números de secuencia: los consumieron los datos de prueba del Admin y la simulación.
- Pendiente: **13 fotografías**. Cuando estén en `gis/raw/fotos/` (con MOD-004, MOD-006, MOD-010 y MOD-011 difuminadas), se vuelve a ejecutar `importar_gis`: solo agrega las fotos.
- Aprobación del usuario: plan y decisiones 1–4 aprobados. Commit y push a `origin/main` autorizados (`d7b53ac`).

---

## Tarea 5.5 — Implementar API REST ✅

**Fecha:** 2026-12-03 · **Equipo:** PC de escritorio (Docker).

### Decisiones aprobadas (ADR-50)

1. Dependencias nuevas, verificadas en PyPI:
   - `djangorestframework-gis==1.3.0`: Django ≥ 4.2, DRF ≥ 3.12 y < 3.19, Python 3.10–3.13;
   - `django-filter==26.2`: requerida por la anterior; Django ≥ 5.2, Python ≥ 3.11.

   Ambas compatibles con Django 5.2.19, DRF 3.18.3 y Python 3.12.
2. API de **solo lectura**: los datos se editan en el Admin.
3. **Códigos en las URL** (`/api/zonas/MOD/`, `/api/establecimientos/MOD-007/`).
4. Nombres de propiedades compatibles con el frontend actual (`zona` y `categoria` como códigos; `codigo`, `tipo` y `confianza`).
5. Sin paginación (la capa más grande, senderos, tiene 349 elementos).

### Endpoints

| Endpoint | Respuesta |
|---|---|
| `/api/zonas/` y `/api/zonas/{codigo}/` | FeatureCollection / Feature MultiPolygon: `zona`, `nombre`, `area_m2`, `estado`, `fuente`, `licencia`, `atribucion` |
| `/api/senderos/` | 349 LineString (id numérico): `zona`, `tipo`, `highway`, `superficie`, `nombre`, `longitud_m`, `osm_id`, `osm_parte`, `licencia`, `atribucion` |
| `/api/establecimientos/` | Puntos para el mapa: `codigo`, `nombre`, `categoria`, `zona`, `sector` |
| `/api/establecimientos/{codigo}/` | Ficha: todos los atributos, `categoria_nombre`, `zona_nombre`, `superficie_m2`, `horarios[]` (con `dia_nombre`, `HH:MM`), `precios[]` (números) y `fotografias[]` (URL) |
| `/api/superficies/` | MultiPolygon: `codigo`, `criterio`, `confianza`, `area_m2` |
| `/api/categorias/` | Lista: `codigo`, `nombre`, `criterio`, `orden` |

- Implementado:
  - `requirements.txt` (2 dependencias); `settings.py`:
    - `rest_framework_gis` en `INSTALLED_APPS`;
    - `REST_FRAMEWORK`: `COERCE_DECIMAL_TO_STRING = False`, sin paginación.
  - `apps/zones/serializers.py` y `views.py`; `apps/establishments/serializers.py` y `views.py` (`GeoFeatureModelSerializer` y `ReadOnlyModelViewSet`).
  - Medidas anotadas en la consulta con `Area`/`Length` sobre `Transform(…, 32720)`: PostGIS las calcula en cada petición (ADR-38).
  - Geometrías con `GeometryField(precision=7)`.
  - `config/urls.py`: `DefaultRouter` en `/api/`; la raíz lista los endpoints.
  - `apps/establishments/test_api.py`: 11 pruebas con los datos `[FICTICIO]` de la 5.4.
  - ADR-50; README (endpoints).
- Problemas encontrados y corregidos:
  - `/api/zonas/` respondía **500** (`KeyError: 'codigo'`). Además, en establecimientos y superficies la propiedad `codigo` **desaparecía**: `djangorestframework-gis` saca de `properties` el campo que usa como `id` del Feature. Solución: un campo dedicado `feature_id` (fuente `codigo`) como `id_field`. El `id` es el código y se conservan `zona` y `codigo` en las propiedades.
  - Los senderos salían sin `id`: se agregó `id` a los campos (pasa a ser el id del Feature).
  - En las pruebas, una aserción siempre verdadera (`assertIn("ODbL", "ODbL " + …)`) se reemplazó por comprobaciones reales de `licencia` y `atribucion`, y un archivo abierto sin cerrar (`open("/dev/null")`) se reemplazó por `StringIO`.
- Probado:
  - Imagen reconstruida (`Successfully installed … django-filter-26.2 djangorestframework-gis-1.3.0`); `pip check` sin conflictos; `manage.py check` con 0 issues.
  - Con los **datos reales** (curl): todos los endpoints responden 200; `/api/zonas/XXX/` → 404.
    - Tamaños: senderos 153 KB; el resto, entre 1 y 5 KB.
    - `area_m2` de las zonas: CAM 119 897,7, MOD 347 429,7 y VAL 348 628,1 (iguales a la 4.5).
    - Suma de `longitud_m` de los senderos: 25 919,8 m (igual a la 4.4).
    - Ficha de MOD-007: 1740,4 m² y 6 horarios.
    - Precio de MOD-006: `12.0` (número).
    - Coordenadas con 7 decimales.
  - `manage.py test`: **42 pruebas OK** (31 + 11), también con `-W error::ResourceWarning`. Las 11 nuevas cubren:
    - raíz;
    - zonas (id, `zona`, `area_m2` = `ST_Area` en 32720);
    - detalle y 404;
    - senderos (id, `longitud_m`, licencia y atribución);
    - lista liviana de establecimientos;
    - ficha (horarios ordenados con su nombre, precio numérico, `superficie_m2` = `ST_Area`);
    - superficies, categorías y precisión de las coordenadas;
    - solo lectura (POST y DELETE → 405);
    - CORS para el frontend.
- Pendiente: fotografías (5.4). Los filtros son de la 5.6 y las operaciones espaciales de la 5.7.
- Aprobación del usuario: plan y decisiones 1–5 aprobados. Commit y push a `origin/main` autorizados (`95d72f7`).

---

## Tarea 5.6 — Implementar filtros y búsquedas ✅

**Fecha:** 2026-12-03 · **Equipo:** PC de escritorio (Docker).

### Decisiones aprobadas (ADR-51)

1. Búsqueda sin distinguir tildes ni mayúsculas con la extensión **`unaccent`** de PostgreSQL (incluida en la imagen `postgis/postgis`; antes: disponible pero no instalada). Prueba previa: `ILIKE '%gabrieleno%'` no encontraba "Comedor Gabrieleño".
2. Varias categorías separadas por coma (`?categoria=a,b`).
3. Un código inexistente responde **400** con el motivo; una combinación válida sin resultados responde una FeatureCollection vacía.
4. `?zona=` también en senderos y superficies, y `?tipo=` en senderos.

### Filtros

| Endpoint | Parámetros |
|---|---|
| `/api/establecimientos/` | `zona` (MOD, CAM, VAL) · `categoria` (uno o varios códigos, se combinan con O) · `q` (nombre o referencia de ubicación, sin tildes ni mayúsculas). Los distintos filtros se combinan con Y |
| `/api/senderos/` | `zona` · `tipo` (`peatonal`, `vehicular interno`) |
| `/api/superficies/` | `zona` |

- Implementado:
  - `settings.py`: `django.contrib.postgres` (búsqueda `__unaccent`) y `django_filters` (formulario de filtros en la API navegable) en `INSTALLED_APPS`.
  - `apps/establishments/migrations/0002_unaccent.py`: `UnaccentExtension()` (`CREATE EXTENSION unaccent`).
  - `apps/establishments/filters.py`: `EstablecimientoFilter` (`ChoiceFilter` de zona; `ModelMultipleChoiceFilter` de categoría con `CSVWidget` y `to_field_name="codigo"`; `q` con `nombre__unaccent__icontains` O `referencia_ubicacion__unaccent__icontains`) y `SuperficieFilter`. `apps/zones/filters.py`: `SenderoFilter`.
  - Vistas con `DjangoFilterBackend` y `filterset_class`.
  - `test_api.py`: clase `FiltrosTests`, con 6 pruebas y un segundo establecimiento ficticio, "[FICTICIO] Café Ñandú".
  - ADR-51; README (ejemplos de filtros).
- Problema encontrado y corregido: `?categoria=cafeteria` respondía **500** (`ValueError: Field 'id' expected a number but got 'cafeteria'`). Con `to_field_name`, django-filter compara `field_name` con el valor del código; el `field_name` tenía que ser `categoria__codigo`, no la clave foránea `categoria`.
- Probado:
  - `manage.py check`: 0 issues. `migrate`: `Applying establishments.0002_unaccent... OK`; `unaccent` instalada (1.1); `makemigrations --check`: sin cambios.
  - Con los **datos reales**:
    - `?zona=VAL` → 2; `MOD` → 11; `CAM` → 0.
    - `?categoria=cafeteria` → 6 (igual que la 4.6); `cafeteria,comedor` → 9; `comedor` → 3.
    - `?q=gabrieleno` → MOD-006 (la ñ escrita como n); `?q=CAFE` → MOD-008; `?q=Busch` → MOD-001 a 005 (referencia); `?q=rafael` → VAL-002.
    - `?zona=MOD&categoria=cafeteria&q=cafe` → MOD-008; `?q=pizzeria-inexistente` → vacío (200).
    - `?zona=XYZ`, `?categoria=pizzeria`, `?categoria=cafeteria,pizzeria`, `senderos/?tipo=xyz` y `superficies/?zona=XYZ` → **400** "Escoja una opción válida. … no es una de las opciones disponibles."
    - `senderos/?zona=VAL` → 24; `&tipo=peatonal` → 2; `?tipo=vehicular interno` → 93 (iguales a la 4.4); `superficies/?zona=VAL` → 2.
  - `manage.py test`: **48 pruebas OK** (42 + 6), también con `-W error::ResourceWarning`. Las 6 nuevas: por zona; por una y por varias categorías; texto con `cafe`, `CAFÉ`, `nandu` y `Ñandú` (mismo resultado), búsqueda en la referencia y sin resultados; combinados; 400 en los cinco casos inválidos; senderos y superficies por zona.
- Aprobación del usuario: plan y decisiones 1–4 aprobados. Commit y push a `origin/main` autorizados.

---

## Tarea 5.7 — Implementar operaciones espaciales ✅

**Fecha:** 2026-12-03 · **Equipo:** PC de escritorio (Docker).

### Decisiones aprobadas (ADR-52)

1. Endpoints propios en `/api/analisis/` (app `apps.spatial`, módulo M05), separados de la lista de establecimientos; la respuesta es la misma FeatureCollection liviana más `distancia_m` (0,1 m).
2. **Índice GiST funcional** sobre `ST_Transform(ubicacion, 32720)` (opción a). Corrección al plan de la 5.6: el índice GiST de la columna (EPSG:4326) no sirve cuando la consulta transforma la columna a 32720; este sí.
3. Distancia en **línea recta**, no por los senderos (una distancia por red exigiría pgRouting y se acerca a la navegación, fuera de alcance).
4. `lat` y `lon` obligatorios y por nombre (GeoJSON usa lon,lat y Leaflet lat,lng); `radio` de 1 a 1000 m (el deslizador del diseño va de 50 a 1000). No se exige que el punto esté dentro de un predio.
5. Superficies por zona: se suman por la zona asignada a cada establecimiento, sin recortar con el límite del predio (ADR-36).

### Endpoints

| Endpoint | Operación en PostGIS | Tarea del frontend |
|---|---|---|
| `/api/analisis/cercanos/?lat=&lon=` | `ST_Distance` en 32720; todos ordenados por distancia, con `distancia_m` | 7.2 |
| `/api/analisis/cercanos/?lat=&lon=&radio=300` | además `ST_DWithin` en 32720 (usa el índice funcional) | 7.4 |
| `/api/analisis/mas-cercano/?lat=&lon=` | el primero por distancia, como un Feature; 404 si ninguno cumple los filtros | 7.3 |
| `/api/analisis/superficies/` | `ST_Area` del predio y `SUM(ST_Area)` de las superficies de sus establecimientos, por zona | 7.5 |

`cercanos` y `mas-cercano` aceptan los filtros de la 5.6 (`zona`, `categoria`, `q`): por ejemplo, la cafetería más cercana.

- Implementado:
  - `apps/establishments/models.py`: constante `UTM_20S` e índice `GistIndex(Transform("ubicacion", 32720), name="establecimiento_ubicacion_utm")`. Migración `0003_indice_ubicacion_utm` (`CREATE INDEX … USING gist ((ST_Transform("ubicacion", 32720)))`).
  - `apps/spatial/serializers.py`: `PuntoSerializer` y `PuntoRadioSerializer` (validan los parámetros; error → 400 con el motivo), `EstablecimientoDistanciaSerializer` y `SuperficiesZonaSerializer`.
  - `apps/spatial/views.py`: `DistanciasMixin` (anota `Transform` y `Distance`, filtra con `dwithin`, ordena por distancia y código), `CercanosView`, `MasCercanoView` y `SuperficiesPorZonaView` (`Count` y `Sum(Area(Transform(...)))`). `apps/spatial/urls.py` y ruta `api/analisis/` en `config/urls.py`.
  - `apps/spatial/tests.py`: 10 pruebas. Un segundo establecimiento ficticio se crea **exactamente 100 m al este** de VAL-001, desplazándolo en coordenadas UTM, para conocer la distancia esperada sin depender de la API.
  - ADR-52 y sección 5 de ARCHITECTURE; README (endpoints de análisis).
- Probado:
  - `migrate`: `Applying establishments.0003_indice_ubicacion_utm... OK`; `makemigrations --check`: sin cambios.
  - SQL generado por el ORM: `ST_Distance(ST_Transform("ubicacion", 32720), ST_Transform(<punto>, 32720))`; GeoDjango transforma el punto porque su SRID (4326) no coincide con el de la expresión.
  - `EXPLAIN` de la consulta del ORM con `radio=100`: **`Index Scan using establecimiento_ubicacion_utm`** con `Index Cond: st_transform(ubicacion, 32720) && st_expand(<punto>, 100)` (el planificador lo elige incluso con 13 filas).
  - Con los **datos reales**, desde la ubicación de MOD-001:
    - `cercanos`: MOD-001 0,0 m; MOD-002 32,4; MOD-003 42,7; MOD-004 92,4; MOD-005 105,9; MOD-006 306,8; MOD-008 419,9; MOD-011 461,3; MOD-010 484,8; MOD-009 514,4; MOD-007 645,5; VAL-001 9549,5; VAL-002 9656,7.
    - `radio=100` → MOD-001 a 004; `mas-cercano&categoria=cafeteria` → MOD-001 (0,0 m); `mas-cercano&zona=CAM` → 404 "Ningún establecimiento cumple los filtros."
    - Contraste con la distancia geodésica (`ST_Distance` sobre `geography`): diferencia máxima **0,040 %** (3,8 m a 9,55 km; 0,2 m a 645 m). UTM 20S es adecuado a esta escala.
    - `superficies`: MOD 347 429,7 m² de predio, 11 establecimientos, 11 con superficie, 3031,1 m²; CAM 119 897,7 m², 0, 0, 0 m²; VAL 348 628,1 m², 2, 2, 482,7 m². Las sumas coinciden con `SUM(ST_Area(ST_Transform(superficie, 32720)))` ejecutado a mano.
    - `lat=200`, `radio=0`, `radio=5000`, falta de `lon` y `zona=XYZ` → **400** con el motivo.
  - `manage.py test`: **58 pruebas OK** (48 + 10), también con `-W error::ResourceWarning`. Las 10 nuevas: orden y 100,0 m exactos; igual a `ST_Distance` en PostGIS y a menos de 0,1 % de la geodésica; filtros; radio 150 (2) y 50 (1); uso del índice en el `EXPLAIN`; más cercano (10,0 m); más cercano con categoría y 404; superficies por zona; seis parámetros inválidos → 400; solo lectura (405).
- Aprobación del usuario: plan y decisiones 1–5 aprobados (opción a en la 2). Commit y push a `origin/main` autorizados.

---

## Tarea 5.8 — Realizar pruebas de API ✅

**Fecha:** 2026-12-03 · **Equipo:** PC de escritorio (Docker).

### Decisiones aprobadas (ADR-53)

1. Pruebas de **contrato** con el frontend (`tipos.ts`). Diferencia corregida en la API: el `nombre` vacío se entrega como `null` (establecimientos y senderos). `nombre` frente a `nombre_zona` en las zonas: se ajusta el tipo del frontend en la 6.3 (hoy no se lee).
2. Cobertura con `coverage.py` 7.18.0 en `requirements-dev.txt`, instalado en la imagen de desarrollo; se informa el porcentaje sin umbral.
3. Pruebas con los **datos reales** de `gis/`, que verifican invariantes y se omiten si `gis/` no está montado.
4. Casos complementarios: 404, ficha sin superficie, fotografía con URL absoluta, API navegable en HTML y número de consultas SQL.
5. Informe `docs/tests/pruebas_api.md` (catálogo P-API-01 a 55, cobertura, tiempos y tamaños).

- Implementado:
  - `backend/requirements-dev.txt` (`-r requirements.txt` + `coverage==7.18.0`; versión verificada con `pip index versions` en el contenedor, Python 3.12.16) y `backend/.coveragerc` (mide `apps/` y `config/` sin migraciones ni pruebas). `Dockerfile`: instala `requirements-dev.txt`; imagen reconstruida.
  - `apps/zones/serializers.py`: campo `TextoONulo` (`""` → `null`), usado en `nombre` de senderos y de establecimientos (lista, ficha y análisis, que heredan del serializador de lista).
  - `apps/establishments/views.py`: `prefetch_related` de horarios, precios y fotografías solo en la ficha.
  - `apps/establishments/test_contrato.py` (13 pruebas) y `config/test_datos_reales.py` (9 pruebas).
  - `docs/tests/pruebas_api.md`; ADR-53; README (cómo ejecutar las pruebas, la cobertura y las de datos reales).
- Problemas encontrados por las pruebas y corregidos:
  - El nombre vacío llegaba como `""`: con `nombre ?? 'Sin nombre visible'`, MOD-001 se habría mostrado sin texto al consumir la API (6.3). Ahora llega `null`.
  - La lista de establecimientos hacía **4** consultas SQL (cargaba relaciones que solo usa la ficha): ahora **1**. La ficha hace 4 (1 + horarios, precios, fotografías).
- Probado:
  - Cobertura inicial (antes de las nuevas pruebas): 98 %, aunque esa medición todavía contaba los archivos de prueba (luego se excluyeron en `.coveragerc`). La API ya estaba al 100 %; lo no cubierto está en ramas de error de `importar_gis`, `__str__`, la miniatura del Admin y el error de variable de entorno.
  - Suite completa con `gis/` montado: **80 pruebas OK** (`Ran 80 tests in 23.554s`). Sin montar: 71 OK y 9 omitidas (`skipped 'sin datos reales en /gis …'`). También con `-W error::ResourceWarning`.
  - Cobertura final: **97 %** (811 sentencias, 22 sin ejecutar); serializadores, vistas, filtros y rutas de las tres apps al **100 %**.
  - Con los datos reales en el servidor de desarrollo: MOD-001 responde `nombre: null`. Medianas de 5 peticiones: senderos 467 ms (153 KB), el resto entre 25 y 84 ms (0,2 a 5 KB). Detalle en el informe.
  - `makemigrations --check`: sin cambios.
- Aprobación del usuario: plan y decisiones 1–5 aprobados. Commit y push a `origin/main` autorizados. Con esta tarea se cierra la fase 5.

---

## Tarea 6.1 — Diseñar interfaz gráfica ✅

**Fecha:** 2026-12-03 · **Equipo:** laptop del trabajo (el frontend corre sin Docker).

Se adelanta la fase 6 con autorización del usuario, mientras las tareas 5.1 y 5.3 esperan su validación en la PC.

### Decisiones aprobadas (ADR-46)

1. Entregable: documento de diseño (`docs/planning/diseno_interfaz.md`) + maqueta navegable en el propio frontend, que se reutiliza en las tareas 6.2 a 6.8.
2. La maqueta no tiene funcionalidad: las pestañas, el selector de zona, los filtros y la leyenda cambian de aspecto, pero no buscan, filtran ni calculan. Contenido de ejemplo con prefijo `[FICTICIO]`; no carga datos reales (tarea 6.3).
3. Sin dependencias nuevas: íconos SVG propios.

Observación: los casos de uso CU-01 a CU-12 (tarea 1.3) no están escritos en el repositorio y el autor no conserva la lista. El diseño se basa en los módulos M01–M05 y en las tareas 6.2 a 7.5.

Ajuste al implementar: la paleta de categorías quedó en `symbology.ts` y no como variables de Tailwind, porque Leaflet necesita los colores en JavaScript para dibujar las capas.

- Implementado:
  - `docs/planning/diseno_interfaz.md`: usuario y objetivos, estructura en escritorio y móvil (bocetos), contenido de cada pestaña con la tarea que lo implementa, simbología, controles, estados, estilo, accesibilidad y árbol de componentes.
  - `frontend/src/features/layout/`: `AppHeader` y `ZoneSelector`.
  - `frontend/src/features/panel/`: `SidePanel` (columna en escritorio, hoja deslizable en móvil, pestañas accesibles con teclado), `ExploreTab`, `DetailTab`, `AnalysisTab` y `maqueta.ts` (datos ficticios).
  - `frontend/src/features/map/`: `symbology.ts` (colores y estilos de las 4 capas), `CategoryIcon` (íconos y marcador), `MapLegend` (leyenda y capas), `LocateButton`; `MapView` con escala métrica; `mapConfig.ts` con los límites de las 3 zonas (de `gis/geojson/zonas.geojson`) y vista inicial en Módulos.
  - `App.tsx` y `index.css` (escala y atribución por encima de la hoja móvil).
- Probado (en la laptop):
  - `tsc -b`, `npm run build` (77 módulos) y `oxlint`: sin errores.
  - Paleta: validador de paletas sobre los 4 colores, comparando todos los pares. Daltonismo: ΔE mínimo 9,6 (protanopia) y 8,5 (tritanopia), objetivo ≥ 8. Visión normal: ΔE mínimo 15,6, mínimo 15. Contraste: aviso para el naranja (2,25:1 sobre blanco), compensado con ícono, borde y texto.
  - Capturas con Edge sin interfaz: escritorio a 1366 × 800 (panel, selector, leyenda abierta, escala y mapa en Módulos) y móvil a 390 × 844 dentro de un iframe (encabezado en dos filas, aviso de datos ficticios visible, leyenda plegada, escala y atribución por encima de la hoja plegada).
  - No se probaron con capturas la hoja móvil abierta ni las pestañas Ficha y Análisis (requieren clics): quedan para la revisión del autor.
- Aprobación del usuario: plan y decisiones 1–3 aprobados; diseño aprobado tras revisarlo en <http://localhost:5173>. Commit y push a `origin/main` autorizados.

---

## Tarea 6.2 — Ampliar la integración de Leaflet ✅

**Fecha:** 2026-12-03 · **Equipo:** laptop del trabajo (el frontend corre sin Docker).

### Decisiones aprobadas (ADR-47)

1. Datos: copia exacta de las 4 capas de `gis/geojson/` en `frontend/public/data/real/` (opción A), con un README; se borra en la tarea 6.3, cuando los datos vengan de la API.
2. Se borra la capa de prueba `prueba_ficticio.geojson`. El aviso del encabezado pasa a "Panel con datos ficticios" (el panel sigue con contenido de la maqueta hasta la 6.3).
3. Atribución por capa, que aparece y desaparece con la capa: superficies "trazadas sobre Esri World Imagery" (ADR-36); zonas y senderos, "OSM (ODbL)".
4. Solo el mapa base de OSM (la ADR-36 cubre trazar sobre la imagen de Esri, no mostrarla).
5. Reparto con la 6.4: la 6.2 dibuja las capas con la simbología y conecta la leyenda; la 6.4 pasa a los datos de la API y agrega la interacción (tooltip, clic que abre la ficha, resaltado).

### Implementación

- `features/map/layers/useGeoJson.ts`: carga un GeoJSON por capa con `fetch` y estado `cargando` / `lista` / `error`; comprueba que sea una FeatureCollection. Si el archivo falta, el servidor de Vite devuelve la página HTML con código 200: se informa como "archivo no encontrado o no es JSON".
- `features/map/layers/Capas.tsx`: un componente por capa. Zonas, senderos y superficies van cada una en su *pane* de Leaflet (z-index 410, 420 y 430; los marcadores en 600), así el orden de dibujo no cambia al apagar y prender. Las superficies toman el color de su categoría uniendo por `codigo` con la capa de establecimientos. Los marcadores son `L.divIcon` con el mismo círculo e ícono de la leyenda, y su `title` (nombre, categoría y código) es el nombre accesible.
- `features/map/layers/tipos.ts`: tipos de los atributos que usa el mapa.
- `MapView.tsx`: carga las 4 capas, guarda qué capas están visibles y muestra un aviso con las capas que fallaron (las demás siguen).
- `MapLegend.tsx`: casillas activas, cantidad de elementos por capa ("cargando…" o "no disponible" si corresponde) y grupo atenuado cuando la capa está apagada.
- `symbology.ts`: recibe los trazos de los íconos (los usan la leyenda y los marcadores).
- `index.css`: en móvil la escala sube por encima de la atribución, que con las capas ocupa hasta tres líneas.

### Evidencias

- `tsc -b`, `oxlint` y `npm run build` (80 módulos): sin errores.
- Copias idénticas a `gis/geojson/` (SHA-256 y `cmp`), también después de las pruebas.
- Pruebas en el navegador (Edge sin interfaz manejado por el protocolo de depuración desde un script de Node, sin dependencias):
  - Elementos dibujados: 13 marcadores, 3 zonas, 349 senderos y 13 superficies; la leyenda muestra (13), (13), (349) y (3), igual que `gis/geojson/README.md`.
  - Superficies: 2 con borde punteado (las 2 de confianza media) y 3 colores de borde (cafetería, restaurante y comedor: no hay kioscos relevados).
  - Orden de dibujo: z-index zonas 410, senderos 420, superficies 430, marcadores 600; se mantiene tras apagar y volver a prender las zonas.
  - Apagar superficies: 0 polígonos en el mapa y la atribución de Esri desaparece; al prenderlas vuelven las 13.
  - Capa faltante (senderos renombrado temporalmente): aviso "No se pudo cargar: Senderos (archivo no encontrado o no es JSON)", leyenda "Senderos (no disponible)" y las otras 3 capas visibles. Archivo restaurado y verificado.
  - Escala y atribución sin superponerse: escritorio (1366 px) y móvil a 390 px y 320 px.
  - Capturas revisadas: escritorio, acercamiento (zoom 18), móvil con la hoja plegada, abierta y con la leyenda abierta.
- Observación para tareas siguientes: con el zoom inicial los 5 locales de la Avenida Busch (MOD-001 a 005) se superponen. Se puede resolver en la 6.4 (resaltado) o con un agrupamiento, que requeriría una dependencia nueva y su aprobación.
- Aprobación del usuario: plan, reparto 6.2/6.4 y opción A aprobados.

---

## Tarea 6.3 — Consumir API REST ✅

**Fecha:** 2026-12-03 · **Equipo:** PC de escritorio (Docker).

### Decisiones aprobadas (ADR-54)

1. La API es la **única fuente** de datos (opción a): se borra la copia `frontend/public/data/real/` (cierra ADR-47) y la maqueta del panel. Sin respaldo automático a archivos. En la laptop, sin backend, el mapa no muestra datos.
2. **Proxy de Vite** para `/api` y `/media`: rutas relativas, un solo origen (sin CORS en desarrollo), funciona desde un celular de la red local y es el esquema del despliegue.
3. Cada capa se pide una vez, completa; el filtro por zona sigue en el navegador.
4. La ficha se pide a `/api/establecimientos/{codigo}/` al elegir un local (se cancela si se elige otro); horarios uno por franja (agruparlos es de la 6.7). Los establecimientos se cargan una vez en `App` y los comparten el mapa y el panel.
5. Cliente común con tiempo límite (15 s) y mensajes en español; tipo de zona `nombre` (antes `nombre_zona`).

- Implementado:
  - `src/lib/api.ts`: `API_URL` por defecto `/api`; `obtenerJson()` (tiempo límite, cancelación, `ErrorApi` con mensajes "sin conexión con el servidor", "tiempo de espera agotado", "no encontrado", "el servidor respondió con el error N"); `fetchHealth` lo reutiliza (5 s).
  - `vite.config.ts`: proxy `/api` y `/media` → `API_PROXY_TARGET` (por defecto `http://localhost:8000`), `changeOrigin: false` y 502 si el backend no responde. `docker-compose.yml`: `API_PROXY_TARGET=http://backend:8000` (ya no pasa `VITE_API_URL`). `.env.example`: `VITE_API_URL` comentado (solo para el despliegue) e instrucciones para probar desde un celular.
  - `useGeoJson.ts` usa `obtenerJson()`; `mapConfig.ts`: `CAPAS_URL` con las rutas de la API; `tipos.ts`: `ZonaProps.nombre` y `EstablecimientoProps.sector`.
  - `App.tsx` carga los establecimientos y los pasa a `MapView` y `SidePanel`. `ExploreTab`: lista real con estados de carga y error. `features/panel/ficha.ts`: tipos de la ficha y `useFicha()` (estado deducido al renderizar, sin `setState` síncrono en el efecto). `DetailTab`: datos de la ficha, con avisos de carga y error, referencia vacía como "Sin referencia de ubicación".
  - Eliminados: `features/panel/maqueta.ts` y `public/data/real/` (4 GeoJSON y README). El aviso del panel pasa de "Maqueta de diseño" a "En desarrollo" (fuera de la Ficha).
  - ADR-54; README, `diseno_interfaz.md` y sección 6 de ARCHITECTURE.
- Problemas encontrados y corregidos:
  - El lint (regla `set-state-in-effect`) marcó un `setState` síncrono en el efecto de la ficha; ahora "vacía" y "cargando" se deducen del código elegido.
  - Revisión del usuario: el encabezado seguía diciendo "Panel con datos ficticios"; se quitó (ya no hay datos ficticios en la interfaz).
  - Revisión del usuario: con el backend detenido, las capas seguían en "cargando…". Causa medida: el DNS de Docker tarda **3,3 s** en responder que `backend` no existe (reenvía al DNS del equipo; `dns.lookup` → `ENOTFOUND` en 3338 ms) y Node resuelve de a pocas consultas a la vez: las 10 peticiones iniciales (React monta dos veces en desarrollo) fallaban entre 3,3 y **16,5 s**, más que el límite de 15 s. Corrección en `vite.config.ts`: agente HTTP con `lookup` que comparte la resolución entre consultas simultáneas y recuerda un fallo durante 5 s. Resultado: las 10 fallan con 502 en **3,3 s** y las siguientes en 10 ms; con el backend arrancado, todas responden 200.
- Probado:
  - `tsc -b`, `npm run lint` (0 avisos, 0 errores) y `npm run build` sin errores.
  - Proxy (con `curl` a `localhost:5173`): `/api/health/`, `/zonas/` (5,0 KB), `/senderos/` (153 KB), `/superficies/`, `/establecimientos/` (13; MOD-001 con `nombre: null`) y `/establecimientos/MOD-006/` → 200 JSON; `/establecimientos/XXX-999/` → 404; `/data/real/zonas.geojson` ya no existe (Vite devuelve la página principal).
  - Backend detenido: el proxy responde **502** (log de Vite: `getaddrinfo ENOTFOUND backend`); al arrancarlo, 200.
  - Revisión del usuario en el navegador (capturas):
    - Explorar: 13 resultados; MOD-001 como "Sin nombre visible". Leyenda con la zona Módulos: 11 establecimientos, 11 superficies, 222 senderos y 3 zonas.
    - Ficha de MOD-002 (Chicken Salsa Express): referencia, zona y sector, horarios de lunes a sábado (11:00–23:00), "No se registraron precios", 186,5 m² con confianza alta y "Pendiente de validar".
    - Backend detenido (tras la corrección del DNS): indicador "API sin conexión", leyenda con "(no disponible)" en las 4 capas, aviso rojo "No se pudo cargar: Establecimientos (sin conexión con el servidor); …" y lista "No se pudieron cargar los establecimientos: sin conexión con el servidor."
    - Backend arrancado de nuevo: "API conectada · PostGIS 3.4.3", capas y lista completas, sin el aviso de datos ficticios.
- Aprobación del usuario: plan y decisiones 1–5 aprobados (opción a en la 1). Commit y push a `origin/main` autorizados.

---

## Tarea 6.4 — Visualizar puntos, líneas y polígonos ✅

**Fecha:** 2026-12-03 · **Equipo:** PC de escritorio (Docker).

### Decisiones aprobadas (ADR-55)

1. Tooltips en las 4 capas con las medidas de PostGIS: superficies (m²), senderos (m) y zonas (área del predio, al pasar por el contorno).
2. Selección compartida en `App`: elegir en el mapa abre la Ficha (en móvil, la hoja); elegir en la lista resalta en el mapa.
3. Resaltado: marcador de 40 px con anillo `emerald-800` encima de los demás, superficie con borde de 4 px y fila de la lista marcada.
4. Al elegir en la lista, `panInside` sin cambiar el zoom y sin quedar bajo la leyenda ni la hoja; si el local es de otra zona, cambia el selector.
5. Teclado y accesibilidad; corrección de "(no disponible)" partido en la leyenda.

- Implementado:
  - `layers/Capas.tsx`: tooltips con `onEachFeature`/`bindTooltip` (contenido con nodos de texto, no HTML); clic en marcadores y superficies; icono del elegido (40 px, `ring-4 ring-emerald-800`, `zIndexOffset`); superficie elegida con `weight` 4; zonas y senderos ahora interactivos (solo tooltip). Marcadores: `aria-label` en vez de `title` (evita un segundo globo nativo), `aria-current` en el elegido y activación con Enter o espacio.
  - `layers/EnfoqueSeleccion.tsx` (nuevo): `panInside` con los márgenes de `layers/margenes.ts` (nuevo; antes dentro de `EncuadreZona`), tras 250 ms para medir la hoja móvil ya abierta; respeta `prefers-reduced-motion`.
  - `map/seleccion.ts` (nuevo): tipo `Seleccion` (código, origen, cambio de zona y contador). `App.tsx`: estado de la selección, cambio de zona y panel visible al elegir en el mapa. `SidePanel.tsx`: muestra la Ficha y abre la hoja ante una elección nueva (estado ajustado durante el render, sin efecto). `ExploreTab.tsx`: fila elegida con borde y fondo `emerald` y `aria-current`.
  - `tipos.ts`: `area_m2` (zonas y superficies) y `longitud_m` (senderos). `lib/formato.ts` (nuevo): `metrosCuadrados()` y `metros()`, usados también por la Ficha. `symbology.ts`: tamaños del marcador y grosor del elegido. `MapLegend.tsx`: `whitespace-nowrap` en la cantidad.
  - ADR-55; `diseno_interfaz.md` (tabla de interacción).
- Problemas encontrados y corregidos antes de la revisión:
  - Leaflet 1.9.4 da a los marcadores `tabindex="0"` y `role="button"`, pero **no** convierte Enter en clic (solo lo hace en los popups; comprobado en `node_modules/leaflet/src`): se agregó el manejo de Enter y espacio.
  - El `title` del marcador habría mostrado el globo nativo del navegador junto al tooltip: se reemplazó por `aria-label`.
  - Lint: `only-export-components` al exportar la función de márgenes desde un componente; se movió a `margenes.ts`.
- Probado:
  - `tsc -b`, `npm run lint` (0 avisos, 0 errores) y `npm run build` sin errores.
  - Revisión del usuario en el navegador (capturas):
    - Tooltip del marcador: "Comedor Facultativo · Comedor universitario · VAL-001".
    - Clic en el marcador: crece con el anillo `emerald-800` y su superficie pasa a borde grueso.
    - VAL-001 elegido en la lista con "Módulos" activo: el selector cambia a Vallecitos y el mapa viaja al predio (confirmado por el usuario).
    - Modo dispositivo móvil: al tocar VAL-002 se abre la hoja en la Ficha ("Sin nombre visible", Cafetería · VAL-002, referencia y sector) y el marcador resaltado queda visible encima de la hoja.
    - Tooltip de superficie (polígono): "Chicken Salsa Express (MOD-002) · Superficie: 186,5 m² · Contorno visible (confianza alta)" (igual a la ficha y a la API).
    - Tooltip de zona (contorno del polígono): "Módulos universitarios · Área del predio: 347.429,7 m²" (igual a PostGIS, tarea 5.5).
    - Tooltip de sendero (línea): "Vía vehicular interna · Longitud: 220,5 m · Avenida Julio Salmón Parada".
    - Teclado: con Tab, el marcador de MOD-004 muestra el contorno de foco y su tooltip; Enter abre su ficha (confirmado por el usuario).
    - Observación: con un marcador enfocado, su tooltip sigue abierto mientras tenga el foco, aunque se pase el cursor por otra capa (comportamiento de Leaflet; lo mostrado al recibir el foco no debe desaparecer solo).
- Aprobación del usuario: plan y decisiones 1–5 aprobados. Commit y push a `origin/main` autorizados.

---

## Tarea 6.5 — Implementar selector de zonas ✅

**Fecha:** 2026-12-03 · **Equipo:** laptop del trabajo (el frontend corre sin Docker).

### Situación inicial

El selector de la maqueta solo cambiaba de aspecto. Al revisar los datos: el **Campo Universitario no tiene establecimientos relevados** (MOD 11, VAL 2, CAM 0), así que su vista queda vacía y hay que decirlo.

### Decisiones aprobadas

1. La zona elegida vive en `App` y llega por props al encabezado y al mapa (sin librería de estado).
2. Encuadre con márgenes para que el predio no quede bajo los controles: 56 px abajo en móvil (hoja plegada) y ~250 px a la derecha en escritorio (leyenda).
3. El panel no se filtra: su lista es la maqueta ficticia; filtrar por zona es de la 6.6, con los datos de la API.
4. Mover el mapa a mano no cambia el selector.
5. La zona no se guarda en la URL (posible mejora: `?zona=CAM` para compartir un enlace).
6. Sin dependencias nuevas.

### Implementación

- `mapConfig.ts`: tipos `ZonaSeleccion` y `Limites`, zona inicial `MOD` y `limitesDe()`, que para "Todas" calcula el rectángulo de los tres predios.
- `ZoneSelector.tsx`: controlado por props (botones de radio: con teclado se cambia con las flechas).
- `layers/EncuadreZona.tsx`: usa la instancia de Leaflet (`useMap`). Al abrir la página encuadra sin animación; en cada cambio, `flyToBounds` de 0,8 s, o sin animación si el sistema pide reducir el movimiento.
- `MapView.tsx`: filtra senderos y establecimientos por su atributo `zona`, y superficies por el prefijo del código (`MOD-001` → `MOD`, formato que garantizan el validador y el modelo de la 5.1). Las cantidades de la leyenda son las visibles. Aviso "No hay establecimientos relevados en …" (`role="status"`) cuando la zona no tiene ninguno.
- `Capas.tsx`: los tres contornos siempre visibles; el elegido más grueso (3,5 px) y los otros atenuados y punteados. Cada capa recibe `filtro` (la zona) como `key` de su `GeoJSON`, para redibujarse con los datos filtrados.

### Errores encontrados y corregidos durante las pruebas

- **La aplicación se desmontaba al elegir "Todas".** La `key` estaba en el componente de la capa: React crea el nuevo antes de quitar el viejo, y Leaflet no admite dos *panes* con el mismo nombre ("A pane with this name already exists"). Además, tres capas hermanas tenían la misma `key`. Se movió la `key` al `GeoJSON` de dentro del *pane*.
- **El contorno elegido quedaba punteado.** `setStyle` de Leaflet mezcla el estilo nuevo con el anterior: una zona que dejaba de estar atenuada conservaba el punteado. Ahora cada estilo fija siempre ancho, opacidad y punteado.

### Evidencias

- `tsc -b`, `oxlint` y `npm run build` (81 módulos): sin errores.
- Pruebas en Edge sin interfaz por el protocolo de depuración (clics y teclas reales), en escritorio (1366 × 800) y móvil (390 × 844):

| Zona | Marcadores | Senderos | Superficies | Aviso | Predio completo y visible (sin leyenda ni hoja encima) |
|---|---|---|---|---|---|
| Módulos (inicial) | 11 | 222 | 11 | — | sí |
| Todas | 13 | 349 | 13 | — | sí |
| Campo | 0 | 103 | 0 | "No hay establecimientos relevados en Campo Universitario." | sí |
| Vallecitos | 2 | 24 | 2 | — | sí |

  - Cantidades iguales en escritorio y móvil; la leyenda muestra las mismas.
  - Teclado: foco en "Módulos" y flecha derecha → "Campo", con el mismo resultado.
  - Con Vallecitos elegido, apagar y prender senderos: 0 y 24 tramos.
  - Estilo de los contornos tras cada cambio (MOD → CAM → VAL → Todas → MOD): el elegido con 3,5 px, opacidad 1 y sin punteado; los otros, 2,5 px, opacidad 0,35 y punteados; en "Todas", los tres normales.
  - Consola del navegador: solo el error esperado de la API (el backend no corre en la laptop).
- No probado: el modo "reducir movimiento" (no se emuló esa preferencia del sistema).
- Nota sobre las pruebas: el script cierra ahora Edge con todos sus procesos y usa un perfil nuevo en cada corrida; antes quedaban procesos con el mismo puerto y la consola mostraba mensajes de corridas anteriores.
- Aprobación del usuario: plan y decisiones 1–6 aprobados.

---

## Tarea 6.6 — Implementar buscador y filtros ✅

**Fecha:** 2026-12-03 · **Equipo:** PC de escritorio (Docker).

### Decisiones aprobadas (ADR-56)

1. Filtrar en el servidor con los parámetros de la API de la 5.6 (`zona`, `categoria`, `q` con `unaccent`).
2. Pausa de 300 ms al escribir, cancelación de la petición anterior y resultados anteriores visibles mientras llega la nueva.
3. Los filtros se aplican también a los marcadores y superficies del mapa; zonas y senderos no cambian.
4. Sin categorías activas no se pide nada; el elegido fuera del filtro conserva su ficha pero su marcador se oculta; texto vacío equivale a no buscar.
5. Fuera de alcance: filtros en la URL y "abierto ahora".

- Implementado:
  - `features/busqueda/useBusqueda.ts` (nuevo): arma la ruta con `conParametros()` (nuevo en `lib/api.ts`; omite vacíos y codifica con `URLSearchParams`), espera 300 ms sobre el texto (actualización dentro del temporizador, sin `setState` síncrono en el efecto), cancela con `AbortController`, reutiliza la lista completa cuando no hay parámetros y devuelve `resultados`, `buscando` y `sinCategorias`.
  - `App.tsx`: estado del texto y de las categorías, `alternarCategoria`, `limpiarFiltros` y la búsqueda, que pasan al panel y al mapa.
  - `ExploreTab.tsx`: buscador y botones controlados; contador con `role="status"` ("N resultados · buscando…"); lista atenuada y `aria-busy` mientras busca; estado vacío con **Limpiar filtros** y **Buscar en todas las zonas**; ayuda "No distingue tildes ni mayúsculas".
  - `MapView.tsx`: marcadores desde los resultados; superficies solo de los resultados; aviso del mapa que distingue "No hay establecimientos relevados en …" de "Ningún establecimiento coincide con la búsqueda y los filtros."
  - `SidePanel.tsx`: el aviso "En desarrollo" queda solo en Análisis.
  - ADR-56; `diseno_interfaz.md`.
- Probado:
  - `tsc -b`, `npm run lint` (0 avisos, 0 errores) y `npm run build` sin errores.
  - Consultas que arma la interfaz, a través del proxy: `?zona=MOD` → 11; `&q=gabrieleno` → MOD-006; `&q=CAFE` → MOD-008; `&q=busch` → MOD-001 a 005 (por la referencia); `?categoria=cafeteria%2Ccomedor%2Ckiosco&zona=MOD` (sin restaurantes) → 7; `?zona=VAL` → 2; `?zona=CAM` → 0.
  - Revisión del usuario en el navegador (capturas):
    - Texto "ga" con Módulos: 1 resultado, Comedor Gabrieleño (comprobado en la base: es el único con "ga" en el nombre o la referencia).
    - "Restaurante" desactivado: 7 resultados, solo comedores y cafeterías; la fila elegida sigue marcada.
    - Campo: 0 resultados y lista vacía en el mapa.
  - Problema encontrado en la revisión y corregido: en Campo con "Restaurante" desactivado, el mensaje decía "Ningún establecimiento coincide con la búsqueda y los filtros", aunque la causa es que la zona no tiene locales relevados. `useBusqueda` devuelve ahora `relevadosEnZona` (lo usan la lista y el aviso del mapa, sin duplicar el cálculo): con 0 se muestra "No hay establecimientos relevados en …" y solo el botón "Buscar en todas las zonas". `tsc`, lint y build sin errores tras la corrección.
  - Tras la corrección (captura): Campo con "Restaurante" desactivado muestra "No hay establecimientos relevados en Campo Universitario." y solo el botón "Buscar en todas las zonas". El efecto de ese botón (cambiar el selector a "Todas") no se confirmó por separado.
  - Pestaña Red: al escribir "comedor" de corrido sale una sola petición (confirmado por el usuario).
  - Defecto encontrado después (2026-12-04, en la revisión de la 7.3) y corregido en un commit aparte: los marcadores y las superficies del mapa no seguían a la zona ni al buscador. `GeoJSON` de react-leaflet no se redibuja si cambian los datos, y su key era solo la zona: al cambiar de zona la capa se recreaba al instante con los resultados de la zona anterior filtrados por la nueva (vacía) y, al llegar los nuevos, la key ya no cambiaba. Medido con Chrome sin ventana (protocolo de depuración): Vallecitos, lista 2 y mapa 0; Módulos tras Todas, lista 11 y mapa 0; "busch", lista 5 y mapa 0. Solo "Todas" funcionaba (usa la lista completa, ya cargada). En la revisión de la 6.6 no se notó: se miró sobre todo la lista, y en Campo el mapa está vacío de todas formas. Corrección: la key de marcadores y superficies es la zona más los códigos que se dibujan (`firma()` en `MapView.tsx`). Después de corregir, en los mismos 6 pasos (Módulos, Vallecitos, Todas, Módulos, "busch", sin texto) el mapa tiene tantos marcadores y superficies como filas la lista (11, 2, 13, 11, 5, 11); `tsc`, lint y build sin errores.
- Aprobación del usuario: plan y decisiones 1–5 aprobados. Commit y push a `origin/main` autorizados.

---

## Tarea 6.7 — Mostrar información y fotografías ✅

**Fecha:** 2026-12-03 · **Equipo:** PC de escritorio (Docker).

### Decisiones aprobadas (ADR-57)

1. Fotos: el código queda listo ahora y la tarea se cierra cuando se vean las reales. No se sube una foto ficticia a la base real. Las 4 con caras (MOD-004, 006, 010 y 011) se difuminan en la laptop antes de copiarlas a `gis/raw/fotos/`.
2. Horarios agrupados por días seguidos con las mismas franjas; los días sin registro se resumen en "Otros días: sin horario registrado" (nunca "Cerrado").
3. Superficie según su criterio de trazado, no según la confianza, en la ficha, el tooltip y el borde punteado del mapa (MOD-008 y MOD-009: contorno estimado con confianza alta).
4. Detalles solo con valor ("Atiende en vacaciones: No"), fuente con la fecha del levantamiento y notas del levantamiento en un desplegable cerrado.
5. Fuera de esta tarea: "abierto ahora" (fase 7) y la distancia (7.2).

- Implementado:
  - `features/panel/horarios.ts` (nuevo): `agruparHorarios()` agrupa los días seguidos con las mismas franjas ("Lunes a viernes", "Lunes y martes", "Sábado"), ordena las franjas por hora de apertura y avisa si faltan días.
  - `features/map/symbology.ts`: `contornoDe(criterio)` ("visible" si el criterio empieza con "contorno de techo visible"; si no, "estimado") y `estiloSuperficie(categoria, contorno)`.
  - `features/map/layers/tipos.ts` y `Capas.tsx`: la superficie trae `criterio`; el punteado y el tooltip ("Contorno visible" o "Contorno estimado" y la confianza) salen del criterio. `MapLegend.tsx` adaptado a la nueva firma.
  - `features/panel/ficha.ts`: tipos de `superficie_criterio`, `tipo_oferta`, `cobertura`, `capacidad_personas`, `atiende_vacaciones`, `fecha_levantamiento` y `observaciones`.
  - `features/panel/DetailTab.tsx`: foto de la fachada (si no hay, la primera) con texto alternativo y enlace a la imagen completa, o "Sin fotografía disponible"; horarios agrupados; superficie con "contorno visible en la imagen" o "estimado según conocimiento del lugar" y la confianza; sección Detalles con los atributos que tienen valor; "Notas del levantamiento" plegadas; fuente con la fecha del levantamiento.
  - `lib/formato.ts`: `fechaCorta()` ("2026-12-02" → "2 dic 2026"), en UTC.
  - ADR-57, aclaración en ADR-36 y `diseno_interfaz.md`.
- Probado:
  - `tsc -b`, `npm run lint` y `npm run build` sin errores.
  - `agruparHorarios()` en el contenedor con 7 casos: MOD-002 → "Lunes a sábado · 11:00–23:00" y faltan días; MOD-010 → "Lunes a viernes · 07:00–20:00" y "Sábado · 07:00–14:00"; un miércoles sin filas corta el grupo; dos franjas el mismo día se unen con ", "; semana completa sin aviso de días faltantes.
  - `fechaCorta()` con `TZ=America/La_Paz`: "2026-12-02" → "2 dic 2026" (sin correrse al día anterior).
  - Ficha de MOD-002, MOD-008 y MOD-010 a través del proxy: llegan `superficie_criterio`, `atiende_vacaciones` (false), `fecha_levantamiento` (2026-12-02) y `observaciones`; `cobertura`, `tipo_oferta` vacíos y `capacidad_personas` null; 0 fotos.
- Fotografías reales (pasos 1 a 4 aprobados):
  - El usuario difuminó las caras de MOD-004, 006, 010 y 011 y copió las 13 fotos a `gis/raw/fotos/`. Revisión visual: ninguna cara reconocible.
  - Las 4 difuminadas llegaron en PNG de 941×1672 px y 2,2 a 3,0 MB (el CSV espera `.jpeg`, límite 500 KB, lado mayor 1600 px). Se convirtieron con Pillow (ya instalada en el backend) a JPEG 900×1600, calidad 85, sin metadatos: 228, 371, 270 y 338 KB. Las PNG se movieron a `gis/raw/fotos_originales/` (ignorada por Git). Revisión visual tras la conversión: el difuminado se conserva.
  - `gis/raw/fotos/` tiene exactamente los 13 archivos de `fotografias.csv`; las 13 en RGB, sin EXIF, de 109 a 371 KB.
  - `importar_gis --simular`: 13 fotografías creadas, sin avisos; el resto solo actualizado. Importación real: igual, "Importación completada".
  - API: `/api/establecimientos/MOD-006/` devuelve la fachada con descripción "cartel en el acceso"; `GET /media/fotos/MOD-006_01.jpeg` por el proxy de Vite → 200, `image/jpeg`. Los archivos quedan en `backend/media/fotos/` (montaje de `./backend`, ignorado por Git).
- Revisión del usuario en el navegador (capturas):
  - Fotos: MOD-006, MOD-002, MOD-010 y MOD-008 muestran su foto; MOD-006 con "cartel en el acceso · 2 dic 2026"; caras difuminadas.
  - MOD-002: "Lunes a sábado · 11:00–23:00" y "Otros días: sin horario registrado.".
  - MOD-010: "Lunes a viernes · 07:00–20:00" y "Sábado · 07:00–14:00".
  - MOD-008: ficha con "contorno estimado según conocimiento del lugar · confianza alta"; en el mapa (con la capa de establecimientos apagada, porque el marcador tapa sus 50 m²) contorno punteado y tooltip "Contorno estimado (confianza alta)"; Notas del levantamiento con "Atiende también los sábados…". Pie "Fuente: levantamiento en campo del 2 dic 2026".
  - Clasificación de las 13 superficies con la regla nueva (API): punteadas MOD-001, 006 (confianza media), 008 y 009 (confianza alta); las demás, contorno visible.
- Observaciones (sin cambios en esta tarea):
  - Las fotos son verticales y la ficha las recorta a 16:9 para no alargarla en el celular; al tocarlas se abren completas.
  - En los datos de origen (`establecimientos.csv`), la nota "Ubicación corregida…" (tareas 4.2 y 4.3) quedó unida a la observación de campo sin punto (MOD-001, 002, 003, 008…). La interfaz muestra el texto tal cual; corregirlo es un cambio de datos pendiente de decisión.
- Aprobación del usuario: plan y decisiones 1–5 aprobados.

---

## Camino por los senderos y "Cómo llegar" (2026-12-05) ✅

Propuesta del autor: que el camino hasta un local siga los senderos y no la línea recta. Ampliación del alcance aprobada (decisiones 1–7, opción "a": el más cercano es caminando; con "Cómo llegar" en la ficha). ADR-67.

### Análisis previo (datos reales)

- Red de senderos de OSM: Campus 1 componente (5,9 km), Vallecitos 1 (4,8 km), Módulos 1 principal (14,7 km) + Hábitat (354 m) + 5 pedazos de 19 a 67 m. Los 24 establecimientos están a 0–27 m de un sendero.
- `ST_Node` de los 349 senderos: 761 tramos en ~20 ms. pgRouting no está disponible en la imagen de PostGIS.

### Implementación

- `backend/apps/spatial/red.py` (nuevo): red desde PostGIS (UTM 20S), anclaje al tramo más cercano (máx. 100 m), Dijkstra con `heapq`, reconstrucción del camino y regla "directo" junto al local.
- `views.py`: `mas-cercano` ordena por distancia caminando (`distancia_red_m`, null sin camino) y `RutaView` (`/api/analisis/ruta/`, tipos `red`, `directo`, `linea_recta` con `motivo`).
- Frontend: `useRuta.ts` (pedido del camino, válido mientras no cambie la ubicación), `CapaRuta.tsx` (reemplaza a `CapaMasCercano.tsx`: recorrido continuo, accesos punteados, encuadre), tarjeta del más cercano ("213 m caminando · 155 m en línea recta") y botón "Cómo llegar" en la ficha con la ubicación activa.
- Pruebas: `test_rutas.py` (14 casos, P-RUTA-01 a 14); e2e CP-09.1, 09.4 y 09.5 actualizados, CP-06.5 y 06.6 nuevos.

### Evidencias

- Datos reales desde la entrada de MOD-006: kiosco más cercano MOD-013, 174 m caminando (84 m en línea recta); cafetería MOD-008, 213 m (155 m); hacia CAM-001: sin camino (línea recta 480 m); desde Vallecitos a Módulos: sin camino.
- Backend: `Ran 109 tests … OK`. Frontend: `tsc -b`, oxlint y `npm run build` sin errores. e2e: 71 aprobadas, 1 omitida (la de siempre). Capturas nuevas o actualizadas: CP-06.5, CP-09.1, CP-09.4 y CP-09.5.
- Errores encontrados y corregidos al probar: el camino desde la entrada del propio local daba 9,6 m (ir al sendero y volver) → regla "directo"; un vértice repetido cuando el destino cae justo en un nodo → se quitan los repetidos; la captura de CP-06.5 se tomaba antes del encuadre → espera a que el mapa se detenga.
- Pendiente: despliegue en Railway (automático con el push; no requiere `importar_gis`).

---

## Cambio de nombre: "Campo" → "Campus" (2026-12-05) ✅

- Pedido del autor. El código `CAM` y los sectores `CAM-NO`… no cambian. Coincide con el nombre de OpenStreetMap ("Campus Universitario Universidad Autónoma Gabriel René Moreno").
- Implementado: `mapConfig.ts` ("Campus" / "Campus Universitario"); etiquetas de `ZonaUniversitaria.Codigo` y de los sectores CAM en los modelos, con migraciones `zones.0002` y `establishments.0004` (solo etiquetas: `sqlmigrate` = no-op); `osm_a_geojson.py` → `predios_osm.geojson` y `zonas.geojson` regenerados (antes se comprobó que el script reproducía el archivo idéntico); e2e (`apoyo.ts`, CP-02.2, CP-09.4, CP-11.x) y catálogo de pruebas.
- Probado: `importar_gis` (3 zonas actualizadas) y `/api/zonas/` devuelve "Campus Universitario"; `validar_datos` 0 errores; `tsc -b` y oxlint sin errores; backend 95 OK; validador 23 OK; e2e 67 aprobadas y 1 omitida (captura de CP-02.2 con "Campus").
- Pendiente: en Railway, `importar_gis` para actualizar el nombre guardado en la base (las migraciones se aplican solas en el pre-deploy). La documentación de planificación conserva "Campo Universitario" como registro histórico.

---

## Levantamiento de kioscos (2026-12-04) ✅

Segundo recorrido del autor, solo de kioscos: 11 nuevos (CAM-001 a CAM-004 y MOD-012 a MOD-018). Con esto todas las zonas y categorías tienen locales.

### Decisiones aprobadas (ADR-66)

- Sin foto de fachada: **aviso** si la categoría es `kiosco` (antes, error en todas). El resto de categorías sigue exigiéndola.
- Sector: el calculado con las coordenadas cuando no coincide con el anotado (CAM-003, MOD-015, MOD-016, MOD-017), como en MOD-007.
- Coordenadas marcadas sobre el mapa de Google Maps, no leídas por GPS: `precision_gps_m` = `s/d` y el ±6 m informado queda en la observación; redondeo a 6 decimales.
- Nombres: "Kiosco Don Saúl", "Tienda Doña Choca" y "Kiosco Chelo's" son nombres del local (confirmado por el autor); los 8 genéricos ("Kiosco 1"…"Kiosco 8") quedan `s/d`, con la etiqueta de campo en la observación (como MOD-001).
- Mesas, cobertura y atención en vacaciones: `s/d` (no se registraron); oferta `snacks`.
- `cobertura.csv`: filas nuevas del 2026-12-04 por sector recorrido; las del 2026-12-02 se conservan.

### Implementación

- `gis/scripts/validar_levantamiento.py`: guarda la categoría de cada código y decide error o aviso de la foto faltante. Prueba nueva en `gis/scripts/pruebas/test_validar_levantamiento.py`.
- Datos: `establecimientos.csv` (+11), `horarios.csv` (+66), `fotografias.csv` (+2), `cobertura.csv` (+6). Fotos de MOD-017 y MOD-018: PNG del autor en `fotos_originales/`, convertidas a JPEG sin EXIF (241 y 133 KB) en `gis/raw/fotos/`. Sin personas en las imágenes.
- Correcciones de la planilla confirmadas por el autor: coordenada de CAM-001 (la primera caía fuera de los predios), fecha de MOD-017 (5/12 → 2026-12-04) y su cierre del sábado (12:01 → 12:00).
- e2e: CP-02.2 (zona sin locales) y CP-09.2 (categoría sin locales) pasan a respuesta simulada, porque ya no hay zona ni categoría vacía; CP-09.5 nuevo (kiosco más cercano, real).

### Evidencias

- `validar_levantamiento.py`: 24 establecimientos, 0 errores, 33 avisos (24 sin precisión GPS, 9 kioscos sin foto). Pruebas del validador: 23 OK.
- Pipeline: `establecimientos_a_geojson` → `exportar_geojson` (24 puntos válidos en PostGIS) → `importar_gis` (11 creados) → `validar_datos`: **0 errores**, 5 avisos (los 4 de ADR-36 y los 9 kioscos sin foto).
- Backend: 95 pruebas OK. e2e (escritorio y celular): 67 aprobadas, 1 omitida (la misma de antes). Captura `CP-09.5-kiosco-mas-cercano`: kiosco a 84 m del MOD-006.
- Pendiente: fotos de 9 kioscos; cargar los datos en Railway (`importar_gis` y `validar_datos` en la consola del backend).
- Aprobación del usuario: plan aprobado; nombres con tilde y ñ confirmados.

---

## Tarea 8.6 — Desplegar aplicación web ✅

**Fecha:** 2026-12-04 · **Equipo:** PC de escritorio (Docker). Guía: `docs/despliegue_railway.md`.

### Tareas 8.3, 8.4 y 8.5

Decisiones del autor (2026-12-04), antes de planificarlas en detalle:
- **8.3** (plano digital): omitida.
- **8.4** (tabla de infraestructura): omitida; además no hay datos de ambientes del levantamiento (tarea 3.3).
- **8.5** (documentación): a cargo de otro encargado; el autor se ocupa del software.

### Decisiones aprobadas (ADR-65)

1. Railway (plan Hobby del autor) con tres servicios: `db` (PostGIS sin acceso público), `backend` (sin dominio público) y `frontend` (nginx, única entrada pública con HTTPS de Railway).
2. Backend de producción con gunicorn y WhiteNoise (dependencias nuevas); fotos servidas por Django desde un volumen.
3. Seguridad por variables: `DEBUG=False`, `ALLOWED_HOSTS`, `CSRF_TRUSTED_ORIGINS`, HTTPS detrás del proxy, cookies seguras, HSTS.
4. Frontend de producción: compilación de Vite servida por nginx (tecnología nueva), que reenvía `/api`, `/admin`, `/static` y `/media` al backend.
5. Configuración de Railway y despliegue automático desde GitHub. **Cambio durante la implementación:** Config as Code (`railway.toml`) dejó de funcionar el 2026-12-01 y su reemplazo (`.railway/railway.ts`) sería otra tecnología; los ajustes se hacen en el panel según la guía.
6. Datos dentro de la imagen del backend; carga manual con `importar_gis` y `validar_datos` desde la consola de Railway.
7. Prueba local completa antes de subir (`docker-compose.prod.yml`) y pruebas en Railway (e2e y celular real).
8. Guía corta de despliegue, ADR-65, PROGRESS y ROADMAP. Las variables de Railway quedan en tablas de la guía (no se creó `.env.production.example`).

- Implementado:
  - `backend/requirements.txt`: `gunicorn==27.0.1` y `whitenoise==6.12.0` (versiones vigentes, comprobadas con `pip index`).
  - `backend/config/settings.py`: `CSRF_TRUSTED_ORIGINS`; bloque `DJANGO_HTTPS` (cabecera del proxy, redirección a HTTPS salvo `/api/health/`, cookies seguras, HSTS por variable); con `DEBUG=False`, WhiteNoise (almacenamiento comprimido) y registros a la salida estándar. En desarrollo (`DEBUG=True`) nada cambia.
  - `backend/config/urls.py`: con `DEBUG=False`, las fotos se sirven con `django.views.static.serve`.
  - `backend/Dockerfile.prod` (construido desde la raíz; incluye `gis/geojson`, `gis/raw/levantamiento` y `gis/raw/fotos`; `collectstatic`; gunicorn en `[::]:$PORT`, 2 procesos) y `backend/docker-entrypoint.prod.sh` (ajusta el volumen `/app/media` y ejecuta el comando como `appuser` con `setpriv`).
  - `.dockerignore` en la raíz (lista de permitidos para esa imagen).
  - `frontend/Dockerfile.prod` (Node 24 compila; `nginx:1.30-alpine` entrega) y `frontend/nginx/default.conf.template` (puerto y backend por variables, DNS resuelto en cada petición, gzip, caché larga para `/assets/` y sin caché para `index.html`, `client_max_body_size 10m`).
  - `docker-compose.prod.yml`: réplica local de los tres servicios (proyecto `uagrm-foodmap-prod`, puerto 8080, sin puertos para la base ni el backend).
  - `docs/despliegue_railway.md`; ADR-65; enlace en el README; ROADMAP (8.3–8.5 ⏭, 8.6 🔄).
- Probado (réplica local, credenciales aleatorias fuera del repositorio):
  - Construcción de ambas imágenes; 162 archivos estáticos recopilados.
  - `migrate`, `importar_gis` (3 zonas, 349 senderos, 13 establecimientos, 74 horarios, 2 precios, 13 fotos) y `validar_datos`: **0 errores**, 4 avisos (los de ADR-36).
  - gunicorn escucha en `[::]:8000` como uid 1000. Error encontrado y corregido: el socket de control de gunicorn 27 intentaba escribir en `/root/.gunicorn` porque `setpriv` no cambia `HOME`; el script de arranque ahora define `HOME=/home/appuser`.
  - A través de nginx (`localhost:8080`):
    - la aplicación y sus rutas internas: 200;
    - `/api/health/`: 200;
    - `/api/senderos/` con gzip: 22,7 KB;
    - la foto de MOD-008: 200 `image/jpeg`;
    - `/admin` → `/admin/` → inicio de sesión;
    - CSS del Admin (WhiteNoise): 200;
    - `/media/../config/settings.py`: entrega la aplicación, no el archivo;
    - listado de `/media/fotos/`: 404;
    - caché: un año para `/assets/` y `no-cache` para `index.html`.
  - Inicio de sesión real en el Admin a través de nginx, con un usuario temporal creado y borrado en la base de prueba: con token CSRF entra (panel y ficha de MOD-008: 200); sin token, 403.
  - Modo HTTPS simulado (`DJANGO_HTTPS=True`, cliente de pruebas de Django):
    - sin `X-Forwarded-Proto`: 301 a `https://`;
    - con la cabecera: 200 y URL de fotos en `https://`;
    - verificación de salud con `Host: healthcheck.railway.app`: 200 sin redirección;
    - Host ajeno: 400, registrado en la salida estándar;
    - cookie `csrftoken` con `Secure` y `Strict-Transport-Security: max-age=86400`.
  - `check --deploy` con la configuración de Railway: solo W005 y W021 (HSTS para subdominios y precarga), dejadas a propósito porque el dominio es de Railway.
  - E2E contra la versión de producción (`URL_APP=http://localhost:8080`): `65 passed (2.4m)`, 1 omitida (la de siempre). Las capturas regeneradas se descartaron.
  - Desarrollo sin cambios: imagen reconstruida, `Ran 95 tests … OK` con `gis/` montado, salud y fotos por el proxy de Vite: 200.
- Despliegue en Railway (2026-12-04), configurado por el usuario con la guía, paso a paso:
  - Proyecto FOODTRACKER, región US West. Tres servicios:
    - `db`: imagen `postgis/postgis:17-3.4`, volumen y `PGDATA` en subcarpeta;
    - `backend`: Dockerfile `backend/Dockerfile.prod`, volumen `/app/media`, pre-deploy `migrate`, verificación de salud `/api/health/`, watch paths `/backend/**` y `/gis/**`, sin dominio público;
    - `frontend`: carpeta raíz `/frontend`, `Dockerfile.prod`, `PORT=8080`, verificación de salud `/`, dominio público.
  - Problema en el primer despliegue: el pre-deploy (`migrate`) falló con `password authentication failed for user "foodmap_user"`. La red privada funcionaba (resolvió `db.railway.internal` por IPv6 e IPv4), pero la contraseña guardada en el primer arranque de PostgreSQL no coincidía con la variable actual. Se corrigió sin borrar datos con `ALTER USER … PASSWORD '$POSTGRES_PASSWORD'` desde la consola de `db`, y el *Redeploy* del backend pasó. Agregado a la tabla de problemas de la guía.
  - Datos cargados por el usuario desde la consola del backend: `importar_gis` y `validar_datos`; superusuario creado por el usuario.
- Probado contra **https://frontend-foodtracker.up.railway.app**:
  - `curl`:
    - la aplicación: 200;
    - HTTP → HTTPS: 301;
    - `/api/health/`: `{"status":"ok","database":"ok","postgis":"3.4.3"}`;
    - API: 3 zonas, 349 senderos, 13 establecimientos y 13 superficies;
    - MOD-008: `validado`, foto con URL `https://…/media/fotos/MOD-008_01.jpeg` (200, `image/jpeg`);
    - senderos con gzip: 22,7 KB;
    - `/admin/` → inicio de sesión; CSS del Admin: 200;
    - cabeceras: `Strict-Transport-Security: max-age=86400`, cookie `csrftoken` con `Secure`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`.
  - Mismos resultados que la PC: el hash del JSON de `analisis/superficies/`, `analisis/cercanos/?…&radio=300` y `superficies/?zona=MOD` es igual en la nube y en desarrollo.
  - E2E contra la nube (`URL_APP=https://frontend-foodtracker.up.railway.app`): `65 passed (3.2m)`, 1 omitida (la de siempre). Las capturas regeneradas se descartaron.
  - Usuario (confirmado por texto, sin capturas):
    - desde su celular, con la ubicación real (HTTPS): el navegador pide permiso y funcionan "Mi ubicación", "Más cercano", "Radio" y la foto de la ficha. Cierra el pendiente de CU-07 de la 8.1;
    - Django Admin: inicia sesión y muestra los establecimientos.
- Aprobación del usuario: plan y decisiones 1–8 aprobados; omisión de 8.3 y 8.4 y 8.5 a cargo de otro encargado, por decisión del autor.

---

## Tarea 8.2 — Validar información geográfica ✅

**Fecha:** 2026-12-04 · **Equipo:** PC de escritorio (Docker). Informe completo en `docs/tests/validacion_geografica.md`.

### Decisiones aprobadas (ADR-64)

1. Comando `python manage.py validar_datos` en el backend: comprobaciones en PostGIS con informe ERROR / AVISO / INFO y código de salida 1 si hay errores. No modifica datos. Grupos: geometría, topología, atributos, consistencia con `gis/geojson/` y los CSV, y exactitud posicional del GPS de campo.
2. Pruebas con datos ficticios que siembran cada tipo de error.
3. Ejecutarlo sobre los datos reales y decidir con el usuario el estado de validación de cada establecimiento.
4. Comprobación independiente en QGIS ("Comprobar validez") sobre las 4 capas de PostGIS, hecha por el usuario.
5. Cerrar en el roadmap las tareas 3.3–3.6, cuyos datos ya existían, citando las evidencias.
6. Informe `docs/tests/validacion_geografica.md`.

- Implementado:
  - `backend/apps/spatial/management/commands/validar_datos.py` (nuevo, con los `__init__.py` del paquete). Opciones `--origen` (por defecto `gis/` del repositorio; en Docker, `-v ./gis:/gis`) y `--sin-fuentes`. Las operaciones de superposición omiten las geometrías inválidas, que ya son ERROR (PostGIS fallaría con ellas).
  - `backend/apps/spatial/test_validacion.py` (nuevo): 15 pruebas (P-VAL-01 a 15).
  - `backend/apps/spatial/tests.py`: P-API-41 hace el `EXPLAIN` sin las uniones con zona y categoría (ver "Problema encontrado").
  - Datos, por decisión del usuario (2026-12-04):
    - `horarios.csv`: MOD-008 atiende los sábados de 09:00 a 13:00 (dato informado por el autor). Su observación dice ahora "horario del sábado de 09:00 a 13:00, informado por el autor el 2026-12-04".
    - `establecimientos.csv`: los 13 en `estado_validacion = validado` (el único candidato a `con_dudas` era MOD-008, por el horario); punto agregado antes de "Ubicación corregida…" en 7 observaciones. El diff solo trae esos cambios.
    - Flujo regenerado: `establecimientos_a_geojson.py` (0 errores, 13 avisos de precisión GPS), `exportar_geojson.py` (378 geometrías válidas en PostGIS; el manifiesto solo cambia la fecha) e `importar_gis` (1 horario creado).
  - `docs/tests/validacion_geografica.md` (nuevo); `pruebas_api.md` (sección 4.7 y problema de P-API-41); ADR-64; ROADMAP (Fase 3 y 8.2).
- Probado:
  - Backend: `Ran 95 tests … OK` con `gis/` montado; sin montarlo, 86 OK y 9 omitidas en 6 ejecuciones seguidas.
  - `validar_datos` con los datos reales, antes de las decisiones: **0 errores**, 5 avisos, 27 informativos.
  - Después de las decisiones: **0 errores**, 4 avisos (MOD-002 a 005 con el 88–94 % de la superficie fuera del límite OSM, permitido por ADR-36; las observaciones dicen que están sobre la acera), 27 informativos; código de salida 0.
    - 378 geometrías válidas con SRID 4326; sin duplicados; las 13 entradas dentro de su zona; superficies sin superposición.
    - Base igual a `gis/geojson/` (diferencia máxima 0,00 cm) y a los CSV (74 horarios, 2 precios, 13 fotos, 13 códigos).
    - GPS de campo a 3,10–21,04 m de la ubicación corregida (media 11,22 m, 10 establecimientos); coincide con el desplazamiento anotado al corregir en las tareas 4.2 y 4.3.
  - API: `/api/establecimientos/MOD-008/` devuelve `validado`, el sábado de 09:00 a 13:00 y la observación nueva.
  - QGIS "Comprobar validez" (GEOS) en las 4 capas de PostGIS (`localhost:5434`), ejecutado por el usuario: todas válidas y 0 errores (3 zonas, 349 senderos, 13 ubicaciones, 13 superficies; confirmado por el usuario, sin captura).
  - Regresión e2e (Playwright) con los datos nuevos: `65 passed (3.5m)`, 1 omitida (la de siempre). Las capturas que regeneró se descartaron: la evidencia de la 8.1 queda la de su commit.
- Problema encontrado: al agregar las pruebas nuevas, P-API-41 (índice espacial en el radio, tarea 5.7) falló en 3 de 5 ejecuciones de la suite completa. Aislada pasaba, y sin las pruebas nuevas, 4 de 4. Con las uniones a zona y categoría, el planificador podía recorrer la tabla por el índice de `categoria_id`, según las estadísticas del momento. Se hizo el `EXPLAIN` sin esas uniones: así comprueba que el filtro de radio usa el índice espacial. Después, 7 de 7 ejecuciones OK. No es un defecto de la API.
- Fase 3 cerrada: 3.3–3.6 ✅ en el roadmap, con las evidencias de la tarea 3.3, el control cruzado OSM y esta tarea.
- Aprobación del usuario: plan y decisiones 1–6 aprobados; horario de MOD-008 y corrección de erratas indicados por el usuario.

---

## Tarea 8.1 — Realizar pruebas funcionales ✅

**Fecha:** 2026-12-04 · **Equipo:** PC de escritorio (Docker para la aplicación; pruebas en Windows).

### Decisiones aprobadas (ADR-63)

1. Redactar los casos de uso CU-01 a CU-12 (`docs/requirements/casos_de_uso.md`) a partir de los módulos M01–M06 y de lo construido, indicando que se escribieron en la 8.1 (no son la lista original de la 1.3). Aprobados por el usuario antes de escribir las pruebas.
2. Informe `docs/tests/pruebas_funcionales.md`: casos de prueba por caso de uso (flujo principal y alternos), resultado esperado obtenido de la API, evidencia y trazabilidad.
3. Automatizar con Playwright 1.65.2 en `e2e/`, con el Chrome instalado, en escritorio y celular, con la ubicación simulada en puntos de la base.
4. Manuales: CU-12 (Django Admin, con la cuenta del administrador) y revisión del autor; la ubicación real del celular queda para la 8.6 (HTTPS). Regresión del backend.
5. Defectos con ID y severidad, corregidos en commits aparte; fuera de alcance: rendimiento, seguridad, accesibilidad con herramientas, Firefox y Safari, validación de geometrías (8.2).

- Implementado:
  - `docs/requirements/casos_de_uso.md` (nuevo): actores, resumen y los 12 casos con precondición, flujo principal, flujos alternos (con los mensajes copiados del código) y postcondición.
  - `e2e/` (nuevo): `package.json` (`@playwright/test` 1.65.2 y `@types/node` 26.6.11, versiones exactas; `npm install` agregó 5 paquetes), `playwright.config.ts` (Chrome instalado, proyectos `escritorio` y `movil`), `tsconfig.json` (solo editor) y `tests/`: `apoyo.ts` (puntos, consultas a la API, formatos, navegación, evidencias) y cinco archivos `cuNN-….spec.ts` con 33 casos de prueba.
  - `docs/tests/pruebas_funcionales.md` (nuevo) y `docs/tests/evidencias/8.1/` (49 capturas JPEG, 5,1 MB).
  - `.gitignore`: `e2e/test-results/` y `e2e/playwright-report/`. `README.md`: carpeta `e2e/` y cómo ejecutar las pruebas.
  - ADR-63; nota de los casos de uso en `diseno_interfaz.md`.
- Ajustes de las pruebas durante su escritura (no son defectos de la aplicación): en el celular el indicador de la API está oculto (se espera a los marcadores); los senderos llegan después que los marcadores (se espera a que se dibujen); el encuadre inicial es animado (se espera a que el mapa quede quieto); con la zona completa a la vista las superficies son diminutas y su marcador las tapa (se acerca con la rueda antes de pasar el cursor); los avisos de lista vacía se repiten en el mapa (se busca en el panel); el pane del radio tiene dos trazos (se cuenta el punteado); mientras llegan las distancias la lista muestra "…" (se espera la primera distancia). Las capturas pasaron de PNG (26 MB) a JPEG (4,9 MB).
- Probado:
  - Playwright, ejecución final (2026-12-04, 10:35–10:39): `65 passed (3.4m)`, `1 skipped` (CP-01.3 en el celular: pasar el cursor no existe en pantallas táctiles). 33 casos de prueba de CU-01 a CU-11, cada uno en escritorio y celular.
  - Ejecuciones previas completas, ya con las pruebas en su forma final: 65 aprobadas y 1 omitida, dos veces seguidas (3,4 min cada una).
  - Backend: `Ran 80 tests … OK` con los datos reales montados.
  - Observaciones OBS-01 a OBS-04 y pendientes en la sección 7 del informe. Defectos: ninguno.
  - CU-12 manual en Django Admin, ejecutado por el usuario (confirmado por el usuario, 2026-12-04, sin capturas):
    - CP-12.1: con contraseña incorrecta no permite el ingreso.
    - CP-12.2: el filtro Módulos + Cafetería muestra las 5 cafeterías (la búsqueda "busch" no se informó por separado).
    - CP-12.3: MOD-002 muestra el mapa, los registros relacionados y el área de solo lectura.
    - CP-12.4: el código VAL-099 en la zona MOD se rechaza.
  - Con esto, los 12 casos de uso tienen pruebas ejecutadas. Pendiente para la 8.6: la ubicación real desde un celular (requiere HTTPS).
- Aprobación del usuario: plan y decisiones 1–5 aprobados; casos de uso aprobados.

---

## Tarea 7.5 — Visualizar superficies ✅

**Fecha:** 2026-12-04 · **Equipo:** PC de escritorio (Docker).

### Decisiones aprobadas (ADR-62)

1. Fuente: `/api/analisis/superficies/`, pedida una vez al abrir Análisis; sin depender de la ubicación; siempre las tres zonas, con la del selector resaltada.
2. Columnas: zona (con cuántos establecimientos tienen superficie), área del predio (m² y ha), superficie ocupada (m²) y % del predio, más una fila Total; Campo, "Sin establecimientos relevados".
3. Detalle por zona: al tocarla, sus establecimientos ordenados por área (`/api/superficies/?zona=`), con "estimado" según el criterio (ADR-36); tocar uno abre su ficha.
4. Notas de método (EPSG:32720, suma sin recortar con el límite del predio, contornos estimados) y mensaje si la API falla.
5. Fuera de esta tarea: gráficos, exportar a CSV, áreas por sector, medir sobre el mapa y cambiar el selector desde la tabla.

- Implementado:
  - `features/analisis/useSuperficies.ts` (nuevo): `useSuperficiesPorZona()` y `useSuperficiesDeZona(zona)`; cada respuesta se guarda en memoria para la sesión (la pestaña se desmonta al cambiar) y los errores no, para reintentar.
  - `features/panel/SuperficiesHerramienta.tsx` (nuevo): tabla con fila Total, zonas desplegables (botón con `aria-expanded`), detalle ordenado por área y notas.
  - `lib/formato.ts`: `numero`, `hectareas` y `porcentaje`.
  - `AnalysisTab.tsx`: reemplaza la tabla de muestra. `SidePanel.tsx`: quita el aviso "En desarrollo" y pasa la zona y los establecimientos. `App.tsx`: pasa los establecimientos ya cargados.
  - ADR-62 y `diseno_interfaz.md`.
- Ajuste tras la primera captura sin ventana: las cifras se partían ("347.429,7" / "m²") y el triángulo ▶ se veía como emoji en Windows. La unidad pasó al encabezado ("Predio (m²)", "Ocupada (m²)"), las celdas no se parten, hay separación entre columnas y la flecha es un SVG.
- Probado:
  - `tsc -b`, `npm run lint` (0 avisos, 0 errores) y `npm run build` sin errores.
  - Chrome sin ventana (1133×890):

    | Zona | Predio | Ocupada | % | API | % a mano |
    |---|---|---|---|---|---|
    | Módulos (resaltada) | 347.429,7 · 34,7 ha | 3.031,1 | 0,87 % | igual | 0,8724 % |
    | Campo | 119.897,7 · 12,0 ha | — | — | 0 establecimientos | — |
    | Vallecitos | 348.628,1 · 34,9 ha | 482,7 | 0,14 % | igual | 0,1385 % |
    | Total | 815.955,5 · 81,6 ha | 3.513,8 | 0,43 % | suma de las filas | 0,4306 % |

    - Detalle de Módulos: 11 filas de MOD-007 (1.740,4 m²) a MOD-001 (21,3 m²); suman 3.031,0 m² frente a 3.031,1 m² de la fila: cada área llega redondeada a 0,1 m² y la fila es la suma sin redondear (la suma de `/api/superficies/?zona=MOD` da también 3.031,0). Cuatro marcados "estimado" (MOD-001, 006, 008 y 009, igual que la API) y la nota "4 contornos estimados…".
    - Detalle de Vallecitos: 2 filas que suman 482,7 m². Abrir una zona cierra la otra; Campo no se despliega.
    - Con el selector en Vallecitos, se resalta su fila.
    - Tocar Comedor Universitario (MOD-007) abre su ficha con el mismo valor, 1.740,4 m².
    - Peticiones: al volver de Explorar a Análisis no se repite ninguna. En desarrollo cada una aparece dos veces porque `StrictMode` (en `main.tsx`) monta los efectos dos veces y cancela la primera; pasa igual con las capas del mapa.
  - Revisión del usuario en el navegador (confirmado por el usuario, 2026-12-04):
    - La tabla muestra las tres zonas y el Total, con Módulos resaltada.
    - Campo dice "Sin establecimientos relevados".
    - El detalle de Módulos lista sus 11 establecimientos ordenados por área, con los cuatro "estimado" y la nota.
    - Tocar uno abre su ficha y el área coincide con la de la lista.
- Con la 7.5 se completa la fase 7 (análisis espacial: tareas 7.1 a 7.5).
- Aprobación del usuario: plan y decisiones 1–5 aprobados.

---

## Tarea 7.4 — Buscar establecimientos por radio ✅

**Fecha:** 2026-12-04 · **Equipo:** PC de escritorio (Docker).

### Decisiones aprobadas (ADR-61)

1. Usar `/api/analisis/cercanos/?radio=` (ST_DWithin en EPSG:32720 con el índice GiST, ADR-52).
2. Controles: deslizador de 50 a 1000 m (paso 50, 300 por defecto), selector de categoría y búsqueda solo al tocar el botón; sin ubicación, botón desactivado con la nota de la 7.3.
3. Mapa: círculo del radio (`L.circle` en metros, punteado, etiqueta "Radio de 300 m") con encuadre; cambio de zona si los resultados son de otra; el círculo se quita con una lectura de ubicación nueva, otra búsqueda o "Quitar".
4. Resultados en Análisis: "N resultados a menos de R m", lista ordenada por distancia y fila que abre la ficha; mensaje sin resultados; nota de los ocultos por los filtros de Explorar; "≈" y nota con precisión baja.
5. Fuera de esta tarea: buscar desde un punto tocado en el mapa, radio a pie por senderos, radio mayor que 1 km y la tabla de superficies (7.5).

- Implementado:
  - `features/analisis/useRadio.ts` (nuevo): `buscar(radio, categoria)` pide `/analisis/cercanos/` con `lat`, `lon`, `radio` y `categoria` (sin ella si es "todas"), cancela la búsqueda anterior y guarda el resultado con el número de lectura de ubicación y un número de búsqueda; `quitar()` lo borra. `alEncontrar` permite a App cambiar de zona.
  - `features/map/layers/CapaRadio.tsx` (nuevo): `Circle` en metros (pane 425, no interactivo, punteado) y etiqueta permanente en el borde norte; `fitBounds` del círculo tras 250 ms con 40 px de margen (zoom máx. 18).
  - `features/panel/RadioHerramienta.tsx` (nuevo): deslizador, selector, botón, resumen con "Quitar", notas (ocultos, precisión baja) y lista de resultados.
  - `features/panel/Herramienta.tsx` y `analisisComun.ts` (nuevos): piezas que comparten las herramientas de Análisis (marco de herramienta, selector de categoría, nota sin ubicación, clases de botones, plurales); `AnalysisTab.tsx` las usa en lugar de sus copias locales.
  - `App.tsx`, `SidePanel.tsx` y `MapView.tsx`: conexión; los códigos visibles en el mapa salen de la lista de Explorar; el aviso "En desarrollo" queda solo para la 7.5.
  - ADR-61 y `diseno_interfaz.md`.
- Probado:
  - `tsc -b`, `npm run lint` (0 avisos, 0 errores) y `npm run build` sin errores.
  - Chrome sin ventana (protocolo de depuración, posición simulada en la entrada de MOD-006, -17.776162, -63.194456, ±15 m; ventana 1133×890):

    | Búsqueda | Filas (API) | Círculo dibujado vs escala | Zoom |
    |---|---|---|---|
    | 50 m | 1: MOD-006 0 m | 88,0 px = 88,0 px | 18,00 |
    | 300 m | 7: la última, MOD-002 a 275 m | 157,0 px = 157,0 px | 16,25 |
    | 1000 m | 11: la última, MOD-010 a 776 m | 155,6 px = 155,6 px | 14,50 |
    | 300 m, Cafetería | 2: MOD-008 155 m y MOD-009 241 m | 157,0 px = 157,0 px | 16,25 |

    - Los conteos coinciden con la API (1, 7, 11 y 2). En los cuatro casos el círculo queda dentro del área libre del mapa (749×838) y la etiqueta dice el radio buscado.
    - "Quitar": desaparecen el círculo y la lista.
    - Tocar la última fila (Chicken Salsa Express) abre su ficha.
    - Con el buscador de Explorar en "busch" (5 marcadores), 300 m da los 7 resultados y la nota "3 están ocultos en el mapa por los filtros de Explorar." (MOD-006, MOD-008 y MOD-009 no están en "busch", comprobado contra la API).
  - Revisión del usuario en el navegador, con la posición simulada en la entrada de MOD-006 (confirmado por el usuario, 2026-12-04):
    - 300 m: círculo con "Radio de 300 m" y 7 resultados, el último MOD-002 a 275 m.
    - 300 m con Cafetería: 2 resultados.
    - 50 m: 1 resultado.
    - "Quitar" borra el círculo y la lista.
    - Tocar una fila abre su ficha.
- Aprobación del usuario: plan y decisiones 1–5 aprobados.

---

## Tarea 7.3 — Encontrar establecimiento más cercano ✅

**Fecha:** 2026-12-03 · **Equipo:** PC de escritorio (Docker).

### Decisiones aprobadas (ADR-60)

1. Usar `/api/analisis/mas-cercano/` (la operación espacial de la 7.3), no el primero de la tabla de la 7.2.
2. Selector de categoría ("Cualquier categoría" o una de las cuatro); busca en las tres zonas; sin resultados, "No hay … relevados".
3. Resaltado: el resultado pasa a ser el elegido, línea punteada desde la ubicación con la distancia y encuadre de los dos puntos; la línea desaparece al elegir otro local o actualizar la ubicación.
4. Tarjeta del resultado en Análisis con "Ver ficha"; el panel se queda en Análisis; sin ubicación, botón desactivado con "Activa tu ubicación arriba".
5. Fuera de esta tarea: "estás en tal predio" (endpoint nuevo con `ST_Contains`), recorrido por senderos (pgRouting) y radio (7.4).

- Implementado:
  - `features/analisis/useMasCercano.ts` (nuevo): `buscar(categoria)` pide la ruta (sin `categoria` si es "todas"), cancela la búsqueda anterior, trata el 404 como "ninguno" y llama a `alEncontrar` (App elige el resultado con origen `'analisis'`). El resultado se guarda con el número de lectura de ubicación y un número de búsqueda (para volver a encuadrar si se repite).
  - `features/map/layers/CapaMasCercano.tsx` (nuevo): `Polyline` punteada (pane 435, no interactiva) con tooltip permanente "155 m en línea recta"; sin línea con menos de 1 m; `fitBounds` de los dos puntos tras 250 ms (zoom máx. 18).
  - `seleccion.ts`: origen `'analisis'`. `EnfoqueSeleccion.tsx`: no desplaza con ese origen. `SidePanel.tsx`: con ese origen no cambia a la Ficha; aviso "En desarrollo" solo para 7.4 y 7.5.
  - `AnalysisTab.tsx`: herramienta con selector, botón, nota sin ubicación y tarjeta (marcada mientras siga elegida) con "Ver ficha".
  - `MapView.tsx` y `App.tsx`: conexión; la línea solo mientras el resultado sea el elegido.
  - ADR-60 y `diseno_interfaz.md`.
- Probado:
  - `tsc -b`, `npm run lint` (0 avisos, 0 errores) y `npm run build` sin errores.
  - Leaflet (`node_modules/leaflet/src/map/Map.js`): `setView`, que usa `fitBounds`, llama a `_stop()`: el encuadre de los dos puntos detiene la animación del cambio de zona.
  - API desde la entrada de MOD-006 (-17.776162, -63.194456): sin filtro → MOD-006 0 m; cafetería → MOD-008 154,6 m; restaurante → MOD-005 208,3 m; comedor → MOD-006 0 m; kiosco → 404 "Ningún establecimiento cumple los filtros."; cafetería + kiosco → MOD-008.
  - API desde VAL-001 (-17.698906, -63.148188, tomada de la base): sin filtro → VAL-001 0 m; cafetería → VAL-002 108,8 m; restaurante → MOD-002 9581,8 m.
  - Revisión del usuario en el navegador, con la posición simulada en la entrada de MOD-006 (confirmado por el usuario):
    - Cualquier categoría: Comedor Gabrieleño a 0 m.
    - Cafetería: línea recta a 155 m.
    - Kiosco: aparece el aviso de que no hay kioscos.
    - Elegir otro local quita la línea.
  - Punto 5 (desde VAL-001, zona Vallecitos, restaurante): el usuario vio Chicken Salsa Express a 9,6 km, pero el mapa no quedó bien encuadrado (captura: zoom ~18 cerca de MOD-002). Diagnóstico con Chrome sin ventana manejado por el protocolo de depuración (perfil temporal, `Emulation.setGeolocationOverride`), registrando cada llamada de Leaflet que mueve el mapa:
    - El encuadre de los dos puntos sí detiene la animación del cambio de zona (`fitBounds` → `_stop`, ~340 ms después) y termina en zoom 13,25.
    - Problema 1, corregido aquí: `fitBounds` dejaba los extremos justo en el borde del área libre; el marcador de MOD-002 quedaba cortado bajo la escala. Ahora `opcionesDeEncuadre(map, extra)` admite un margen adicional y este encuadre suma 40 px.
    - Problema 2, defecto de la 6.6 corregido en un commit aparte (`3db89a5`, ver la tarea 6.6): tras cambiar de zona, el mapa quedaba sin marcadores.
    - Tras las dos correcciones (captura sin ventana): selector en Módulos, zoom 13,25, ubicación y MOD-002 resaltado a la vista, línea con "9,6 km en línea recta"; los 11 marcadores de Módulos en su posición (MOD-002 en el píxel esperado, 112,693); "Ver ficha" no mueve el mapa.
    - La vista con zoom ~18 de la captura del usuario no se pudo reproducir.
    - Repetición del punto 5 en el navegador del usuario, con la simulación activa (confirmado por el usuario, 2026-12-04): Chicken Salsa Express a 9,6 km y encuadre correcto.
  - Prueba con la ubicación real (captura del usuario, 2026-12-04): la simulación de DevTools estaba desactivada ("No invalidar") y Chrome entregó una ubicación aproximada por red, con precisión ±20.000 m, en el centro de Santa Cruz. Restaurante más cercano: Masa Urbana a "≈ 1,5 km". Se comprobó el camino de precisión baja: aviso en Análisis, "≈" en la tarjeta y en el tooltip de la línea, encuadre con los dos extremos a la vista y los marcadores de Módulos visibles tras el cambio de zona (corrección `3db89a5`).
  - `tsc`, lint y build sin errores tras las correcciones.
- Aprobación del usuario: plan y decisiones 1–5 aprobados.

---

## Tarea 7.2 — Calcular distancias ✅

**Fecha:** 2026-12-03 · **Equipo:** PC de escritorio (Docker).

### Decisiones aprobadas (ADR-59)

1. Una sola petición a `/api/analisis/cercanos/?lat=&lon=` por lectura de ubicación, sin filtros, guardada como tabla código → distancia (`useDistancias` en `App`); la usan la lista y la ficha. No se calcula en JavaScript.
2. Con la ubicación activa, la lista se ordena por distancia y el contador dice "· por distancia"; sin ubicación, el orden por código de siempre.
3. Formato: metros enteros hasta 1 km, km con un decimal desde ahí, "≈" con precisión baja; en la ficha "en línea recta desde tu ubicación".
4. Estados: sin ubicación la lista no muestra la columna y la ficha ofrece "Activar mi ubicación"; "…" mientras calcula; error de la API explicado en la ficha.
5. Fuera de esta tarea: el más cercano (7.3), el radio (7.4), la distancia en los tooltips del mapa y la distancia por los senderos (pgRouting, fuera de alcance).

- Implementado:
  - `features/ubicacion/useDistancias.ts` (nuevo): pide la ruta con `conParametros()`, cancela con `AbortController` si llega otra lectura, guarda el resultado junto con el número de lectura y deduce "sin_ubicacion" y "calculando" al renderizar (sin `setState` síncrono en el efecto, como `useFicha`). Mientras la ubicación se actualiza se conserva la lectura anterior y no se vuelve a pedir.
  - `lib/formato.ts`: `distancia(valor, aproximada)`.
  - `ExploreTab.tsx`: orden por distancia (empate o sin dato: por código), columna con la distancia (o "…"), sin el marcador "— m" de la maqueta; contador "· por distancia".
  - `DetailTab.tsx`: componente `Distancia` ("155 m en línea recta desde tu ubicación", "calculando…", error, "buscando tu ubicación…" o el botón "Activar mi ubicación").
  - `SidePanel.tsx` y `App.tsx`: pasan las distancias y la ubicación.
  - ADR-59 y `diseno_interfaz.md`.
- Probado:
  - `tsc -b`, `npm run lint` (0 avisos, 0 errores) y `npm run build` sin errores.
  - `distancia()` en el contenedor con 7 casos: 0 → "0 m"; 154,6 → "155 m"; 999,4 → "999 m"; 999,6 → "1,0 km"; 9854,7 → "9,9 km"; 9961,8 → "10,0 km"; 850,2 con precisión baja → "≈ 850 m".
  - API con la entrada de MOD-006 (-17.776162, -63.194456), 3057 bytes: MOD-006 0 m, MOD-008 154,6, MOD-005 208,3, MOD-004 220,7, MOD-009 241, MOD-003 269,1, MOD-002 274,9, MOD-001 306,8, MOD-007 443,6, MOD-011 748,9, MOD-010 775,6, VAL-001 9854,7, VAL-002 9961,8 m.
  - Revisión del usuario en Chrome (capturas), con la posición simulada en la entrada de MOD-006 (precisión 15 m):
    - Sin ubicación: la lista de Explorar sin columna de distancias y con el contador "11 resultados" (sin "por distancia"); la ficha de MOD-006 con "Distancia: Activar mi ubicación".
    - Con ubicación: lista con "· por distancia" y las 13 filas en el mismo orden y con los mismos valores que la API (Comedor Gabrieleño 0 m, Cafe Cero 155 m, Masa Urbana 208 m, Pollo Ceci-Bel 221 m, Economia 241 m, ABC Burger 269 m, Chicken Salsa Express 275 m, MOD-001 307 m, Comedor Universitario 444 m, Fit Bar 749 m, MOD-010 776 m, Comedor Facultativo 9,9 km, VAL-002 10,0 km); el elegido sigue marcado.
    - Ficha de MOD-008: "Distancia: 155 m en línea recta desde tu ubicación".
    - Pestaña Red: una sola petición a `cercanos` (confirmado por el usuario).
- Aprobación del usuario: plan y decisiones 1–5 aprobados.

---

## Tarea 7.1 — Implementar geolocalización ✅

**Fecha:** 2026-12-03 · **Equipo:** PC de escritorio (Docker).

### Decisiones aprobadas (ADR-58)

1. Estado compartido en `App` con el hook `useUbicacion` (inactiva, buscando, activa, error), como la selección de la 6.4.
2. Permiso solo a pedido del usuario ("Mi ubicación" en el mapa o "Activar mi ubicación" en Análisis), nunca al cargar. Una lectura por pedido con alta precisión, 15 s de límite y 30 s de antigüedad máxima; sin seguimiento continuo. La posición no se guarda.
3. En el mapa, punto oscuro con borde blanco y círculo de precisión; tooltip "Tu ubicación · precisión ±N m" (aviso si es > 100 m); el mapa se acerca con los márgenes de la 6.4; el botón cambia mientras busca y con la ubicación activa.
4. Errores en español, sobre el mapa y en Análisis: permiso denegado, conexión no segura (HTTPS), sin señal o tiempo agotado.
5. Fuera de esta tarea: distancias (7.2), "estás en tal predio" (se puede proponer en la 7.3) y HTTPS en desarrollo para el celular (despliegue, 8.6).

- Implementado:
  - `features/ubicacion/useUbicacion.ts` (nuevo): `useUbicacion()` devuelve `ubicacion`, `ubicar` y `descartarError`; comprueba `window.isSecureContext` y la existencia de `navigator.geolocation` antes de pedir; ignora un segundo toque mientras busca; mientras actualiza conserva la lectura anterior; cada lectura lleva un número `n` para volver a acercar el mapa. `posicionDe()` y `PRECISION_BAJA_M` (100 m).
  - `features/map/layers/CapaUbicacion.tsx` (nuevo): `Circle` (radio en metros, pane 440, debajo de los marcadores y sin interacción) y `CircleMarker` de 7 px (pane 640, encima de los marcadores) con tooltip; `fitBounds` del círculo (mínimo 40 m de radio, zoom máx. 18) con `opcionesDeEncuadre` y sin animación si el sistema pide reducir el movimiento.
  - `LocateButton.tsx`: activo; `aria-label`/`title` según el estado ("Mostrar…", "Buscando…", "Actualizar mi ubicación"); ícono que late mientras busca (`motion-safe`) y con el centro relleno en verde cuando está activa.
  - `MapView.tsx`: dibuja la ubicación (no está en la leyenda ni se filtra por zona) y el aviso de error con botón para cerrarlo.
  - `AnalysisTab.tsx`: bloque "Tu ubicación" con el estado (`role="status"`), la precisión y la hora de la lectura, y el botón "Activar / Actualizar mi ubicación" o "Intentar de nuevo". `SidePanel.tsx`: aviso "En desarrollo" ajustado a las tareas 7.3 a 7.5. `App.tsx`: estado compartido.
  - ADR-58, `diseno_interfaz.md`; ROADMAP: fase 6 ✅ (sus 8 tareas ya lo estaban) y fase 7 🔄.
- Probado:
  - `tsc -b`, `npm run lint` (0 avisos, 0 errores) y `npm run build` sin errores.
  - Revisión del usuario en Chrome, en `http://localhost:5173`:
    - Al recargar la página no aparece ningún aviso de ubicación (confirmado por el usuario): el permiso se pide solo al tocar el botón.
    - Permiso bloqueado (captura): aviso sobre el mapa con botón para cerrarlo; en Análisis, el mismo mensaje y "Intentar de nuevo".
    - Posición simulada con DevTools → Sensors en la entrada de MOD-006, tomada de la base (-17.776162, -63.194456), precisión 15 m (capturas): punto encima del marcador y círculo de ±15 m debajo; el mapa se acercó; botón con el centro relleno en verde; tooltip "Tu ubicación · Precisión: ±15 m"; Análisis "Activa · precisión ±15 m · 11:42 p. m." y botón "Actualizar mi ubicación".
  - Problema encontrado en la revisión y corregido: el aviso decía "desde el candado de la barra de direcciones", pero en `localhost` y en las versiones recientes de Chrome el ícono no es un candado. Ahora dice "desde el ícono a la izquierda de la dirección (configuración del sitio)"; `tsc` y lint sin errores tras el cambio, y la captura de Análisis ya muestra el texto nuevo.
  - No probado: el celular por HTTP (aviso de conexión segura). La prueba real en el celular queda para el despliegue con HTTPS (8.6).
- Aprobación del usuario: plan y decisiones 1–5 aprobados.

---

## Tarea 6.8 — Adaptar interfaz a dispositivos móviles ✅

**Fecha:** 2026-12-03 · **Equipo:** laptop del trabajo (el frontend corre sin Docker).

Se hace antes de la 6.3, 6.4, 6.6 y 6.7 porque es lo único de la fase 6 que no necesita la API. Si esas tareas agregan controles, deben respetar estas reglas (documentadas en `docs/planning/diseno_interfaz.md`).

### Situación inicial (medida en Edge)

1. Celular en horizontal (844 × 390): usaba la distribución de escritorio; panel y leyenda abierta dejaban el mapa en 460 × 342 px con la mitad tapada, y el encuadre reservaba 250 px fijos para la leyenda.
2. Controles chicos para el dedo: selector de zona 24 px de alto, zoom 30 × 30, mi ubicación 34 × 34, categorías 34 y botón de la leyenda 36 (cumplen el mínimo de WCAG 2.5.8, 24 px, pero no los 44 px recomendados).
3. Buscador con letra de 14 px: Safari de iPhone amplía la página al tocarlo.
4. Sin zonas seguras: la barra de inicio del iPhone puede tapar la barra de la hoja.

Ya estaba bien: sin desplazamiento horizontal; en vertical el encabezado ocupa 80 px y la hoja abierta deja 40 % del mapa.

### Decisiones aprobadas

1. Leyenda plegada al abrir en pantallas de menos de 600 px de alto o 768 de ancho.
2. Encuadre que mide lo que de verdad tapa el mapa.
3. Botón para ocultar el panel lateral en pantallas anchas.
4. Controles de 44 px en pantallas táctiles (`pointer: coarse`) y angostas; con mouse en escritorio, sin cambios.
5. Buscador con letra de 16 px en móvil.
6. Zonas seguras (`viewport-fit=cover`, `env(safe-area-inset-*)`).
7. Escape cierra la hoja móvil y la leyenda.
8. Sin arrastre de la hoja con el dedo (posible mejora).

### Implementación

- `index.css`: variante `@custom-variant tactil` (táctil o < 768 px); botones de zoom de Leaflet de 44 px en esos casos; escala y atribución por encima de la hoja, sumando la zona segura.
- `index.html`: `viewport-fit=cover`.
- `AppHeader.tsx`: márgenes de zona segura y botón para ocultar o mostrar el panel lateral (`aria-expanded`, `aria-controls`), solo en pantallas anchas. Estado en `App.tsx`.
- `SidePanel.tsx`: se oculta en pantallas anchas según ese estado; Escape cierra la hoja móvil; alto y relleno inferior con la zona segura; pestañas de 44 px en táctil.
- `MapLegend.tsx`: plegada al abrir en pantallas bajas o angostas; Escape la cierra si el foco está dentro; botón y casillas de 44 px en táctil; atributo `data-leyenda` para el encuadre.
- `ZoneSelector.tsx`, `ExploreTab.tsx`, `LocateButton.tsx`: tamaños táctiles; el buscador pasa a 16 px; el botón de ubicación baja para quedar bajo los botones de zoom más grandes.
- `layers/EncuadreZona.tsx`: márgenes medidos en el momento (leyenda: reserva su ancho o su alto, lo que quite menos mapa; zoom a la izquierda; hoja abajo).
- `layers/AjusteTamano.tsx` (nuevo): `ResizeObserver` sobre el contenedor del mapa que llama a `invalidateSize()`; sin él, al ocultar el panel quedaban franjas sin teselas (Leaflet solo se entera de los cambios de tamaño de la ventana).
- `MapView.tsx`: `zoomSnap` 0,25 (ver abajo).

### Error encontrado y corregido durante las pruebas

- En horizontal, con el panel oculto, Módulos ocupaba solo el **4 %** del mapa: con niveles de zoom enteros, si el predio no entra en uno, Leaflet baja un nivel completo y el predio se ve a la mitad de tamaño. Con `zoomSnap` 0,25 pasó al 12 % (Vallecitos, del 9 % al 25 %), y también mejoró en los demás tamaños (escritorio: Módulos del 26 % al 36 %). Los botones de zoom siguen saltando de a un nivel.

### Evidencias

- `tsc -b`, `oxlint` y `npm run build` (82 módulos): sin errores.
- Pruebas en Edge sin interfaz por el protocolo de depuración, con pantalla táctil simulada (`pointer: coarse`) en los tamaños de celular:

| Pantalla | Controles más chicos | Desplazamiento horizontal | Encuadre de las 4 zonas (completo y sin controles encima) |
|---|---|---|---|
| 360 × 640, táctil | 44 px (selector 51 × 44, zoom 44 × 44, ubicación 48 × 48, leyenda 240 × 44) | no | OK (Módulos 35 % del mapa) |
| 390 × 844, táctil | igual | no | OK (33 %) |
| 844 × 390, táctil | 44 px (además pestañas 122 × 44, categorías 88 × 44, buscador 351 × 44, botón del panel 44 × 44) | no | OK (22 %) |
| 1366 × 800, mouse | sin cambios: selector 28, zoom 30, ubicación 34, leyenda 36 | no | OK (36 %) |

  - Horizontal con el panel oculto: el mapa pasa de 460 × 326 a 844 × 326 px (84 % de la pantalla), con teselas cargadas hasta el borde derecho; el botón informa `aria-expanded="false"`; al mostrarlo vuelve a 460 px.
  - Escape (tecla real): cierra la hoja móvil (de 506 a 56 px, `aria-expanded="false"`) y la leyenda.
  - Buscador en móvil: letra de 16 px y 44 px de alto.
  - "Reducir movimiento" (pendiente de la 6.5): con la preferencia simulada, la posición del predio a los 120 ms ya es la final; en la prueba de control, sin la preferencia, a los 120 ms todavía se está moviendo.
  - Regresión de la 6.5 en escritorio: las cantidades por zona, el aviso de Campo, el teclado y el apagado de capas siguen iguales.
- No probado: un iPhone real (las zonas seguras solo se notan en un equipo con muesca) ni el gesto táctil real; Edge simula `pointer: coarse` y eventos táctiles.
- Durante las pruebas apareció un texto suelto (`wd`) en `App.tsx`, escrito sin querer en el editor; se borró con autorización del usuario.
- Aprobación del usuario: plan y decisiones 1–8 aprobados.

