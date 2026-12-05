# Pruebas de la API REST — UAGRM FoodMap (tarea 5.8)

**Fecha de ejecución:** 2026-12-03 · **Equipo:** PC de escritorio (Docker) · **Backend:** Django 5.2.19, DRF 3.18.3, djangorestframework-gis 1.3.0, PostGIS (imagen `postgis/postgis`).

Este informe documenta las pruebas automatizadas de la API de solo lectura (tareas 5.5 a 5.7): qué verifica cada una, cómo se ejecutan y el resultado obtenido. La tarea 8.2 agregó las pruebas del comando `validar_datos` (sección 4.7; resultado de la validación en `validacion_geografica.md`). Todos los resultados que se indican corresponden a ejecuciones reales. Las pruebas funcionales de los casos de uso desde la interfaz corresponden a la tarea 8.1.

## 1. Cómo se ejecutan

Desde la raíz del repositorio, con Docker Desktop abierto:

```bash
# Suite completa (datos ficticios; las pruebas con datos reales se omiten)
docker compose run --rm backend python manage.py test

# Suite completa incluyendo los datos reales de gis/
docker compose run --rm -v ./gis:/gis backend python manage.py test

# Cobertura
docker compose run --rm -v ./gis:/gis backend sh -c "coverage run --data-file=/tmp/.coverage manage.py test && coverage report --data-file=/tmp/.coverage"
```

En Git Bash de Windows se antepone `MSYS_NO_PATHCONV=1` cuando se monta `gis/`, para que no se traduzca la ruta `/gis`.

Cada prueba crea una base de datos PostGIS temporal (`test_…`), carga sus datos y la destruye al terminar: la base de desarrollo no se modifica.

## 2. Datos de prueba

| Conjunto | Origen | Uso |
|---|---|---|
| Ficticio | `backend/apps/establishments/datos_prueba/gis_ficticio/` (marcado `[FICTICIO]`): 1 zona VAL cuadrada, 1 sendero, VAL-001 con superficie, 2 horarios y 1 precio | Pruebas con resultados conocidos de antemano. Algunas agregan locales ficticios, por ejemplo uno a **exactamente 100 m** de VAL-001, medido en UTM 20S |
| Real | `gis/` del repositorio, cargado con `importar_gis`: 3 zonas, 349 senderos y 13 establecimientos | Invariantes que deben cumplirse con cualquier versión del levantamiento |

## 3. Resultado

```
Ran 80 tests in 23.554s
OK
```

Sin `gis/` montado: 71 OK y 9 omitidas (`skipped`).

**Tarea 8.2 (2026-12-04):** con las 15 pruebas de `validar_datos`, `Ran 95 tests … OK` con `gis/` montado; sin montarlo, 86 OK y 9 omitidas, en 6 ejecuciones seguidas. También pasan con `python -W error::ResourceWarning`, que convierte en error cualquier archivo o conexión sin cerrar.

| Archivo | Pruebas | Ámbito |
|---|---|---|
| `config/tests.py` | 6 | Health, CORS y Referrer-Policy |
| `apps/establishments/test_api.py` | 17 | Endpoints (5.5) y filtros (5.6) |
| `apps/establishments/test_contrato.py` | 13 | Contrato con el frontend, 404, API navegable, consultas SQL y fotografías (5.8) |
| `apps/spatial/tests.py` | 10 | Operaciones espaciales (5.7) |
| `config/test_datos_reales.py` | 9 | Datos reales (5.8) |
| **API** | **55** | |
| `apps/zones/tests.py`, `apps/establishments/tests.py` | 19 | Admin, reglas del modelo y restricciones de la base (5.3) |
| `apps/establishments/test_importacion.py` | 6 | Comando `importar_gis` (5.4) |
| **Total hasta la 7.5** | **80** | |
| `apps/spatial/test_validacion.py` | 15 | Comando `validar_datos` (8.2) |
| **Total** | **95** | |

## 4. Catálogo de casos de la API

Resultado de todos los casos: **OK** (ejecución del 2026-12-03).

### 4.1 Estado del servicio y seguridad (`config/tests.py`)

