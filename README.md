# UAGRM-FOODMAP
Sistema de Información Geográfica para la localización de lugares de comida y comedores de la UAGRM.

## Objetivo

Aplicación web interactiva para localizar, visualizar, consultar y analizar espacialmente los lugares de comida y comedores de la Universidad Autónoma Gabriel René Moreno, mediante datos vectoriales (puntos, líneas y polígonos), sistemas de referencia de coordenadas y operaciones espaciales.

## Alcance geográfico

1. Módulos universitarios de la UAGRM.
2. Campo Universitario de la UAGRM.
3. Vallecitos (sector cercano al aeropuerto Viru Viru).

## Stack tecnológico

| Capa | Tecnologías |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS, Leaflet, React Leaflet, OpenStreetMap |
| Backend | Python 3.12, Django, Django REST Framework, GeoDjango |
| Base de datos | PostgreSQL + PostGIS |
| Infraestructura | Docker, Docker Compose, Git, GitHub |
| Herramientas SIG | QGIS, GeoJSON, GeoPackage |

Sistemas de coordenadas: EPSG:4326 (almacenamiento), EPSG:32720 (cálculos métricos), EPSG:3857 (visualización).

## Estructura del repositorio

```
UAGRM-FOODMAP/
├── backend/     Backend Django + DRF + GeoDjango
├── frontend/    Frontend React + Vite + TypeScript + Tailwind
├── gis/         Datos geográficos: raw, processed, geojson, qgis, maps, scripts
├── docs/        Documentación: requisitos, diagramas, planificación, pruebas
├── e2e/         Pruebas funcionales de los casos de uso (Playwright)
├── .env.example Variables de entorno de referencia
├── CLAUDE.md    Contexto y reglas de trabajo
└── README.md
```

## Requisitos de desarrollo

| Herramienta | Versión de referencia |
|---|---|
| Git | 2.56 |
| Node.js / npm | 26.13 / 12.2 |
| Python | 3.12 |
| Docker + Docker Compose | Necesario para PostgreSQL/PostGIS y GeoDjango |

Configuración de variables de entorno: copiar `.env.example` a `.env` y completar los valores. El archivo `.env` no se versiona.

### Frontend (React + Vite)

```bash
cd frontend
npm install        # instala las dependencias según package-lock.json
npm run dev        # servidor de desarrollo en http://localhost:5173
npm run build      # verificación de tipos + build de producción en frontend/dist
npm run lint       # análisis estático con oxlint
```

> Desde la tarea 6.3 el mapa y el panel cargan los datos **desde la API**: el frontend pide `/api/...` a su propio origen y el servidor de Vite lo reenvía al backend (proxy en `vite.config.ts`; destino `API_PROXY_TARGET`, por defecto `http://localhost:8000`). **Sin el backend en marcha el mapa no muestra datos** (en la laptop, sin Docker, solo se puede compilar y revisar el código; ADR-54). Para probar desde un celular de la red local: agregar la IP de la PC a `DJANGO_ALLOWED_HOSTS` en `.env` y abrir `http://<IP>:5173`.

### Backend (Django + GeoDjango)

```powershell
# Crear el entorno virtual con Python 3.12 (en la laptop, Python no está en el PATH: usar la ruta completa)
& "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe" -m venv backend\.venv

# Instalar dependencias
backend\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt

# Opcional: activar el entorno (si la política de ejecución de PowerShell lo permite)
backend\.venv\Scripts\Activate.ps1
```

Django necesita las variables de entorno de `.env.example` (`DJANGO_SECRET_KEY` y `POSTGRES_*` son obligatorias). GeoDjango requiere las librerías GDAL, GEOS y PROJ, por lo que el backend se ejecuta mediante Docker (PC de escritorio).

### Entorno completo con Docker (PC con Docker Desktop)

```bash
cp .env.example .env          # completar valores reales (no se versiona)
docker compose config         # validar la configuración
docker compose up --build     # construir imágenes y levantar db, backend y frontend
docker compose exec backend python manage.py migrate          # aplicar migraciones
docker compose exec backend python manage.py createsuperuser  # usuario para Django Admin
docker compose down           # detener (los datos persisten en el volumen postgres_data)
```

