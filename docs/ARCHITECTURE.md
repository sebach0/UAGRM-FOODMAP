# Arquitectura — UAGRM FoodMap

## 1. Visión general

Aplicación web SIG con arquitectura **cliente-servidor** en un **único repositorio** (frontend, backend, datos geográficos y documentación).

```mermaid
flowchart LR
    U[Visitante<br/>navegador] -->|HTTP| FE[Frontend<br/>React + Vite + TS<br/>Leaflet / React Leaflet]
    FE -->|Teselas EPSG:3857| OSM[(OpenStreetMap)]
    FE -->|REST / GeoJSON| BE[Backend<br/>Django + DRF + GeoDjango]
    A[Administrador] -->|Django Admin| BE
    BE -->|SQL espacial| DB[(PostgreSQL + PostGIS<br/>EPSG:4326)]
    Q[QGIS<br/>digitalización] -->|GeoJSON / GeoPackage| BE
```

- **Frontend:** interfaz responsiva, mapa interactivo, búsqueda, filtros y geolocalización.
- **Backend:** API REST que entrega GeoJSON y ejecuta operaciones espaciales; Django Admin para la gestión.
- **Base de datos:** almacenamiento vectorial y consultas espaciales con PostGIS.
- **QGIS:** herramienta auxiliar para digitalizar y validar datos antes de importarlos.

## 2. Módulos

| Código | Módulo | Responsabilidad |
|---|---|---|
| M01 | Mapa interactivo | Mapa base, capas vectoriales, simbología y leyenda. |
| M02 | Establecimientos | Información, fotografías, horarios y precios referenciales. |
| M03 | Zonas universitarias | Predios (Módulos, Campo Universitario, Vallecitos) y selector de zonas. |
| M04 | Consultas, búsquedas y filtros | Buscador y filtros por categoría y zona. |
| M05 | Análisis espacial | Distancias, más cercano, búsqueda por radio, superficies. |
| M06 | Administración | Gestión mediante Django Admin. |

## 3. Modelo de datos

> Definitivo desde la tarea 5.1 (ADR-41 a ADR-44). Código: `backend/apps/zones/models.py` y `backend/apps/establishments/models.py`.

```mermaid
erDiagram
    ZonaUniversitaria ||--o{ Establecimiento : contiene
    ZonaUniversitaria ||--o{ Sendero : contiene
    Categoria ||--o{ Establecimiento : clasifica
    Establecimiento ||--o{ Horario : tiene
    Establecimiento ||--o{ PrecioReferencial : tiene
    Establecimiento ||--o{ Fotografia : tiene
    Establecimiento ||--o{ Ambiente : tiene
```

| Entidad | App | Geometría (SRID 4326) | Origen de los datos | Reglas principales |
|---|---|---|---|---|
| ZonaUniversitaria | `zones` | `geom`: MultiPolygon | `gis/geojson/zonas.geojson` | `codigo` único (MOD, CAM, VAL). |
| Sendero | `zones` | `geom`: LineString | `gis/geojson/senderos.geojson` | `(osm_id, osm_parte)` único. |
| Categoria | `establishments` | — | Ficha, sección 1.7 (ADR-39) | `codigo` único. |
| Establecimiento | `establishments` | `ubicacion`: Point · `superficie`: MultiPolygon (opcional) | `establecimientos.geojson` + `superficies.geojson` | `codigo` con formato `MOD-001` (validador y `CHECK`); en `clean()`: prefijo del código y del sector = zona, y la zona cubre la ubicación. |
| Horario | `establishments` | — | `gis/raw/levantamiento/horarios.csv` | `CHECK` cierre > apertura; franja `(establecimiento, dia, hora_apertura)` única. |
| PrecioReferencial | `establishments` | — | `precios.csv` | `CHECK` precio > 0. |
| Fotografia | `establishments` | — | `fotografias.csv` + `gis/raw/fotos/` | `ImageField` (Pillow) en `MEDIA_ROOT/fotos/`. |
| Ambiente | `establishments` | — | `ambientes.csv` (sin datos aún) | `(establecimiento, numero)` único. |

- Claves foráneas hacia zonas y categorías con `PROTECT` (no se puede borrar una zona o categoría en uso); las tablas hijas del establecimiento con `CASCADE`.
- Un dato desconocido (`s/d`) se guarda como `NULL` (números, fechas, booleanos) o texto vacío (ADR-42).
- No se guardan medidas derivadas: área, perímetro, longitud y número de partes se calculan en PostGIS (ADR-43).
- La ubicación puntual se toma en el acceso principal y define la zona del establecimiento; la superficie puede cruzar el límite de OSM (ADR-36).
- `MOD` es un MultiPolygon de 2 partes (Ciudadela Universitaria + Facultad de Ciencias del Hábitat); `CAM` y `VAL` son de una parte (ADR-32).