| ID | Caso | Verifica |
|---|---|---|
| P-API-01 | `GET /api/health/` | 200 con la versión de PostGIS |
| P-API-02 | CORS con el origen del frontend | Cabecera `Access-Control-Allow-Origin` presente |
| P-API-03 | CORS con un origen no autorizado | Cabecera ausente |
| P-API-04 | Base de datos caída | 503 |
| P-API-05 | `POST /api/health/` | 405, solo GET |
| P-API-06 | Referrer-Policy | `strict-origin-when-cross-origin` (teselas de OSM en el Admin) |

### 4.2 Endpoints (`test_api.py`, `ApiTests`)

| ID | Caso | Verifica |
|---|---|---|
| P-API-07 | `GET /api/` | Lista los 5 endpoints |
| P-API-08 | `/api/zonas/` | FeatureCollection de MultiPolygon; `area_m2` igual a `ST_Area(ST_Transform(geom, 32720))` |
| P-API-09 | `/api/zonas/VAL/` y `/api/zonas/XXX/` | Detalle por código; 404 |
| P-API-10 | `/api/senderos/` | LineString; `longitud_m` mayor que 0 calculada por PostGIS; licencia y atribución (ODbL) en cada tramo |
| P-API-11 | `/api/establecimientos/` | Lista liviana: solo codigo, nombre, categoria, zona y sector |
| P-API-12 | `/api/establecimientos/VAL-001/` | Ficha: horarios ordenados por día, hora `HH:MM`, precio numérico y `superficie_m2` igual a PostGIS |
| P-API-13 | `/api/superficies/` | MultiPolygon con criterio y confianza |
| P-API-14 | `/api/categorias/` | Orden de la ficha: comedor, cafeteria, restaurante, kiosco, puesto |
| P-API-15 | Precisión | Como máximo 7 decimales (~1 cm) |
| P-API-16 | POST y DELETE | 405: la API es de solo lectura |
| P-API-17 | CORS en la API | Origen del frontend permitido |

### 4.3 Filtros (`test_api.py`, `FiltrosTests`)

| ID | Caso | Verifica |
|---|---|---|
| P-API-18 | `?zona=VAL`, `?zona=MOD` | Filtra por zona; resultado vacío permitido |
| P-API-19 | `?categoria=cafeteria`, `?categoria=cafeteria,comedor` | Una o varias categorías (O) |
| P-API-20 | `?q=cafe`, `CAFÉ`, `nandu`, `Ñandú` | Mismo resultado: sin mayúsculas ni tildes (`unaccent`); también busca en la referencia |
| P-API-21 | Filtros combinados | Y entre parámetros |
| P-API-22 | Códigos inexistentes | 400 con el motivo, en cinco casos |
| P-API-23 | Senderos y superficies | `?zona=` y `?tipo=` |

### 4.4 Contrato con el frontend y casos complementarios (`test_contrato.py`)

El contrato son los atributos que lee el frontend, declarados en `frontend/src/features/map/layers/tipos.ts`.

| ID | Caso | Verifica |
|---|---|---|
| P-API-24 | Zonas | `zona` ∈ {MOD, CAM, VAL}; `nombre` texto |
| P-API-25 | Senderos | `zona`, `tipo` ∈ {peatonal, vehicular interno}; `nombre` texto o **null** |
| P-API-26 | Superficies | `codigo`; `confianza` ∈ {alta, media, baja} |
| P-API-27 | Establecimientos | `codigo`, `nombre` (texto o null), `categoria` y `zona` válidos |
| P-API-28 | Nombre vacío | Llega como **null** en la lista, la ficha y el análisis; en la base sigue siendo texto vacío (ADR-42) |
| P-API-29 | Nombre con texto | No cambia |
| P-API-30 | Detalles inexistentes | 404 en establecimiento, superficie (también de un local sin superficie), categoría y sendero |
| P-API-31 | Ficha sin superficie | `superficie_m2 = null`; horarios y precios vacíos |
| P-API-32 | API navegable | Las 8 URL de lista y análisis responden 200 en HTML |
| P-API-33 | Formato por defecto | `application/json` |
| P-API-34 | Consultas SQL frente a cantidad de datos | Con 3 locales más (con horarios), cada endpoint hace **las mismas** consultas: sin el problema N+1 |
| P-API-35 | Consultas de lista y ficha | Lista: **1** consulta. Ficha: **4** (establecimiento, horarios, precios, fotografías) |
| P-API-36 | Fotografía en la ficha | URL absoluta `http://…/media/fotos/…` y archivo guardado en `MEDIA_ROOT` |

