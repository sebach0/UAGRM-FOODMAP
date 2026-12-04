# Roadmap — UAGRM FoodMap

Estados: ✅ Completada · 🔄 En curso · ⏳ Pendiente · ⏭ Omitida o a cargo de otra persona · 🐳 Requiere PC con Docker

Los criterios de aceptación de tareas futuras son **preliminares** y se precisan al planificar cada tarea.

## Fase 1 — Planificación ✅

| Tarea | Estado | Criterio de aceptación |
|---|---|---|
| 1.1 Definir el alcance | ✅ | Alcance geográfico (3 predios) y funcional aprobados. |
| 1.2 Seleccionar stack tecnológico | ✅ | Stack aprobado y documentado. |
| 1.3 Identificar módulos y casos de uso | ✅ | Módulos M01–M06 y CU-01 a CU-12 definidos. |
| 1.4 Diseñar modelo de datos preliminar | ✅ | Entidades, geometrías y relaciones definidas. |
| 1.5 Definir arquitectura y roadmap | ✅ | Arquitectura cliente-servidor y fases 1–8 aprobadas. |

## Fase 2 — Inicialización del proyecto ✅

| Tarea | Estado | Criterio de aceptación |
|---|---|---|
| 2.1 Crear y verificar repositorio GitHub | ✅ | Repositorio, rama, remoto y herramientas verificados; diagnóstico aprobado. |
| 2.2 Crear estructura de carpetas y documentación | ✅ | Carpetas base, `.gitignore`, `.gitattributes`, `.env.example`, `CLAUDE.md`, `README.md` y `docs/*.md` creados y verificados; sin credenciales ni datos inventados. |
| 2.3 Inicializar React + TypeScript | ✅ | Proyecto Vite + React + TS + Tailwind en `frontend/`; `npm run dev` y `npm run build` funcionan. |
| 2.4 Inicializar mapa interactivo con Leaflet | ✅ | Mapa OSM visible con React Leaflet; capa GeoJSON local de prueba (ficticia) renderizada. |
| 2.5 Preparar estructura de Django | ✅ | Proyecto `config/` y apps `zones`, `establishments`, `spatial` en `backend/`; `requirements.txt` con versiones verificadas. |
| 2.6 Preparar Dockerfiles y Docker Compose | ✅ | Dockerfiles de backend/frontend y `docker-compose.yml` escritos (no ejecutados en la laptop). |
| 2.7 Levantar PostgreSQL + PostGIS | ✅ 🐳 | Contenedor PostGIS en ejecución; `SELECT postgis_full_version();` responde. |
| 2.8 Configurar y probar GeoDjango | ✅ 🐳 | Django conectado a PostGIS; migraciones iniciales aplicadas. |
| 2.9 Verificar comunicación entre servicios | ✅ 🐳 | Frontend consume un endpoint de prueba del backend. |

## Fase 3 — Levantamiento de información geográfica ✅

> La tarea 3.2 se adelantó con autorización del usuario mientras 2.7–2.9 esperaban la PC con Docker (completadas el 2026-12-02).
>
> Las tareas 3.3–3.6 se cerraron en la 8.2 (2026-12-04), con la validación de los datos ya cargados: sus datos se usaban desde la Fase 4, pero el roadmap no se había actualizado. Evidencias: `docs/PROGRESS.md` (tarea 3.3, control cruzado OSM y tarea 8.2) y `docs/tests/validacion_geografica.md`.

| Tarea | Estado | Criterio de aceptación |
|---|---|---|
| 3.1 Delimitar los tres predios universitarios | ✅ | Límites de Módulos, Campo Universitario y Vallecitos con fuente documentada. |
| 3.2 Preparar ficha de levantamiento | ✅ | Ficha con instructivo, reglas de privacidad y secciones A–H; plantillas CSV solo con encabezados; correspondencia con el modelo de datos. |
| 3.3 Identificar establecimientos reales | ✅ | Lista de establecimientos verificada en campo. 13 establecimientos (MOD 11, VAL 2; CAM sin locales) y control cruzado con OSM. |
| 3.4 Recolectar coordenadas y atributos | ✅ | Coordenadas EPSG:4326 y atributos por establecimiento. 13 puntos (10 corregidos sobre imagen), 74 horarios, 2 precios; sin datos de medidas, oferta ni ambientes. |
| 3.5 Recolectar fotografías | ✅ | Fotografías reducidas asociadas a cada establecimiento. 13 fotos de fachada, sin EXIF, con caras difuminadas. |
| 3.6 Validar información | ✅ 🐳 | Datos revisados y sin inconsistencias. Validador del levantamiento (0 errores) y `validar_datos` (8.2): 0 errores; los 13 en `validado`. |

## Fase 4 — Digitalización SIG ✅

| Tarea | Estado | Criterio de aceptación |
|---|---|---|
| 4.1 Configurar sistemas de coordenadas | ✅ | Proyecto QGIS con EPSG:4326 y EPSG:32720 configurados. |
| 4.2 Digitalizar puntos | ✅ | Capa de establecimientos (Point). |
| 4.3 Digitalizar polígonos | ✅ | Capas de zonas y superficies de establecimientos (MultiPolygon), geometrías válidas. |
| 4.4 Digitalizar senderos | ✅ | Capa de senderos (LineString). |
| 4.5 Calcular superficies | ✅ | Superficies en m² calculadas en EPSG:32720. |
| 4.6 Clasificar establecimientos | ✅ | Categorías asignadas. |
| 4.7 Exportar archivos GeoJSON | ✅ | GeoJSON en EPSG:4326 en `gis/geojson/`. |