## 4. Sistemas de referencia de coordenadas

| EPSG | Uso | Justificación |
|---|---|---|
| 4326 | Almacenamiento e intercambio | Estándar de GeoJSON (RFC 7946) y de los receptores GPS. |
| 32720 | Cálculos métricos | UTM zona 20S corresponde a Santa Cruz de la Sierra; unidades en metros, distorsión mínima a escala local. |
| 3857 | Visualización | Proyección de las teselas de OpenStreetMap usada por Leaflet. |

## 5. Operaciones espaciales previstas

Implementadas en la tarea 5.7 (`/api/analisis/`, ADR-52). `ST_DWithin` usa el índice GiST funcional `establecimiento_ubicacion_utm` sobre `ST_Transform(ubicacion, 32720)`.

| Operación | Finalidad | CRS |
|---|---|---|
| ST_Transform | Convertir de 4326 a 32720 antes de medir. | 4326 → 32720 |
| ST_Area | Superficie de zonas y establecimientos (m²). | 32720 |
| ST_Length | Longitud de senderos (m). | 32720 |
| ST_Distance | Distancia usuario–establecimiento (m). | 32720 |
| ST_DWithin | Establecimientos dentro de un radio (m). | 32720 |
| SUM(ST_Area) | Superficie total de los establecimientos de cada zona (m²). | 32720 |
| ST_Covers | Verificar que un establecimiento está dentro de su zona. | 4326 |
| ST_IsValid | Validar geometrías importadas. | 4326 |
| ST_AsGeoJSON | Serializar geometrías para la API. | 4326 |

## 6. Entornos

| Equipo | Uso | Limitaciones |
|---|---|---|
| Laptop (Windows) | Frontend, código backend, documentación, Dockerfiles (sin ejecutar). | Sin Docker/WSL; Python 3.12 fuera del PATH; sin GDAL/GEOS/PROJ. Desde la 6.3 el frontend no muestra datos sin el backend (ADR-54): en la laptop solo se compila y revisa. |
| PC de escritorio | PostGIS, GeoDjango, migraciones, pruebas de integración (Docker Compose). | PostgreSQL nativo en 5432/5433 (PostGIS publicado en 5434, ADR-26); montajes 9p sin eventos de cambio (ADR-29). |

Sincronización exclusivamente mediante GitHub.

## 7. Registro de decisiones técnicas