### 4.5 Operaciones espaciales (`apps/spatial/tests.py`)

| ID | Caso | Verifica |
|---|---|---|
| P-API-37 | `cercanos` | Orden por distancia: VAL-001 a 0,0 m y el local a 100 m a **100,0 ± 0,1 m** |
| P-API-38 | Distancia contra PostGIS | Igual a `ST_Distance` en 32720 (± 0,05 m) y a menos del 0,1 % de la geodésica (`geography`) |
| P-API-39 | `cercanos` con filtros | Acepta `?categoria=` |
| P-API-40 | `radio` | 150 m incluye ambos locales; 50 m solo VAL-001 |
| P-API-41 | Índice espacial | El `EXPLAIN` de la consulta usa `establecimiento_ubicacion_utm` |
| P-API-42 | `mas-cercano` | Feature correcto a 10,0 m |
| P-API-43 | `mas-cercano` con filtros | La categoría cambia el resultado; 404 sin resultados |
| P-API-44 | `analisis/superficies` | Área del predio y suma de superficies iguales a PostGIS; cuenta de locales con y sin superficie |
| P-API-45 | Parámetros inválidos | 400 en `lat=200`, `radio=0`, `radio=5000`, `lat=abc`, falta de `lon` y `zona=XYZ` |
| P-API-46 | Solo lectura | POST responde 405 |

### 4.6 Datos reales (`config/test_datos_reales.py`)

Se comprueban invariantes, no cantidades: siguen valiendo cuando el levantamiento cambie.

| ID | Caso | Verifica |
|---|---|---|
| P-API-47 | Geometrías | 0 inválidas (`ST_IsValid`) en zonas, senderos, ubicaciones y superficies |
| P-API-48 | Pertenencia | Cada establecimiento está dentro de su zona (`ST_Covers`) |
| P-API-49 | Listas completas | Cada endpoint entrega tantas Features como filas hay en la base |
| P-API-50 | Fichas | Todas responden 200; `nombre` nunca es `""`; `superficie_m2` mayor que 0 cuando existe |
| P-API-51 | Senderos | Todos con `longitud_m` mayor que 0 |
| P-API-52 | Filtro por categoría | La suma de los resultados por categoría es igual al total |
| P-API-53 | `cercanos` | Desde un punto del predio MOD: devuelve todos, ordenados, y cada distancia difiere de la geodésica en menos de 0,1 % |
| P-API-54 | `radio` y `mas-cercano` | Con 50, 300 y 1000 m, el radio devuelve exactamente los de `cercanos` con distancia menor o igual al radio; `mas-cercano` es el primero |
| P-API-55 | `analisis/superficies` | Área del predio igual a `/api/zonas/`; suma igual a la de `/api/superficies/` por zona |

### 4.7 Validación de la información geográfica (`apps/spatial/test_validacion.py`, tarea 8.2)

Datos ficticios importados con `importar_gis` (con su foto). Cada caso siembra un error y comprueba el mensaje y que el comando termine con error (`CommandError`, código 1). Resultado: **OK** (2026-12-04).

| ID | Caso | Verifica |
|---|---|---|
| P-VAL-01 | Datos correctos | 0 errores; los 5 grupos; compara con las fuentes (0,00 cm; CSV iguales); `pendiente` es AVISO |
| P-VAL-02 | `--sin-fuentes` | Avisa que no compara y no compara |
| P-VAL-03 | Origen sin `geojson/` | Avisa que no compara, sin error |
| P-VAL-04 | Polígono en corbata | `geometría inválida: Self-intersection` |
| P-VAL-05 | Latitud y longitud invertidas | Fuera del área del proyecto |
| P-VAL-06 | Entrada fuera de la zona | `ST_Covers` falso; no se confunde con "fuera del área" |
| P-VAL-07 | Superficies superpuestas | Área común en m²; entradas duplicadas; código ausente del GeoJSON |
| P-VAL-08 | Sendero fuera de la zona | Sale de su zona (tolerancia 5 cm) |
| P-VAL-09 | Código y sector de otra zona | Dos errores de atributo |
| P-VAL-10 | Foto sin archivo | Falta el archivo en `MEDIA_ROOT` |
| P-VAL-11 | Fecha futura | Fecha de levantamiento futura |
| P-VAL-12 | Superficie sin criterio | Superficie sin criterio o sin confianza |
| P-VAL-13 | Punto movido 1,1 m | Hausdorff contra el GeoJSON > 1 cm; único error |
| P-VAL-14 | Estado distinto del GeoJSON | Atributo distinto |
| P-VAL-15 | GPS de campo en las observaciones | Distancia de ~10,6 m (INFO), sin error |

