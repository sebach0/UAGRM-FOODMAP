# Delimitación de los predios universitarios

**Tarea:** 3.1 · **Estado de los límites:** preliminares y validados por el autor (2026-12-02). Se refinan, si hace falta, y se integran a la capa definitiva en la tarea 4.3.

Este documento registra **de dónde sale** el límite de cada predio, **cómo se obtuvo**, **cómo se validó** y **cómo se resolvieron las discrepancias**. Ningún límite se dibujó a mano.

## 1. Predios y fuente seleccionada

El proyecto mantiene los **tres predios** del enunciado. El predio de Módulos es **discontinuo**: está formado por dos recintos (MultiPolygon).

| Código | Predio del proyecto | Parte | Elemento OSM | Nombre en OSM | Dirección (OSM) | Versión / última edición |
|---|---|---|---|---|---|---|
| `MOD` | Módulos universitarios | 1 | [way 326801503](https://www.openstreetmap.org/way/326801503) | Ciudadela Universitaria UAGRM | Avenida Busch | v15 · 2023-09-26 |
| `MOD` | Módulos universitarios | 2 | [way 411738469](https://www.openstreetmap.org/way/411738469) | Facultad de Ciencias del Hábitat, Diseño y Arte | — | v6 · 2025-10-11 |
| `CAM` | Campo Universitario | 1 | [way 165843591](https://www.openstreetmap.org/way/165843591) | Campus Universitario Universidad Autónoma Gabriel René Moreno | Avenida Centenario | v21 · 2023-09-25 |
| `VAL` | Vallecitos | 1 | [way 352339564](https://www.openstreetmap.org/way/352339564) | UAGRM El Vallecito | Avenida Universitario | v2 · 2025-05-12 |

**Decisiones del autor (2026-12-02):**

- **Módulos** = Ciudadela Universitaria, donde se encuentran casi todas las facultades, **más** la Facultad de Ciencias del Hábitat, un recinto aparte a 369 m. Se incorpora como segunda parte de MOD, no como un cuarto predio, para respetar el alcance de tres predios.
- **Campo Universitario** = Campus Universitario, el predio cercano al primer anillo.
- **Vallecitos** = UAGRM El Vallecito.

Los datos de OSM son coherentes con esa correspondencia. Dentro de la Ciudadela caen los elementos OSM de las facultades de Tecnología, Económicas, Contaduría y Ciencias Exactas. El Campus queda al este de la Ciudadela, más cerca del centro. Entre ambos hay una avenida de unos 50 m de ancho, cruzada por los puentes "Puente Antiguo UAGRM" y "Puente Nuevo UAGRM".

Etiquetas relevantes: todos tienen `amenity=university`. La Ciudadela y el Campus tienen además `university=campus` y los códigos `uagrm:id` (`UV-13` y `UV-32`). El límite de la Ciudadela está etiquetado `barrier=wall` (muro), el del Campus `barrier=fence` (reja metálica) y el del Hábitat `barrier=yes`.

## 2. Fuente: OpenStreetMap

- **Qué es:** base de datos geográfica libre y colaborativa. Sus datos vectoriales son nodos (puntos), vías (líneas o polígonos cerrados) y relaciones (multipolígonos), con atributos clave=valor. Las coordenadas están en WGS 84 (EPSG:4326).
- **Licencia:** Open Database License (**ODbL 1.0**).
  - **Atribución obligatoria:** "© colaboradores de OpenStreetMap" en el mapa, en el plano y en la documentación.
  - **Compartir igual:** la capa de predios, al derivar de OSM, se publica también bajo ODbL. Los datos levantados en campo (establecimientos) son propios y no derivan de OSM.
- **Trazabilidad:** cada vía tiene historial público de versiones. Se registran el ID, la versión y la fecha para poder comprobar el dato exacto usado, aunque OSM cambie después.
- **Limitación:** la calidad depende de los colaboradores y no está garantizada. Por eso los límites se validaron (sección 5).

## 3. Obtención (reproducible)

| Archivo | Contenido |
|---|---|
| `gis/raw/predios/overpass_consulta.txt` | Consulta Overpass QL (4 vías por ID, `out geom meta`) con el comando para reproducirla. |
| `gis/raw/predios/overpass_respuesta.json` | Respuesta original **sin modificar**. `timestamp_osm_base` 2026-12-02T05:35:33Z. Incluye los metadatos públicos de atribución de OSM (usuario y conjunto de cambios de la última edición). |
| `gis/scripts/osm_a_geojson.py` | Conversión a GeoJSON con la librería estándar de Python 3.12 (sin dependencias). |
| `gis/processed/predios_osm.geojson` | Resultado: FeatureCollection de 3 zonas (MultiPolygon, EPSG:4326). |

Las vías se encontraron con una búsqueda por nombre (`UAGRM`, `Gabriel René Moreno`, `Vallecito`, `Ciudad Universitaria`) en el área de Santa Cruz de la Sierra. La consulta exacta está registrada en `overpass_consulta.txt`.

Ejecución del script (desde la raíz del repositorio, en la PC con Docker):

```bash
docker compose run --rm --no-deps -v ./gis:/repo/gis -w /repo backend python gis/scripts/osm_a_geojson.py
```

Qué hace el script:

1. Comprueba que estén exactamente las 4 vías esperadas y que cada una sea un anillo cerrado.
2. Convierte `{lat, lon}` de OSM al orden `[longitud, latitud]` de GeoJSON.
3. Agrupa las vías por zona y genera **una Feature `MultiPolygon` por zona**. Así la capa tiene un solo tipo de geometría, que es además el definido para `ZonaUniversitaria` en el modelo.
4. Orienta cada anillo exterior en **sentido antihorario** (RFC 7946 §3.1.6). Tres vías venían en sentido horario y se invirtieron; la del Hábitat ya era antihoraria. Los vértices no se alteran.
5. Agrega las propiedades: `zona`, `nombre_zona`, `partes`, `fuentes_osm` (lista con `nombre_osm`, `osm_id`, `osm_version`, `osm_fecha_edicion` y `osm_url` de cada parte, en el mismo orden que los polígonos), `fuente`, `fecha_descarga`, `licencia`, `atribucion` y `estado = preliminar`.

## 4. Mediciones (PostGIS, EPSG:32720)

Calculadas sobre `gis/processed/predios_osm.geojson`, transformando de EPSG:4326 a EPSG:32720 (UTM 20S) antes de medir.

| Zona | Parte | Superficie (m²) | Superficie (ha) | Perímetro (m) | Vértices |
|---|---|---|---|---|---|
| CAM | Campus Universitario | 119 898 | 11,99 | 1 441 | 42 |
| MOD | 1 · Ciudadela Universitaria | 335 291 | 33,53 | 2 941 | 70 |
| MOD | 2 · Fac. Ciencias del Hábitat | 12 139 | 1,21 | 461 | 15 |
| **MOD** | **Total** | **347 430** | **34,74** | **3 402** | — |
| VAL | UAGRM El Vallecito | 348 628 | 34,86 | 2 427 | 32 |

| Par | ¿Se tocan? | Distancia mínima (m) |
|---|---|---|
| MOD parte 1 – MOD parte 2 | No | 369,4 |
| CAM – MOD | No | 50 |
| CAM – VAL | No | 9 423 |
| MOD – VAL | No | 8 812 (desde la parte 2) |

> Son mediciones **del límite de OSM**, no superficies oficiales de la UAGRM.

## 5. Validación

### 5.1 Automática

- `ST_IsValid`: las 3 zonas son válidas ("Valid Geometry"). Tipo `ST_MultiPolygon`, SRID 4326. `ST_NumGeometries`: MOD 2, CAM 1, VAL 1.
- `ST_IsPolygonCCW`: todos los anillos exteriores son antihorarios.
- Coordenadas dentro del rango esperado (lon −64 a −62, lat −18 a −17), lo que confirma el orden `[lon, lat]`.
- Sin superposiciones entre zonas ni entre las partes de MOD.
- Los vértices del GeoJSON son idénticos a los de la respuesta de OSM (solo cambia el sentido de recorrido).

### 5.2 Visual y de conocimiento local (realizada por el autor)

En QGIS, sobre Esri World Imagery (teselas EPSG:3857 reproyectadas al vuelo sobre el proyecto EPSG:4326):

- **MOD:** el límite sigue las calles al norte y al oeste y la avenida al este. La muesca de la esquina noreste y los entrantes del borde sur son correctos según el autor.
- **CAM:** correcto según el autor.
- **VAL:** correcto según el autor.

### 5.3 Discrepancias detectadas y resolución

| # | Observación inicial | Análisis | Resolución |
|---|---|---|---|
| D1 | El "Módulo de Servicio #4" (way 250729560) parecía estar 13 m fuera de MOD. | La posición usada era el `center` de Overpass, es decir, el **centro del rectángulo envolvente** y no un punto del edificio. El edificio rodea la muesca noreste, por eso el centro de su rectángulo caía fuera. Con la geometría completa (`ST_Intersection`), el edificio (1065 m²) queda **100 % dentro** de MOD. | **Falsa discrepancia** por el método. El límite es correcto. |
| D2 | La "Facultad de Ciencias del Hábitat, Diseño y Arte" quedaba fuera de los polígonos. | Es un recinto propio de la UAGRM en OSM (way 411738469: `amenity=university`, cercado, 1,21 ha), a 369 m de la Ciudadela, dentro de la trama urbana. | **Incorporada a MOD** como parte 2 (decisión del autor). |

**Lección metodológica:** para saber si un objeto está dentro de un predio hay que usar la geometría completa (`ST_Covers` o `ST_Intersection` sobre los polígonos), no un punto representativo. Un centro de rectángulo envolvente puede caer fuera de un polígono cóncavo.

Si en el futuro un límite necesita corrección, se hará en QGIS (tarea 4.3), documentando la imagen usada, su fecha y su licencia, y el motivo del cambio.

## 6. Observación para la tarea 3.3

OSM contiene un punto "Comedor Universitario" (`amenity=food_court`) dentro de MOD. **No se usa como dato del proyecto**: solo sirve como pista para el levantamiento en campo, donde se verificará con la ficha. Al recorrer Módulos, incluir también el recinto de la Facultad del Hábitat.