| Servicio | Imagen / base | URL |
|---|---|---|
| db | `postgis/postgis:17-3.4` | `localhost:${POSTGRES_HOST_PORT}` (por defecto 5432; también para QGIS) |
| backend | `python:3.12-slim-trixie` + GDAL/GEOS/PROJ | http://localhost:8000 (estado: `/api/health/`; administración: `/admin/`) |
| frontend | `node:24-trixie-slim` | http://localhost:5173 |

> Si el equipo ya tiene un PostgreSQL nativo en el puerto 5432, definir otro puerto en `.env` (p. ej. `POSTGRES_HOST_PORT=5434`). Dentro de la red de Compose el backend siempre usa `db:5432`.
>
> El encabezado del frontend muestra el estado de la API ("API conectada · PostGIS x.y.z"). En Docker, Vite vigila los archivos por sondeo (`WATCH_POLLING`) para detectar los cambios hechos desde Windows.
>
> Pruebas del backend: `docker compose exec backend python manage.py test` (80 pruebas; las 9 con datos reales se ejecutan solo si se monta `gis/`: `docker compose run --rm -v ./gis:/gis backend python manage.py test`). Cobertura: `docker compose run --rm backend sh -c "coverage run --data-file=/tmp/.coverage manage.py test && coverage report --data-file=/tmp/.coverage"`. Informe con el catálogo de casos y los resultados: [docs/tests/pruebas_api.md](docs/tests/pruebas_api.md).

> Pruebas funcionales de los casos de uso (PC con la aplicación levantada): `cd e2e && npm install && npm test`. Usan el Google Chrome instalado (no descargan navegadores) y corren cada caso en escritorio y en celular. Casos de uso: [docs/requirements/casos_de_uso.md](docs/requirements/casos_de_uso.md); informe y evidencias: [docs/tests/pruebas_funcionales.md](docs/tests/pruebas_funcionales.md).

### Despliegue (producción)

Railway, con tres servicios (PostGIS, Django con gunicorn y nginx con el frontend compilado). Guía paso a paso y prueba local de la versión de producción (`docker-compose.prod.yml`): [docs/despliegue_railway.md](docs/despliegue_railway.md).

### Proyecto QGIS

Abrir `gis/qgis/uagrm_foodmap.qgs` con QGIS 3.44 o posterior. SRC del proyecto: EPSG:32720 (metros); las capas se almacenan en EPSG:4326. Usa rutas relativas, así que funciona en cualquier equipo con el repositorio clonado. El archivo `uagrm_foodmap_attachments.zip` debe quedar junto al `.qgs`. Estilos: `gis/qgis/estilos/predios.qml`, `establecimientos.qml`, `superficies_establecimientos.qml` y `senderos.qml`.

La capa de senderos (`gis/processed/senderos_osm.geojson`) se genera desde OpenStreetMap con PostGIS (recorte por predio, `ST_Dump` y longitudes en EPSG:32720). Requiere la PC con Docker:

```bash
docker compose up -d db
docker compose run --rm -v ./gis:/repo/gis -w /repo backend python gis/scripts/senderos_osm.py
```

Superficies en m² (EPSG:32720) de zonas y establecimientos (`gis/processed/superficies_zonas.csv` y `superficies_establecimientos.csv`). Se vuelven a calcular cada vez que cambia una capa:

```bash
docker compose run --rm -v ./gis:/repo/gis -w /repo backend python gis/scripts/calcular_superficies.py
```

**API REST** (solo lectura; en el navegador, cada URL muestra la API navegable de DRF):

| Endpoint | Contenido |
|---|---|
| http://localhost:8000/api/ | Lista de endpoints |
| `/api/zonas/` · `/api/zonas/{codigo}/` | Predios (GeoJSON MultiPolygon, con `area_m2`) |
| `/api/senderos/` | Vías internas (GeoJSON LineString, con `longitud_m`) |
| `/api/establecimientos/` · `/api/establecimientos/{codigo}/` | Puntos para el mapa · ficha completa (horarios, precios, fotos, `superficie_m2`) |
| `/api/superficies/` | Superficie de cada local (GeoJSON MultiPolygon, con `area_m2`) |
| `/api/categorias/` | Categorías con su criterio |

Filtros (tarea 5.6): `/api/establecimientos/?zona=MOD&categoria=cafeteria,comedor&q=cafe` (el texto se busca en el nombre y la referencia, sin distinguir tildes ni mayúsculas), `/api/senderos/?zona=VAL&tipo=peatonal` y `/api/superficies/?zona=VAL`. Un código inexistente responde 400.