### 4.8 Camino por los senderos (`apps/spatial/test_rutas.py`, ADR-67)

Algoritmo con redes pequeñas en coordenadas planas (sin base) y API con una red FICTICIA de medidas conocidas, en metros desde VAL-001 (esquema en el archivo). Resultado: **OK** (2026-12-05); suite completa `Ran 109 tests … OK`.

| ID | Caso | Verifica |
|---|---|---|
| P-RUTA-01 | `subtramo` | Parte de una polilínea entre dos distancias, en los dos sentidos |
| P-RUTA-02 | Dos ramas | Dijkstra elige la de 14,1 m y no la de 30 m |
| P-RUTA-03 | Componentes separados | Sin camino |
| P-RUTA-04 | Lejos de la red | A más de 100 m no se ancla |
| P-RUTA-05 | Zona del anclaje | El destino se ancla en un tramo de su zona |
| P-RUTA-06 | Rodeo por la red | `ruta`: 25 + 142 + 12 = 179 m, vértices (60,30) (130,30) (130,−12) (100,−12), `destino` = entrada del local |
| P-RUTA-07 | Mismo tramo | 5 + 40 + 30 = 75 m, sin pasar por nodos |
| P-RUTA-08 | Junto al local | Tipo `directo`, 5 m (ir al sendero y volver sería más largo) |
| P-RUTA-09 | Sin camino | Tipo `linea_recta`, motivo `sin_camino`, longitud = distancia recta |
| P-RUTA-10 | Punto lejos de la red | Tipo `linea_recta`, motivo `lejos_de_la_red` |
| P-RUTA-11 | Parámetros | Código inexistente 404; sin lat/lon 400 |
| P-RUTA-12 | Más cercano caminando | Elige VAL-001 (115 m caminando) aunque VAL-002 esté más cerca en línea recta (40,3 m); igual a la longitud de `ruta` |
| P-RUTA-13 | Más cercano sin camino | Usa la línea recta; `distancia_red_m` null |
| P-RUTA-14 | Más cercano lejos de la red | Usa la línea recta; `distancia_red_m` null |

## 5. Problemas encontrados por las pruebas y corregidos

| Caso | Problema | Corrección |
|---|---|---|
| P-API-28 | El nombre vacío llegaba como `""`. El frontend muestra "Sin nombre visible" con `nombre ?? …`, que no actúa sobre una cadena vacía: MOD-001 se habría mostrado sin texto al pasar el frontend a la API (tarea 6.3) | Campo `TextoONulo` en los serializadores: `""` se entrega como `null`, igual que en `gis/geojson/`. Con datos reales, MOD-001 responde `nombre: null` |
| P-API-35 | La lista de establecimientos hacía **4** consultas: cargaba horarios, precios y fotografías que no muestra | `prefetch_related` solo en la ficha (`get_queryset`). La lista hace **1** consulta |
| (5.6) | `?categoria=cafeteria` respondía 500 | Corregido en la 5.6 (`field_name="categoria__codigo"`) |
| P-API-41 (8.2) | Fallo intermitente al agregar las pruebas de la 8.2 (3 de 5 ejecuciones de la suite completa; aislada pasaba, y sin las pruebas nuevas pasaba 4 de 4). Con las uniones a zona y categoría, el planificador recorría la tabla por el índice de `categoria_id` según las estadísticas del momento. No es un defecto de la API | El `EXPLAIN` se hace sin las uniones (`select_related(None)`): comprueba que el filtro de radio usa el índice espacial. 7 de 7 ejecuciones OK |