| ID | Decisión | Motivo | Fecha |
|---|---|---|---|
| ADR-01 | Monorepositorio | Sincronización simple entre dos equipos y entrega académica unificada. | 2026-11-30 |
| ADR-02 | Almacenar en EPSG:4326 y medir en EPSG:32720 | Interoperabilidad (GeoJSON/GPS) y precisión métrica local. | 2026-11-30 |
| ADR-03 | `.gitattributes` con LF | Evitar errores en Dockerfiles y scripts entre Windows y Linux. | 2026-11-30 |
| ADR-04 | Python 3.12 mediante entorno virtual creado con ruta completa | Python no está en el PATH de la laptop; no se modifica la configuración del sistema. | 2026-11-30 |
| ADR-05 | GeoDjango se ejecuta solo en la PC con Docker | La laptop no dispone de GDAL/GEOS/PROJ ni de Docker. | 2026-11-30 |
| ADR-06 | Versionar datos livianos y fotos reducidas; excluir originales y videos | Disponibilidad en ambos equipos sin inflar el repositorio. | 2026-11-30 |
| ADR-07 | Sin licencia por ahora | Trabajo académico; se reevaluará antes de la entrega. | 2026-11-30 |
| ADR-08 | Frontend desde la plantilla oficial `react-ts` de create-vite 9.4.0 | Configuración estándar y mantenida (Vite 8, React 19, TypeScript 7). | 2026-11-30 |
| ADR-09 | oxlint como linter (sin ESLint) | Es el linter incluido en la plantilla actual; evita duplicar herramientas. | 2026-11-30 |
| ADR-10 | Tailwind CSS v4 mediante `@tailwindcss/vite` | Integración oficial; sin `postcss.config` ni `tailwind.config`. | 2026-11-30 |
| ADR-11 | Versionar `package-lock.json` | Instalaciones idénticas en ambos equipos y en Docker. | 2026-11-30 |
| ADR-12 | Leaflet 1.9.4 + React Leaflet 5.0.0 | Últimas versiones estables compatibles con React 19 (Leaflet 2 aún en beta). | 2026-11-30 |
| ADR-13 | GeoJSON de prueba en `frontend/public/data/` cargado con `fetch` | Vite no lee fuera de `frontend/`, el contenedor del frontend no incluye `gis/`, y `fetch` anticipa el consumo de la API. `gis/geojson/` se reserva para datos reales. | 2026-11-30 |
| ADR-14 | Ícono del marcador definido explícitamente | Las rutas automáticas de Leaflet se rompen al empaquetar con Vite. | 2026-11-30 |
| ADR-15 | Popups construidos con `textContent` | Evita inyección de HTML cuando los atributos provengan de la API. | 2026-11-30 |
| ADR-16 | Django 5.2 LTS (no 6.1) | Soporte extendido hasta 2028 y compatibilidad declarada por todo el ecosistema (DRF, django-cors-headers). | 2026-11-30 |
| ADR-17 | Configuración por variables de entorno con `os.environ` | Sin dependencias extra; variables críticas obligatorias y `DEBUG` falso por defecto. Docker Compose inyectará `.env`. | 2026-11-30 |
| ADR-18 | Apps dentro de `backend/apps/` con nombre `apps.<app>` | Separa la configuración (`config/`) de los módulos del dominio. | 2026-11-30 |
| ADR-19 | Configuración PostGIS definitiva, sin modo alternativo para la laptop | Evita probar una configuración distinta de la real; la validación de GeoDjango se hace en la PC con Docker. | 2026-11-30 |
| ADR-20 | `django-cors-headers`, `gunicorn` y `djangorestframework-gis` diferidos | Se instalan solo cuando su tarea lo requiera (2.9, 8.6 y Fase 5 respectivamente, previa aprobación). | 2026-11-30 |
| ADR-21 | `postgis/postgis:17-3.4` | Última combinación PostgreSQL/PostGIS soportada oficialmente por Django 5.2. | 2026-11-30 |
| ADR-22 | Backend sobre `python:3.12-slim-trixie` con GDAL/GEOS/PROJ de Debian | Versiones de librerías dentro del rango soportado por Django 5.2; resuelve la limitación de GeoDjango en Windows. | 2026-11-30 |
| ADR-23 | Docker Compose orientado a desarrollo (`runserver`, Vite dev, código montado) | Recarga automática; la configuración de producción (gunicorn, build estático) se define en la tarea 8.6. | 2026-11-30 |
| ADR-24 | Volumen anónimo para `/app/node_modules` | Los binarios nativos instalados en Windows no funcionan en el contenedor Linux. | 2026-11-30 |
| ADR-25 | Migraciones manuales (no automáticas al arrancar) | Control y comprensión explícita de cada paso (tarea 2.8). | 2026-11-30 |
| ADR-26 | Puerto de PostGIS en el anfitrión configurable (`POSTGRES_HOST_PORT`, por defecto 5432) | La PC de escritorio tiene PostgreSQL nativo en 5432/5433; se usa 5434 sin modificar los servicios de Windows. Dentro de Compose siempre `db:5432`. | 2026-12-02 |
| ADR-27 | CORS con `django-cors-headers` 4.9.0 y lista blanca `CORS_ALLOWED_ORIGINS` | Sirve igual en desarrollo y en producción (frontend compilado en otro origen); se descartó el proxy de Vite porque solo funciona en desarrollo. Nunca `CORS_ALLOW_ALL_ORIGINS`. | 2026-12-02 |
| ADR-28 | Endpoint `GET /api/health/` en `config/` que consulta PostGIS en cada petición | Verifica toda la cadena cliente → Django → PostGIS. Es infraestructura, no pertenece a un módulo M01–M06. Ante un fallo responde 503 sin exponer el error. | 2026-12-02 |
| ADR-29 | Vigilancia de archivos por sondeo en Vite solo dentro de Docker (`WATCH_POLLING=true`) | Docker Desktop monta el código de Windows por 9p, que no emite eventos `inotify`: sin sondeo, Vite no detecta cambios. Django no lo necesita (`StatReloader` ya sondea). | 2026-12-02 |
| ADR-30 | Límites de los predios tomados de OpenStreetMap (ODbL 1.0) | Fuente verificable, con historial de versiones y reproducible mediante Overpass. Se registran ID, versión y fecha. Atribución "© colaboradores de OpenStreetMap"; la capa de predios derivada se publica bajo ODbL. Los límites se validan antes de usarse. | 2026-12-02 |
| ADR-31 | Conversión OSM → GeoJSON con script propio (`gis/scripts/`, solo librería estándar) | Reproducible y sin dependencias nuevas. Se ejecuta con el Python 3.12 de la imagen del backend. Orienta los anillos según RFC 7946 sin alterar los vértices. | 2026-12-02 |
| ADR-32 | Zonas como `MultiPolygon`; MOD discontinuo (Ciudadela + Facultad del Hábitat) | Respeta el alcance de tres predios e incorpora el recinto del Hábitat (369 m de la Ciudadela) en la misma zona. Una capa con un único tipo de geometría, coherente con `ZonaUniversitaria`. | 2026-12-02 |
| ADR-33 | Validador del levantamiento propio (`gis/scripts/validar_levantamiento.py`, solo librería estándar) | Detecta errores apenas se transcriben las fichas, en la laptop o en la PC, sin dependencias ni Docker. Punto en polígono por *ray casting*; la distancia al límite es aproximada (proyección equirectangular local) y solo orienta el reporte. La comprobación definitiva con `ST_Covers` en EPSG:4326 y las mediciones en EPSG:32720 se hacen en PostGIS (fase 5). Errores (bloquean) y avisos (revisar) separados. | 2026-12-02 |
| ADR-34 | Proyecto QGIS en EPSG:32720, formato `.qgs` con rutas relativas | Unidades del lienzo en metros para digitalizar y medir; las capas conservan su SRC de almacenamiento (4326) y QGIS reproyecta al vuelo (mismo datum WGS 84, sin transformación de datum). `.qgs` es XML legible y comparable en Git (el `.qgz` es un ZIP); se versiona junto con `uagrm_foodmap_attachments.zip` (base de estilos del proyecto). Medir siempre en EPSG:32720 o sobre el elipsoide: el área "cartesiana" de QGIS usa el SRC de la capa y en 4326 sale en grados². | 2026-12-02 |
| ADR-35 | Capa de establecimientos generada desde el CSV de campo (`gis/scripts/establecimientos_a_geojson.py`) | El CSV es la única fuente: la capa se regenera y nunca se edita en QGIS. El script valida antes de convertir y no genera la capa si hay errores. `s/d` → `null`, números como números y `si`/`no` como booleanos. Se excluyen `responsable` (dato personal) y `num_mesas` (decisión del autor). Horarios, precios, fotografías y ambientes quedan en sus CSV (entidades aparte; se unen por código en la 5.4). Las correcciones de ubicación se hacen en el CSV, conservando en `observaciones` la coordenada GPS original, la fuente y el desplazamiento. | 2026-12-02 |
| ADR-36 | Superficies de establecimientos digitalizadas en QGIS sobre Esri World Imagery (`superficies_establecimientos.geojson`, MultiPolygon, EPSG:4326, RFC 7946) | No hay medidas de campo, así que la imagen es la única fuente de superficie. Licencia: Esri permite trazar elementos de World Imagery para crear datos vectoriales (permiso difundido para OSM; no se pudieron leer los términos vigentes directamente): uso académico, con atribución y sin redistribuir la imagen (riesgo documentado). Cada polígono lleva `criterio` (`contorno de techo visible` o `estimado según conocimiento del lugar…`) y `confianza` (alta/media/baja; un contorno visible implica alta, pero no al revés: MOD-008 y MOD-009 son estimados con confianza alta). Visible o estimado se deduce del `criterio`, nunca de la confianza (aclarado en la 6.7, ADR-57). Un establecimiento pertenece a su predio por su entrada (el punto): el polígono puede cruzar el límite de OSM donde este es impreciso (MOD-001 a 005, franja de la Busch). La capa de zonas es `predios_osm.geojson`, sin cambios. | 2026-12-02 |
| ADR-37 | Senderos tomados de OSM y procesados en PostGIS (`gis/scripts/senderos_osm.py`) | OSM ya tiene ~26 km de vías internas en los predios: digitalizarlas a mano sería lento y menos preciso. Se incluyen `footway`, `pedestrian`, `path`, `steps` (tipo `peatonal`) y `service` (tipo `vehicular interno`: dentro del campus también se recorren a pie y en VAL son casi toda la red); se excluyen las calles de la ciudad. Recorte con el límite del predio (`ST_Intersection`), separación en LineString (`ST_Dump`, como define el modelo `Sendero`) y longitud en EPSG:32720. Se descartan restos de menos de 1 m. El script corre en el contenedor del backend (Python 3.12 + psycopg) y usa solo tablas temporales: no deja nada en la base. | 2026-12-02 |
| ADR-38 | Superficies calculadas en PostGIS y guardadas como CSV derivados (`gis/scripts/calcular_superficies.py`) | Área y perímetro con `ST_Area`/`ST_Perimeter` sobre `ST_Transform(…, 32720)`. Los resultados van a CSV y no a las capas fuente: un campo `area_m2` dentro del GeoJSON quedaría desactualizado al editar un polígono en QGIS, mientras que el script se vuelve a ejecutar. Control automático: el área sobre el elipsoide (`geography`) debe ser mayor que la UTM en menos de 0,2 % (factor de escala, ~0,079 %). Las superficies estimadas se incluyen en los totales pero siempre separadas de las visibles. En QGIS, un campo virtual `area_utm_m2` (solo en el `.qgs`) reproduce el cálculo. | 2026-12-02 |
| ADR-39 | Categorías definitivas con criterios observables (ficha, sección 1.7) | La lista preliminar solo tenía nombres. Para que la clasificación sea reproducible y defendible, cada categoría se define por su servicio principal, su horario y el tamaño o tipo de local. Las reclasificaciones se hacen en `establecimientos.csv` (fuente), conservando la categoría de campo en `observaciones`. `puesto` sigue en la lista, pero no se usa (se excluyen los ambulantes). | 2026-12-02 |
| ADR-40 | Capas finales en `gis/geojson/` generadas por `gis/scripts/exportar_geojson.py` | Separa las capas de trabajo (`gis/processed/`, editadas en QGIS o regeneradas por scripts) de la entrega validada que importará el backend (5.4). Nombres estables (`zonas`, `establecimientos`, `superficies`, `senderos`). El script valida la estructura (RFC 7946: geometría esperada, rango de coordenadas, anillos, ids, campos, referencias entre capas) y las geometrías en PostGIS (`ST_IsValid`, relación con su zona); si algo falla, no escribe nada. Atributos sin cambios hasta la 5.1, salvo el `estado` de las zonas (`validado`). Manifiesto con geometría, cantidad, fuente y licencia de cada capa. | 2026-12-03 |
| ADR-41 | Modelo de datos definitivo: 8 modelos en `zones` (ZonaUniversitaria, Sendero) y `establishments` (Categoria, Establecimiento, Horario, PrecioReferencial, Fotografia, Ambiente); `spatial` sin modelos | Sigue el ER de la tarea 1.4 con los cambios de la 3.2. `Categoria` es tabla (criterio editable en el Admin y visible en la leyenda). La superficie va dentro de `Establecimiento` (relación 1:1, evita un join). Nombres de modelos y campos en español, como el ER y los GeoJSON. | 2026-12-03 |
| ADR-42 | `s/d` → `NULL` o texto vacío; valores de lista como `choices` | Un dato desconocido no es un valor. Las listas de la ficha (sección 1.11) pasan a `choices`; los días se guardan como número (1 = lunes) para ordenar de lunes a domingo. No se guardan `responsable` ni `num_mesas` (ADR-35). | 2026-12-03 |
| ADR-43 | Sin campos derivados (`longitud_m`, `partes`, áreas) | Se calculan con ST_Length/ST_Area en EPSG:32720 (ADR-38): si se edita una geometría en el Admin, la medida no queda desactualizada. | 2026-12-03 |
| ADR-44 | Pillow 13.0.0 para `ImageField` | Django la exige para validar que un archivo subido sea una imagen. Tiene rueda para Python 3.12 en Linux (manylinux_2_28 x86_64), así que no necesita librerías del sistema en la imagen del backend. | 2026-12-03 |
| ADR-45 | Django Admin con `GISModelAdmin` (OSMWidget centrado en la UAGRM), tablas asociadas dentro de la ficha del establecimiento y medidas calculadas al mostrar | El mapa del Admin arranca en Europa si no se configura. Horarios, precios, fotos y ambientes no tienen sentido sin su establecimiento. Área y longitud se anotan en la consulta con `Area`/`Length` sobre `Transform(…, 32720)` y son de solo lectura (ADR-43). Las fotos se sirven con `static()` solo con `DEBUG=True`; producción en la tarea 8.6. | 2026-12-03 |
| ADR-46 | Interfaz primero móvil: mapa a pantalla completa, panel con pestañas (Explorar, Ficha, Análisis) como columna en escritorio y hoja deslizable en móvil; simbología con la paleta Okabe-Ito + ícono por categoría | El visitante usa sobre todo el celular dentro del campus. La paleta se validó con daltonismo simulado (ΔE mínimo 9,6 entre todos los pares); como el naranja tiene poco contraste con el blanco, el color nunca es la única pista (ícono, borde blanco y texto). La leyenda hace también de control de capas. Detalle en `docs/planning/diseno_interfaz.md`. | 2026-12-03 |
| ADR-47 | Copia temporal de las capas finales en `frontend/public/data/real/` (tarea 6.2), que se borra en la 6.3 | Vite no lee fuera de `frontend/` y el contenedor no monta `gis/` (ADR-13). Copiar funciona en la laptop y en Docker sin configuración extra; un plugin de Vite más un volumen se descartaría en la 6.3. La fuente sigue siendo `gis/geojson/` (README con el comando para comprobar que son iguales). | 2026-12-03 |
| ADR-48 | `SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"` | Con el valor por defecto de Django (`same-origin`) el navegador no envía `Referer` a sitios externos, y OSM bloquea las teselas del mapa del Admin (403 "Access blocked"), porque exige que las aplicaciones web se identifiquen. Con este valor solo se envía el origen (sin ruta ni parámetros), que es el comportamiento por defecto de los navegadores. Una prueba automática verifica la cabecera. | 2026-12-03 |
| ADR-49 | Importación con el comando `importar_gis` (actualiza por clave natural, todo o nada, validando con `full_clean()`) | Los datos pasan por las mismas reglas que el Admin. Una transacción evita estados a medias. Actualizar por clave natural en lugar de borrar y recargar mantiene estables los identificadores (API y frontend) y no pisa correcciones del Admin. Nada se borra automáticamente. `--simular` valida sin cambiar la base. Las categorías vienen de un *fixture* y las fotografías se importan solo si existe `gis/raw/fotos/` (reducidas y sin rostros). | 2026-12-03 |
| ADR-50 | API REST de solo lectura con `djangorestframework-gis` 1.3.0 (+ `django-filter` 26.2) | GeoJSON estándar desde los modelos (`GeoFeatureModelSerializer`) y filtros geográficos para la 5.7, en lugar de serializar a mano (resuelve lo diferido en el ADR-20). Endpoints `/api/zonas/`, `/api/senderos/`, `/api/establecimientos/` (lista liviana y ficha por código), `/api/superficies/` y `/api/categorias/`. Códigos en las URL; propiedades con los nombres de los GeoJSON que usa el frontend; geometrías en 4326 con 7 decimales; medidas calculadas por PostGIS en cada petición; sin paginación. El `id` del Feature sale de un campo dedicado (`feature_id`), porque la librería saca de `properties` el campo usado como id. | 2026-12-03 |
| ADR-51 | Filtros con `django-filter` y búsqueda sin tildes con la extensión `unaccent` | `?zona=`, `?categoria=a,b` (O dentro del parámetro, Y entre parámetros) y `?q=` en nombre y referencia de ubicación, con `__unaccent__icontains`: en español la gente escribe sin tildes ("cafe", "gabrieleno"). La extensión viene con la imagen de PostGIS y se instala con una migración (`UnaccentExtension`). Un código inexistente responde 400 (lo valida el formulario del filtro) para que un error del cliente no se confunda con "sin resultados". | 2026-12-03 |
| ADR-52 | Operaciones espaciales en `/api/analisis/` (app `spatial`) con índice GiST funcional sobre `ST_Transform(ubicacion, 32720)` | Cada operación SIG (distancias, más cercano, radio, superficies por zona) es un endpoint defendible por separado y la lista de establecimientos queda simple. Las medidas se hacen en 32720 (ADR-02), pero transformar la columna impide usar su índice GiST en 4326: el índice sobre la expresión transformada lo permite (`EXPLAIN`: *Index Scan using establecimiento_ubicacion_utm*). Distancia en línea recta, no por senderos (pgRouting y navegación quedan fuera de alcance). `lat`/`lon` por nombre; `radio` de 1 a 1000 m; superficies sumadas por la zona asignada, sin recortar (ADR-36). Diferencia frente a la geodésica medida: ≤ 0,04 %. | 2026-12-03 |
| ADR-53 | Pruebas de la API: contrato con el frontend, datos reales opcionales y cobertura con `coverage.py` 7.18.0 en `requirements-dev.txt` | El contrato (`tipos.ts`) detecta antes de la 6.3 diferencias que romperían la interfaz; por eso un texto opcional vacío se entrega como `null` (campo `TextoONulo`), igual que en `gis/geojson/`, aunque en la base siga vacío (ADR-42). Las pruebas con datos reales verifican invariantes y no cantidades, y se omiten si `gis/` no está montado. `coverage` es una herramienta de desarrollo: la imagen de desarrollo instala `requirements-dev.txt` y la de producción (8.6) solo `requirements.txt`. El número de consultas SQL se fija en pruebas para evitar el problema N+1. | 2026-12-03 |
| ADR-54 | El frontend consume solo la API, a través de un proxy de Vite (`/api` y `/media` → backend); se borra la copia de `frontend/public/data/real/` (cierra ADR-47) | Una sola fuente de datos: sin respaldo automático a archivos, que ocultaría un backend caído. Rutas relativas: el navegador ve un solo origen (sin CORS en desarrollo), funciona desde un celular de la red local (para él `localhost:8000` es el propio celular) y es el esquema del despliegue (8.6). `changeOrigin: false` conserva el Host para que Django arme bien la URL de las fotos; el proxy responde 502 si el backend no contesta. Cada capa se pide una vez, completa, y la zona se filtra en el navegador (~165 KB, cambio de predio instantáneo); la ficha se pide al elegir un local y se cancela si se elige otro. Costo aceptado: en la laptop (sin Docker) el mapa no muestra datos. | 2026-12-03 |
| ADR-55 | Interacción del mapa: tooltips con medidas de PostGIS en las 4 capas y una selección compartida (`App`) entre mapa y panel | Puntos, líneas y polígonos responden al usuario y muestran sus medidas calculadas en EPSG:32720 (área de predios y superficies, longitud de senderos). Una sola fuente de verdad para el elegido: el mapa lo resalta (marcador 40 px con anillo, superficie con borde de 4 px) y el panel muestra su ficha, venga la elección de donde venga. Si el local es de otra zona, cambia el selector, porque las capas se filtran por zona. `panInside` desplaza lo justo sin cambiar el zoom. Accesibilidad: Enter y espacio en los marcadores (Leaflet no lo hace), `aria-label` en vez de `title` y tooltips con nodos de texto (sin HTML de la base). | 2026-12-03 |
| ADR-56 | Búsqueda y filtros del frontend resueltos en el servidor con los parámetros de la API (`?zona=`, `?categoria=a,b`, `?q=`) | La lista liviana no trae la referencia de ubicación, y la búsqueda sin tildes ya está en PostgreSQL (`unaccent`, ADR-51) y probada (P-API-18 a 23): no se duplica en JavaScript. Pausa de 300 ms al escribir (botones y zona sin espera), cancelación de la petición anterior y resultados anteriores visibles mientras llega la respuesta. Sin filtros se reutiliza la lista completa ya cargada. Los marcadores y las superficies del mapa siguen los resultados (lo que muestra la lista es lo que muestra el mapa); zonas y senderos no se filtran. | 2026-12-03 |
| ADR-57 | Ficha completa (tarea 6.7): foto de la fachada, horarios agrupados, superficie según el criterio de trazado, detalles con valor y notas del levantamiento | La ficha responde lo que el usuario busca (diseño, sección 1) sin inventar: los días seguidos con las mismas franjas se agrupan en `horarios.ts` y los días sin franjas se resumen en "Otros días: sin horario registrado" (no "Cerrado": no se sabe); un detalle vacío (oferta, cobertura, capacidad) no se muestra; las observaciones van en un desplegable cerrado porque son largas pero útiles (p. ej. MOD-008 atiende los sábados, horario sin dato). Corrige un error de la 6.2 y la 6.4: el borde punteado, el tooltip y la ficha deducían "contorno visible" de la confianza alta; ahora `contornoDe()` (symbology.ts) lo deduce del texto del `criterio` (hoy dos valores), y MOD-008 y MOD-009 pasan a punteado. La foto se pide a `/media/` por el proxy (ADR-54), con texto alternativo y `loading="lazy"`; no se carga una foto ficticia en la base real: la tarea se cierra cuando estén las fotos reales (4 con caras por difuminar). Fechas "AAAA-MM-DD" formateadas en UTC (`fechaCorta`) para no mostrar el día anterior en UTC−4. "Abierto ahora" queda para la fase 7. | 2026-12-03 |
| ADR-58 | Geolocalización con la API del navegador, solo a pedido del usuario: una lectura por pedido (`getCurrentPosition`), estado compartido en `App` (`useUbicacion`) | El criterio de la 7.1 es obtener la ubicación con autorización: se pide al tocar "Mi ubicación" o "Activar mi ubicación", nunca al cargar. Alta precisión, límite de 15 s, lectura de hasta 30 s de antigüedad; tocar de nuevo la actualiza. Sin `watchPosition`: cada movimiento volvería a pedir distancias al servidor (7.2) y es más difícil de explicar. La posición no se guarda (solo memoria del navegador). En el mapa: punto casi negro con borde blanco (distinto de las categorías) encima de los marcadores y círculo de precisión en metros debajo de ellos y sin interacción, para no tapar los clics; el mapa encuadra el círculo con los márgenes de la 6.4 (zoom máx. 18). Errores en español: permiso denegado, conexión no segura (`window.isSecureContext`: el navegador solo da la ubicación en HTTPS o `localhost`, por eso un celular por `http://192.168.x.x` no puede usarla en desarrollo; HTTPS llega con el despliegue, 8.6), sin señal o tiempo agotado. Precisión > 100 m: aviso de distancias aproximadas. | 2026-12-03 |
| ADR-59 | Distancias del frontend desde `/api/analisis/cercanos/`: una petición sin filtros por lectura de ubicación, guardada como tabla código → distancia (`useDistancias`, en `App`) | La medida es la del SIG (ST_Distance en EPSG:32720, ADR-02 y ADR-52), no una fórmula en JavaScript. Sin filtros y una vez por lectura: la búsqueda de la 6.6 no cambia, escribir no recalcula, y la ficha tiene la distancia aunque el elegido quede fuera de los filtros; con 13 locales la respuesta pesa ~3 KB (si crecieran a cientos, convendría pedir solo los filtrados). Con distancias la lista se ordena del más cercano al más lejano. Formato: metros enteros hasta 1 km (con GPS de ±15 m los decimales no significan nada), km con un decimal desde ahí y "≈" con precisión baja (> 100 m); en la ficha "en línea recta desde tu ubicación" (por los senderos haría falta pgRouting, fuera de alcance). | 2026-12-03 |
| ADR-60 | Más cercano con `/api/analisis/mas-cercano/` y filtro de categoría; el resultado pasa a ser el elegido y se dibuja una línea desde la ubicación | Aunque el primero de la tabla de la 7.2 daría lo mismo sin filtros, la consulta propia (PostGIS ordena por ST_Distance en EPSG:32720 y devuelve uno) es la operación espacial que la 7.3 demuestra y responde "la cafetería más cercana". Busca en las tres zonas; si el resultado es de otra, el selector cambia (como al elegir, 6.4). Resaltado: elegido (marcador grande con anillo) más una línea punteada no interactiva con la distancia en un tooltip permanente; el mapa encuadra los dos puntos 250 ms después (fitBounds detiene la animación del cambio de zona), con 40 px más de margen para que ningún extremo quede cortado bajo la escala. Nuevo origen de selección `'analisis'`: el panel se queda en Análisis y `EnfoqueSeleccion` no desplaza el mapa. El resultado vale para la lectura de ubicación con la que se buscó y la línea se ve mientras siga elegido. 404 de la API → "No hay … relevados". | 2026-12-03 |
| ADR-61 | Búsqueda por radio con `/api/analisis/cercanos/?radio=` (ST_DWithin en EPSG:32720 con el índice GiST funcional, ADR-52) y círculo `L.circle` en metros | La API ya valida el radio (1 a 1000 m) y ordena por distancia; el frontend no filtra ni mide nada. Deslizador de 50 a 1000 m (paso 50, 300 por defecto) y selector de categoría; se busca solo al tocar el botón (no una petición por cada paso del deslizador). `L.circle` recibe el radio en metros sobre el terreno y Leaflet lo pasa a píxeles según la latitud y el zoom, así que el círculo dibujado mide lo mismo que el radio de PostGIS. Pane propio (425, entre senderos y superficies), no interactivo, punteado, con la etiqueta "Radio de 300 m" en el borde norte; encuadre del círculo 250 ms después con 40 px de margen (como ADR-60). El resultado vale para la lectura de ubicación con la que se buscó; una nueva búsqueda (key por número de búsqueda) o "Quitar" lo reemplaza. Si los resultados son de otra zona, el selector cambia a la suya. Una nota cuenta los resultados que los filtros de Explorar ocultan en el mapa (el radio no altera esos filtros). | 2026-12-04 |
