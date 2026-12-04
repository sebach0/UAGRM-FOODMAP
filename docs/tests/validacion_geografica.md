# Validación de la información geográfica — UAGRM FoodMap (tarea 8.2)

**Fecha de ejecución:** 2026-12-04 · **Equipo:** PC de escritorio (Docker) · **Base:** PostGIS (imagen `postgis/postgis`) · **Comprobación independiente:** QGIS, "Comprobar validez" (GEOS).

Este informe documenta cómo se validaron las geometrías y los atributos cargados en PostGIS, el resultado sobre los datos reales y las decisiones tomadas a partir de él. Todos los resultados corresponden a ejecuciones reales.

## 1. Qué se valida y cómo

El comando `python manage.py validar_datos` (`backend/apps/spatial/management/commands/validar_datos.py`, ADR-64) revisa los datos **tal como los sirve la aplicación** y los compara con los archivos de origen. No modifica nada. Clasifica cada hallazgo:

| Nivel | Significado | Efecto |
|---|---|---|
| ERROR | Dato incorrecto que hay que corregir | El comando termina con código 1 |
| AVISO | Dato posible, pero que conviene conocer o revisar | Se informa |
| INFO | Medida o recuento para el informe | Se informa |

Las medidas se hacen en **EPSG:32720** (UTM 20S) con `ST_Transform`; las geometrías se guardan en EPSG:4326.

| Grupo | Comprobación | Operación PostGIS | Nivel si falla |
|---|---|---|---|
| 1. Geometría | Validez OGC, con el motivo | `ST_IsValid`, `ST_IsValidReason` | ERROR |
| | Geometría vacía; SRID distinto de 4326 | `ST_IsEmpty`, `ST_SRID` | ERROR |
| | Dentro del área del proyecto (caja de los predios + 0,005°): detecta latitud y longitud invertidas | `ST_Extent`, `ST_Expand`, `@` | ERROR |
| | Entradas a menos de 1 m (punto duplicado) | `ST_DWithin` | AVISO |
| | Senderos con la misma geometría | `ST_Equals` | AVISO |
| | Superficie < 1 m²; sendero < 0,5 m (degenerados) | `ST_Area`, `ST_Length` | AVISO |
| 2. Topología | La entrada está dentro de su zona (ADR-36) | `ST_Covers` | ERROR |
| | Distancia de la entrada a su superficie (> 15 m) | `ST_Distance` | AVISO |
| | Superficies de locales distintos superpuestas (> 0,5 m²) | `ST_Intersects`, `ST_Intersection`, `ST_Area` | ERROR |
| | Superficie que no toca su zona | `ST_Difference`, `ST_Area` | ERROR |
| | Parte de la superficie fuera del límite OSM (permitido, ADR-36) | `ST_Difference`, `ST_Area` | AVISO |
| | Sendero dentro de su zona (5 cm de tolerancia, como la 4.7) | `ST_Buffer`, `ST_Covers` | ERROR |
| 3. Atributos | Código y sector de la misma zona que el establecimiento | — | ERROR |
| | Superficie con criterio y confianza | — | ERROR |
| | Fecha de levantamiento no futura; precios > 0 y fecha de consulta no futura | — | ERROR |
| | Horarios: día 1–7, cierre posterior a la apertura | — | ERROR |
| | Horarios: franjas del mismo día superpuestas; establecimiento sin horario | — | AVISO |
| | Fotografías: el archivo existe en `MEDIA_ROOT` | — | ERROR |
| | Sin foto de fachada; sin referencia de ubicación | — | AVISO |
| | Estado de validación: recuento; pendientes | — | INFO / AVISO |
| 4. Consistencia | Zonas, senderos, puntos y superficies iguales a `gis/geojson/` (mismos códigos y distancia de Hausdorff < 1 cm) | `ST_GeomFromGeoJSON`, `ST_HausdorffDistance` | ERROR |
| | Atributos de los puntos iguales al GeoJSON (zona, sector, nombre, categoría, estado) | — | ERROR |
| | Filas por establecimiento iguales a los CSV del levantamiento (horarios, precios, fotos) y mismos códigos | — | ERROR (fotos: AVISO) |
| 5. Exactitud posicional | Distancia entre el punto GPS de campo (guardado en las observaciones al corregir la ubicación sobre la imagen, tareas 4.2 y 4.3) y la ubicación final | `ST_Distance` | INFO |

Las operaciones de superposición (`ST_Covers`, `ST_Intersection`, `ST_Difference`) fallan con geometrías inválidas: el comando las omite en el grupo 2, porque ya quedan como ERROR en el grupo 1.

### Cómo se ejecuta

Desde la raíz del repositorio, con Docker Desktop abierto (en Git Bash, anteponer `MSYS_NO_PATHCONV=1`):

```bash
# Validación completa, comparando con gis/
docker compose run --rm -v ./gis:/gis backend python manage.py validar_datos

# Solo la base, sin comparar con los archivos
docker compose run --rm backend python manage.py validar_datos --sin-fuentes
```