Análisis espacial (tarea 5.7, medidas en EPSG:32720, distancias en línea recta):

| Endpoint | Resultado |
|---|---|
| `/api/analisis/cercanos/?lat=-17.7739&lon=-63.1928` | Establecimientos ordenados por distancia, con `distancia_m` |
| `/api/analisis/cercanos/?lat=…&lon=…&radio=300` | Solo los que están a 300 m o menos (1 a 1000 m) |
| `/api/analisis/mas-cercano/?lat=…&lon=…&categoria=cafeteria` | El más cercano (acepta `zona`, `categoria` y `q`) |
| `/api/analisis/superficies/` | Por zona: área del predio y suma de las superficies de sus establecimientos (m²) |

**Capas finales** (`gis/geojson/`: zonas, establecimientos, superficies y senderos; ver `gis/geojson/README.md`). Se generan validadas desde `gis/processed/` y no se editan a mano:

```bash
docker compose run --rm -v ./gis:/repo/gis -w /repo backend python gis/scripts/exportar_geojson.py
```

**Importar los datos a PostGIS** (tarea 5.4; se puede repetir, actualiza sin duplicar):

```bash
docker compose run --rm -v ./gis:/gis backend python manage.py importar_gis --origen /gis --simular   # validar sin cambiar la base
docker compose run --rm -v ./gis:/gis backend python manage.py importar_gis --origen /gis
```

Las superficies de los establecimientos (`gis/processed/superficies_establecimientos.geojson`) se digitalizan y editan directamente en QGIS sobre Esri World Imagery. Al exportar, usar la opción `RFC7946=YES`. Cada polígono indica su `criterio` (contorno visible o estimado) y su `confianza`.

La capa de establecimientos (`gis/processed/establecimientos.geojson`) se **genera** desde `gis/raw/levantamiento/establecimientos.csv`. Los cambios se hacen en el CSV, no en QGIS. Para regenerarla (valida antes de convertir):

```powershell
# Laptop
& "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe" gis\scripts\establecimientos_a_geojson.py
```
```bash
# PC con Docker (Python 3.12 de la imagen del backend)
docker compose run --rm --no-deps -v ./gis:/repo/gis -w /repo backend python gis/scripts/establecimientos_a_geojson.py
```

## Estado del proyecto

Fase 2 — Inicialización del proyecto: completada (los tres servicios validados con Docker). Fase 3 — Levantamiento de información: en curso. Fase 4 — Digitalización SIG: completada (capas finales en `gis/geojson/`). Ver [docs/PROGRESS.md](docs/PROGRESS.md) y [docs/ROADMAP.md](docs/ROADMAP.md).

## Fuentes de datos y licencias

- **Mapa base y límites de los predios:** © colaboradores de [OpenStreetMap](https://www.openstreetmap.org/copyright), licencia [ODbL 1.0](https://opendatacommons.org/licenses/odbl/). La capa derivada `gis/processed/predios_osm.geojson` se distribuye bajo la misma licencia.
- **Senderos:** © colaboradores de OpenStreetMap, ODbL 1.0. La capa derivada `gis/processed/senderos_osm.geojson` se distribuye bajo la misma licencia.
- **Imagen satelital (digitalización de superficies y verificación de ubicaciones):** Esri World Imagery — Esri, Maxar, Earthstar Geographics y la comunidad de usuarios de SIG. Se usa para trazar contornos con fines académicos, según el permiso de Esri de "trazar elementos para crear datos vectoriales". La imagen no se redistribuye (ver ADR-36). Detalle en [docs/planning/delimitacion_predios.md](docs/planning/delimitacion_predios.md).
- **Establecimientos:** datos propios del levantamiento en campo (fase 3); aún no recolectados.

## Documentación

- [docs/ROADMAP.md](docs/ROADMAP.md) — Fases, tareas y criterios de aceptación.
- [docs/PROGRESS.md](docs/PROGRESS.md) — Registro del progreso real.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Arquitectura y decisiones técnicas.

## Información académica

- Universidad Autónoma Gabriel René Moreno (UAGRM) — Facultad de Ingeniería en Ciencias de la Computación y Telecomunicaciones (FICCT).
- Materia: Sistemas de Información Geográfica (INF442-SA) — Gestión 2026-2.
- Tema: Punto 19 — Lugares de comida y comedores.
- Proyecto individual.