## Fase 5 — Desarrollo backend ✅

| Tarea | Estado | Criterio de aceptación |
|---|---|---|
| 5.1 Implementar modelos | ✅ 🐳 | Modelos definitivos revisados y aprobados; `manage.py check` y `makemigrations --dry-run` sin errores (validado en la PC). |
| 5.2 Ejecutar migraciones | ✅ 🐳 | Migraciones aplicadas en PostGIS. |
| 5.3 Configurar Django Admin | ✅ 🐳 | Gestión de todas las entidades con edición de geometrías; pruebas del Admin ejecutadas (25 OK en la PC) y revisión manual con un superusuario. |
| 5.4 Importar información geográfica | ✅ 🐳 | Datos de `gis/geojson/` cargados y validados (ST_IsValid). Fotografías pendientes (se importan al existir `gis/raw/fotos/`). |
| 5.5 Implementar API REST | ✅ 🐳 | Endpoints GeoJSON para zonas, establecimientos y senderos (además superficies y categorías), de solo lectura, con pruebas. |
| 5.6 Implementar filtros y búsquedas | ✅ 🐳 | Filtros por categoría, zona y texto (sin distinguir tildes ni mayúsculas), con pruebas. |
| 5.7 Implementar operaciones espaciales | ✅ 🐳 | Más cercano, radio, superficies y distancias en EPSG:32720 (`/api/analisis/`), con índice GiST funcional en UTM y pruebas. |
| 5.8 Realizar pruebas de API | ✅ 🐳 | 80 pruebas OK (55 de la API, 9 con datos reales), cobertura 97 % (API 100 %); informe en `docs/tests/pruebas_api.md`. |

## Fase 6 — Desarrollo frontend ✅

| Tarea | Estado | Criterio de aceptación |
|---|---|---|
| 6.1 Diseñar interfaz gráfica | ✅ | Diseño documentado (`docs/planning/diseno_interfaz.md`) y maqueta navegable en escritorio y móvil; build y lint sin errores; aprobado por el autor. |
| 6.2 Ampliar la integración de Leaflet | ✅ | Las 4 capas reales con la simbología del diseño, leyenda que las prende y apaga, orden de dibujo fijo y atribución por capa. |
| 6.3 Consumir API REST | ✅ 🐳 | Datos cargados desde el backend: las 4 capas, la lista de Explorar y la ficha, a través del proxy de Vite; sin copia local ni maqueta; error claro en ~3 s con el backend detenido. Revisado en el navegador. |
| 6.4 Visualizar puntos, líneas y polígonos | ✅ 🐳 | Las tres geometrías desde la API, con interacción: tooltip, clic que abre la ficha y resaltado (la simbología se adelantó en la 6.2). |
| 6.5 Implementar selector de zonas | ✅ | Cambio de predio centra y filtra el mapa (el filtro de la lista del panel es de la 6.6). |
| 6.6 Implementar buscador y filtros | ✅ 🐳 | Búsqueda y filtros por categoría y zona. |
| 6.7 Mostrar información y fotografías | ✅ 🐳 | Ficha con atributos, horarios, precios y fotos. |
| 6.8 Adaptar interfaz a dispositivos móviles | ✅ | Interfaz usable en móvil vertical y horizontal: controles táctiles ≥ 44 px, sin desplazamiento horizontal, predio encuadrado sin controles encima, zonas seguras. |

## Fase 7 — Análisis espacial ✅

| Tarea | Estado | Criterio de aceptación |
|---|---|---|
| 7.1 Implementar geolocalización | ✅ 🐳 | Ubicación obtenida con autorización del usuario. |
| 7.2 Calcular distancias | ✅ 🐳 | Distancias en metros. |
| 7.3 Encontrar establecimiento más cercano | ✅ 🐳 | Resultado correcto y resaltado en el mapa. |
| 7.4 Buscar establecimientos por radio | ✅ 🐳 | Resultados dentro del radio indicado. |
| 7.5 Visualizar superficies | ✅ 🐳 | Superficies mostradas en m². |

## Fase 8 — Pruebas y entrega 🔄

| Tarea | Estado | Criterio de aceptación |
|---|---|---|
| 8.1 Realizar pruebas funcionales | ✅ 🐳 | Casos de uso probados con evidencias. |
| 8.2 Validar información geográfica | ✅ 🐳 | Geometrías y atributos validados. |
| 8.3 Elaborar plano digital | ⏭ | Plano con simbología, leyenda, escala y norte. Omitida por decisión del autor (2026-12-04). |
| 8.4 Elaborar tabla de infraestructura | ⏭ | Tabla con superficies y clasificación de ambientes. Omitida por decisión del autor (2026-12-04): no hay datos de ambientes del levantamiento. |
| 8.5 Preparar documentación | ⏭ | Documentación final completa. A cargo de otro encargado (decisión del autor, 2026-12-04); el autor se ocupa del software. |
| 8.6 Desplegar aplicación web | 🔄 🐳 | Aplicación accesible en línea. Configuración de producción probada en la PC; falta el despliegue en Railway. |
| 8.7 Preparar defensa académica | ⏳ | Presentación y demostración preparadas. |