## 2. Pruebas del comando

`backend/apps/spatial/test_validacion.py`: 15 pruebas con los datos **ficticios** (`gis_ficticio/`, marcados `[FICTICIO]`). Con los datos tal cual el comando no informa errores; cada prueba siembra un error y comprueba el mensaje (catálogo en `pruebas_api.md`, sección 4.7).

| Error sembrado | Detectado como |
|---|---|
| Polígono en forma de corbata (se cruza a sí mismo) | `geometría inválida: Self-intersection` |
| Latitud y longitud invertidas | `fuera del área del proyecto … ¿latitud y longitud invertidas?` |
| Entrada 200 m fuera de la zona | `la entrada queda fuera de su zona VAL` |
| Dos superficies que se pisan | `se superponen en … m²` (y entradas duplicadas a 0,00 m) |
| Sendero que sale de la zona | `sale de su zona VAL` |
| Código VAL- en una zona MOD | `el código no empieza por MOD-` y `el sector VAL-O no pertenece a la zona MOD` |
| Archivo de foto inexistente | `falta el archivo de la foto` |
| Fecha de levantamiento futura | `fecha de levantamiento futura` |
| Superficie sin criterio | `superficie sin criterio o sin confianza` |
| Punto movido 1,1 m | `la geometría difiere 1,.. m de establecimientos.geojson` |
| Estado distinto del GeoJSON | `estado_validacion: «validado» en la base, «pendiente» …` |
| Coordenada GPS de campo en las observaciones | `GPS de campo a 10,.. m` (INFO) |

Además: sin `--sin-fuentes` y con una carpeta sin `geojson/`, avisa que no comparó. Un código con formato inválido (`VAL-1`) no se siembra porque lo impide la base (restricción `CHECK` de la 5.1).

Resultado: `Ran 95 tests … OK` (suite completa del backend con `gis/` montado: 80 anteriores + 15 nuevas).

## 3. Resultado con los datos reales

### Primera ejecución (antes de las decisiones)

`Resumen: 0 errores, 5 avisos, 27 datos informativos.` Los 5 avisos: 4 superficies con parte fuera del límite OSM (ver abajo) y los 13 establecimientos en estado `pendiente`.

### Decisiones del autor (2026-12-04)

| Decisión | Detalle |
|---|---|
| Horario del sábado de MOD-008 | El autor informó **09:00 a 13:00**. Se agregó a `horarios.csv` y la observación "horario del sábado sin dato" pasó a "horario del sábado de 09:00 a 13:00, informado por el autor el 2026-12-04". Era el único dato pendiente de la tarea 3.3. |
| Estado de validación | Los **13 en `validado`** ("revisada y consistente", ficha de levantamiento, sección 1.12). El único candidato a `con_dudas` era MOD-008, por el horario que faltaba. |
| Erratas | Faltaba el punto antes de "Ubicación corregida…" en 7 observaciones (MOD-001, 002, 003, 008, 010, 011 y VAL-002): corregido. |

El diff de `establecimientos.csv` solo contiene esos cambios (13 estados, 7 puntos y la observación de MOD-008) y `horarios.csv` una fila nueva. Se volvió a ejecutar el flujo completo:

1. `establecimientos_a_geojson.py` (con el validador del levantamiento): 0 errores, 13 avisos (precisión GPS sin dato).
2. `exportar_geojson.py`: 378 geometrías válidas en PostGIS (3 zonas, 349 senderos, 13 puntos, 13 superficies).
3. `importar_gis --origen /gis`: 1 horario creado; el resto actualizado.

### Ejecución final

```
1. Geometría
  INFO  zonas: 3 geometrías revisadas
  INFO  senderos: 349 geometrías revisadas
  INFO  establecimientos: 13 geometrías revisadas
  INFO  superficies: 13 geometrías revisadas
2. Topología
  AVISO superficie MOD-002: 163,63 m² (87,75 %) fuera del límite OSM de MOD; permitido (ADR-36)
  AVISO superficie MOD-003: 136,21 m² (89,42 %) fuera del límite OSM de MOD; permitido (ADR-36)
  AVISO superficie MOD-004: 66,85 m² (93,50 %) fuera del límite OSM de MOD; permitido (ADR-36)
  AVISO superficie MOD-005: 60,71 m² (93,24 %) fuera del límite OSM de MOD; permitido (ADR-36)
  INFO  entradas y superficies: 10 entradas dentro de su superficie; junto a ella (≤ 15,00 m): MOD-003 0,35 m, MOD-004 0,68 m, MOD-005 0,95 m
3. Atributos
  INFO  establecimientos sin nombre visible: MOD-001, MOD-010, VAL-002 (permitido)
  INFO  estado de validación: validado: 13
  INFO  fotografías: 13 fotos; archivos en /app/media
4. Consistencia con las fuentes
  INFO  zonas: 3 iguales a zonas.geojson (diferencia máxima 0,00 cm)
  INFO  senderos: 349 iguales a senderos.geojson (diferencia máxima 0,00 cm)
  INFO  establecimientos: 13 iguales a establecimientos.geojson (diferencia máxima 0,00 cm)
  INFO  superficies: 13 iguales a superficies.geojson (diferencia máxima 0,00 cm)
  INFO  horarios.csv: 74 filas, iguales a la base
  INFO  precios.csv: 2 filas, iguales a la base
  INFO  fotografias.csv: 13 filas, iguales a la base
  INFO  establecimientos.csv: 13 códigos, iguales a la base
5. Exactitud posicional
  (10 líneas por establecimiento; ver la tabla de la sección 4)
  INFO  resumen: 10 ubicaciones corregidas sobre la imagen: mínimo 3,10 m, media 11,22 m, máximo 21,04 m
Resumen: 0 errores, 4 avisos, 27 datos informativos.
Sin errores.
```