Pendiente para la tarea 6.3: el frontend declara `nombre_zona` para las zonas y la API entrega `nombre`. Hoy el frontend no lee ese campo; se ajusta el tipo al consumir la API.

## 6. Cobertura

`coverage.py` 7.18.0, en `requirements-dev.txt`; configuración en `backend/.coveragerc`. Mide `apps/` y `config/` sin contar migraciones ni archivos de prueba.

```
Name                                                      Stmts   Miss  Cover   Missing
---------------------------------------------------------------------------------------
apps/establishments/admin.py                                 50      1    98%   60
apps/establishments/apps.py                                   4      0   100%
apps/establishments/filters.py                               19      0   100%
apps/establishments/management/commands/importar_gis.py     183     14    92%   81, 87, 168, 196, 228-229, 237-238, 242-243, 256-257, 264, 302
apps/establishments/models.py                               153      5    97%   182, 233, 260, 290, 326
apps/establishments/serializers.py                           63      0   100%
apps/establishments/views.py                                 29      0   100%
apps/spatial/admin.py                                         1      0   100%
apps/spatial/apps.py                                          4      0   100%
apps/spatial/models.py                                        1      0   100%
apps/spatial/serializers.py                                  25      0   100%
apps/spatial/urls.py                                          4      0   100%
apps/spatial/views.py                                        42      0   100%
apps/zones/admin.py                                          45      0   100%
apps/zones/apps.py                                            4      0   100%
apps/zones/filters.py                                         8      0   100%
apps/zones/models.py                                         51      0   100%
apps/zones/serializers.py                                    33      0   100%
apps/zones/views.py                                          16      0   100%
config/settings.py                                           38      2    95%   28, 36
config/urls.py                                               19      0   100%
config/views.py                                              19      0   100%
---------------------------------------------------------------------------------------
TOTAL                                                       811     22    97%
```

- **Capa de la API** (serializadores, vistas, filtros y rutas de las tres apps): **100 %**.
- Líneas sin probar, fuera de la API:
  - `importar_gis`: mensajes de error por archivos ausentes, día desconocido o superficie sin establecimiento, y la actualización de una foto ya importada.
  - `models.py`: métodos `__str__` y una salida anticipada de `clean()`.
  - `admin.py`: la miniatura de la foto.
  - `settings.py`: el error por variable de entorno faltante.

## 7. Tiempos de respuesta y tamaños con datos reales

Servidor de desarrollo (`runserver`, `DEBUG=True`) en Docker Desktop. Tiempo total medido con `curl -w %{time_total}` desde el equipo anfitrión: 5 repeticiones tras una petición de calentamiento, de las que se informa la mediana. Punto de consulta: `lat=-17.7739&lon=-63.1928` (ubicación de MOD-001).

| Endpoint | Estado | Tamaño | Mediana |
|---|---|---|---|
| `/api/zonas/` | 200 | 5,0 KB | 51 ms |
| `/api/senderos/` | 200 | 153,0 KB | 467 ms |
| `/api/establecimientos/` | 200 | 2,7 KB | 73 ms |
| `/api/establecimientos/MOD-006/` | 200 | 1,4 KB | 75 ms |
| `/api/superficies/` | 200 | 4,5 KB | 63 ms |
| `/api/categorias/` | 200 | 0,9 KB | 25 ms |
| `/api/establecimientos/?zona=MOD&categoria=cafeteria&q=cafe` | 200 | 0,2 KB | 65 ms |
| `/api/analisis/cercanos/?…` | 200 | 3,0 KB | 72 ms |
| `/api/analisis/cercanos/?…&radio=300` | 200 | 1,2 KB | 84 ms |
| `/api/analisis/mas-cercano/?…` | 200 | 0,2 KB | 62 ms |
| `/api/analisis/superficies/` | 200 | 0,4 KB | 54 ms |

Los senderos son la respuesta más pesada: 349 líneas con todas sus coordenadas y los atributos de OSM. El frontend los pide una sola vez al cargar el mapa. Los tiempos son del servidor de desarrollo y no representan el despliegue (tarea 8.6).
