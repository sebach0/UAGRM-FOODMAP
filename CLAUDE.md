# CLAUDE.md — Contexto permanente de UAGRM FoodMap

Este archivo da contexto a Claude Code (y a cualquier colaborador) sobre el proyecto, su arquitectura y las reglas de trabajo. Leerlo antes de cualquier tarea.

## 1. Proyecto

- **Nombre:** UAGRM FoodMap.
- **Universidad:** Universidad Autónoma Gabriel René Moreno (UAGRM) — FICCT.
- **Materia:** Sistemas de Información Geográfica (INF442-SA), gestión 2026-2.
- **Tema:** Punto 19 — Lugares de comida y comedores.
- **Modalidad:** proyecto individual, aplicación web responsiva, arquitectura cliente-servidor, alcance intermedio.
- **Objetivo:** SIG web para localizar, visualizar, consultar y analizar espacialmente los lugares de comida y comedores de la UAGRM. Debe demostrar conocimientos reales de SIG (datos vectoriales, sistemas de coordenadas, operaciones espaciales), no solo marcadores sobre un mapa.

### Alcance geográfico (exclusivo)

1. Módulos universitarios de la UAGRM.
2. Campo Universitario de la UAGRM.
3. Vallecitos (sector cercano al aeropuerto Viru Viru).

No incluir establecimientos externos a estos predios.

## 2. Política de datos (obligatoria)

- **No inventar** coordenadas, nombres de establecimientos, superficies, fotografías, horarios, precios ni ninguna información geográfica real.
- Los datos reales provendrán del levantamiento de información (Fase 3).
- Los **datos ficticios de prueba** deben estar identificados explícitamente (p. ej. nombre con prefijo `[FICTICIO]` y/o archivos con sufijo `_ficticio`).

## 3. Stack tecnológico aprobado

| Capa | Tecnologías |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS, Leaflet, React Leaflet, OpenStreetMap (mapa base) |
| Backend | Python 3.12, Django, Django REST Framework, GeoDjango |
| Base de datos | PostgreSQL + PostGIS |
| Infraestructura | Docker, Docker Compose, Git, GitHub |
| Herramientas SIG | QGIS (auxiliar), GeoJSON, GeoPackage cuando sea necesario |

No agregar tecnologías ni cambiar el stack sin aprobación. Verificar compatibilidad de versiones antes de instalar dependencias. **Nunca sustituir PostgreSQL + PostGIS por SQLite.**

## 4. Sistemas de referencia de coordenadas

| EPSG | Nombre | Uso |
|---|---|---|
| 4326 | WGS 84 (geográficas) | Almacenamiento en base de datos e intercambio (GeoJSON, GPS). |
| 32720 | WGS 84 / UTM zona 20S | Cálculos métricos: superficies (ST_Area), distancias (ST_Distance), longitudes (ST_Length), radios (ST_DWithin). Se transforma con ST_Transform antes de medir. |
| 3857 | Web Mercator | Visualización del mapa base web (Leaflet/OSM). |

## 5. Estructura del repositorio

```
UAGRM-FOODMAP/
├── backend/     Django + GeoDjango (desde tarea 2.5)
├── frontend/    React + Vite (se crea en tarea 2.3)
├── gis/         raw/ processed/ geojson/ qgis/ maps/ scripts/
├── docs/        requirements/ diagrams/ planning/ tests/ + ROADMAP, PROGRESS, ARCHITECTURE
├── .env.example .gitignore .gitattributes
├── CLAUDE.md
└── README.md
```

Documentación permanente: `README.md`, `docs/ROADMAP.md`, `docs/PROGRESS.md`, `docs/ARCHITECTURE.md`.

## 6. Entornos de desarrollo

Dos equipos sincronizados mediante GitHub (`origin` → github.com/sebach0/UAGRM-FOODMAP).

### Equipo 1 — Laptop del trabajo

- Windows, PowerShell 5.1, VS Code con la extensión de Claude Code.
- Git 2.56.0, Node.js 26.13.0, npm 12.2.1.
- Python 3.12.10 instalado en `%LOCALAPPDATA%\Programs\Python\Python312\` pero **no está en el PATH** (`python` abre el alias de Microsoft Store). Usar la ruta completa o el entorno virtual `backend\.venv` creado con esa ruta. Existe además un Python 3.14 (uv): no usarlo.
- **Sin Docker ni WSL. No instalarlos ni configurarlos.** No modificar configuración del sistema operativo.
- GeoDjango no puede ejecutarse aquí (requiere GDAL/GEOS/PROJ nativos): solo se prepara código.
- PowerShell 5.1: escribir archivos en UTF-8 explícito.

### Equipo 2 — PC de escritorio

- Dispone de Docker. Se usa para PostgreSQL/PostGIS, GeoDjango, migraciones y pruebas de integración.
- Windows 10, Docker 29.8.1, Docker Compose v5.5.1 (Docker Desktop: abrirlo antes de usar `docker`).
- Tiene PostgreSQL nativo de Windows en los puertos 5432 y 5433 (no modificarlo). En su `.env` se usa `POSTGRES_HOST_PORT=5434` para el PostGIS del contenedor (conexión desde QGIS: `localhost:5434`).

### Reglas de entorno

- Priorizar tareas independientes de Docker en la laptop; usar GeoJSON locales para pruebas iniciales del frontend.
- Se pueden preparar Dockerfiles y `docker-compose.yml` sin ejecutarlos.
- Las pruebas que requieren contenedores quedan pendientes hasta usar la PC de escritorio.
- Fin de línea: LF en el repositorio (ver `.gitattributes`).

## 7. Metodología de trabajo obligatoria

El autor debe comprender y defender cada implementación. No desarrollar el sistema automáticamente.

1. Analizar la tarea asignada.
2. Presentar un plan de implementación.
3. Explicar las decisiones técnicas.
4. Esperar aprobación.
5. Implementar progresivamente.
6. Explicar el código y las configuraciones importantes.
7. Ejecutar las pruebas disponibles.
8. Presentar evidencias.
9. Actualizar la documentación (`docs/PROGRESS.md`, `docs/ROADMAP.md`).
10. Solicitar autorización antes de commits y push.

### Reglas generales

- Trabajar solo sobre la tarea asignada; no adelantar fases sin autorización.
- Indicar archivos a crear/modificar y criterios de aceptación antes de implementar.
- Código limpio, mantenible y comprensible; buenas prácticas de seguridad.
- No almacenar credenciales en el repositorio (solo `.env.example` con valores de ejemplo).
- No leer archivos ajenos al proyecto ni realizar cambios fuera de su directorio.
- No modificar archivos existentes sin revisar su contenido.
- No instalar dependencias sin justificar su necesidad.
- No ejecutar commits, push ni crear ramas sin autorización; no realizar operaciones destructivas en Git.
- No marcar tareas como completadas sin evidencias.
- **Diferenciar implementaciones realizadas de pruebas ejecutadas.** No declarar pruebas exitosas que no se ejecutaron.
- Ante un problema o contradicción, informar antes de continuar.

## 8. Fuera de alcance (inicial)

Pedidos de comida, pagos en línea, registro de visitantes, inteligencia artificial, microservicios, app móvil nativa, calificaciones/comentarios, navegación giro a giro, panel administrativo personalizado (se usa Django Admin).