Código de salida 0. La API refleja los cambios: `/api/establecimientos/MOD-008/` devuelve `estado_validacion: "validado"`, el sábado de 09:00 a 13:00 y la observación nueva.

### Interpretación de los avisos

- **MOD-002 a MOD-005, superficie fuera del límite OSM.** Las observaciones de esos locales dicen que están "sobre la acera, dentro del predio": la entrada queda dentro del límite (se comprobó con `ST_Covers`) y la mayor parte del techo queda del otro lado de la línea de OSM. ADR-36 lo permite: la pertenencia se decide por la entrada y la suma de superficies por zona no se recorta con el límite. No se corrige.
- **Entradas en el borde de su superficie (MOD-003, 004 y 005, a menos de 1 m).** La ubicación se toma en la entrada principal, que está en el contorno del local; no es un error.

## 4. Exactitud posicional del GPS de campo

En 10 establecimientos el punto GPS de campo caía en la calzada o fuera del local y se corrigió sobre imagen satelital en QGIS (tareas 4.2 y 4.3). La coordenada original quedó en las observaciones. El comando la lee y mide su distancia a la ubicación final en UTM 20S:

| Código | Distancia (m) | Desplazamiento anotado al corregir (m) |
|---|---|---|
| MOD-001 | 8,32 | 8,3 |
| MOD-002 | 3,10 | 3,1 |
| MOD-003 | 6,51 | 6,5 |
| MOD-004 | 4,05 | 4,0 |
| MOD-005 | 11,64 | 11,6 |
| MOD-008 | 19,27 | 19,3 |
| MOD-010 | 8,35 | 8,4 |
| MOD-011 | 21,04 | 21,0 |
| VAL-001 | 15,65 | 15,6 |
| VAL-002 | 14,32 | 14,3 |
| **Resumen** | **mín. 3,10 · media 11,22 · máx. 21,04** | |

Las dos columnas coinciden (redondeo a 0,1 m): el cálculo de esta tarea confirma, por otro camino, el desplazamiento registrado al corregir. Un error de ese orden es habitual en el GPS de un celular (Google Maps, sin lectura de precisión) entre edificios y árboles; por eso se corrigió sobre la imagen. MOD-006, MOD-007 y MOD-009 no se corrigieron: el usuario verificó su punto de campo sobre la imagen (tarea 4.2).

## 5. Comprobación independiente en QGIS

El usuario conectó QGIS a PostGIS (`localhost:5434`), cargó las 4 capas y ejecutó **Vectorial → Herramientas de geometría → Comprobar validez** (método GEOS) en cada una (2026-12-04; resultado informado por el usuario, sin captura):

| Capa | Válidas | No válidas | Errores |
|---|---|---|---|
| `zones_zonauniversitaria` | 3 | 0 | 0 |
| `zones_sendero` | 349 | 0 | 0 |
| `establishments_establecimiento` (`ubicacion`) | 13 | 0 | 0 |
| `establishments_establecimiento` (`superficie`) | 13 | 0 | 0 |

Coincide con `ST_IsValid` de PostGIS: dos implementaciones distintas (QGIS con GEOS desde el cliente y PostGIS en el servidor) dan el mismo resultado.

## 6. Conclusión

Geometrías y atributos validados (criterio de aceptación de la 8.2):

- 378 geometrías válidas, en EPSG:4326, dentro del área del proyecto, sin duplicados ni degenerados (PostGIS y QGIS).
- Topología coherente: cada entrada dentro de su zona, superficies sin superposición, senderos dentro de su zona.
- Atributos completos y coherentes; los 13 establecimientos validados.
- La base es igual a los archivos de origen (diferencia geométrica 0,00 cm; mismas filas que los CSV).
- Error del GPS de campo medido: 3,10–21,04 m, corregido sobre imagen.

Limitaciones conocidas (no son errores):

- Sección C de la ficha (medidas, mesas, capacidad), oferta y ambientes: sin datos (tarea 3.3); la tabla de infraestructura de la 8.4 lo reflejará.
- La precisión GPS no se registró en campo (13 avisos del validador del levantamiento).
- Superficies de MOD-001, 006, 008 y 009: contorno estimado según conocimiento del lugar (ADR-36), mostrado así en el mapa y la ficha.
