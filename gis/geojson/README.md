# Capas finales — UAGRM FoodMap

Generadas por `gis/scripts/exportar_geojson.py` (tarea 4.7) el 2026-12-05, a partir de `gis/processed/`, después de validarlas (estructura RFC 7946 y `ST_IsValid` en PostGIS).

**No editar estos archivos a mano**: se editan las capas de `gis/processed/` (o sus fuentes) y se vuelve a ejecutar el script.

- SRC: **EPSG:4326** (WGS 84), orden `[longitud, latitud]`, sin miembro `crs` (RFC 7946).
- Para medir: transformar a **EPSG:32720** (UTM 20S). Ver `gis/processed/superficies_*.csv` (tarea 4.5).
- Tablas sin geometría (horarios, precios, fotografías, ambientes): `gis/raw/levantamiento/`, unidas por `codigo`.

| Archivo | Geometría | Elementos | Descripción | Fuente | Licencia |
|---|---|---|---|---|---|
| `zonas.geojson` | MultiPolygon | 3 | Predios universitarios: MOD (Ciudadela + Facultad del Hábitat), CAM y VAL. | OpenStreetMap (Overpass API), tareas 3.1 y 4.3. | ODbL 1.0 — © colaboradores de OpenStreetMap |
| `establecimientos.geojson` | Point | 24 | Lugares de comida y comedores (ubicación en la entrada principal). | Levantamiento en campo (2026-12-02); 10 de 13 ubicaciones corregidas sobre imagen satelital (tareas 4.2 y 4.3). | Datos propios del proyecto |
| `superficies.geojson` | MultiPolygon | 13 | Superficie física de cada establecimiento (contorno visible o estimado). | Digitalización en QGIS sobre Esri World Imagery (tarea 4.3). | Datos propios del proyecto; trazados sobre imagen de Esri, Maxar, Earthstar Geographics y la comunidad de usuarios de SIG (ver ADR-36) |
| `senderos.geojson` | LineString | 349 | Vías internas de los predios: peatonales y vehiculares internas. | OpenStreetMap (Overpass API) recortado por zona en PostGIS (tarea 4.4). | ODbL 1.0 — © colaboradores de OpenStreetMap |

## Campos

- **zonas**: `zona`, `nombre_zona`, `partes`, `fuentes_osm`, `fuente`, `fecha_descarga`, `licencia`, `atribucion`, `estado`, `validacion`
- **establecimientos**: `codigo`, `fecha_levantamiento`, `zona`, `sector`, `nombre`, `categoria`, `referencia_ubicacion`, `precision_gps_m`, `app_gps`, `largo_m`, `ancho_m`, `metodo_medicion`, `cobertura`, `capacidad_personas`, `tipo_oferta`, `atiende_vacaciones`, `estado_validacion`, `observaciones`
- **superficies**: `codigo`, `criterio`, `confianza`, `fuente_imagen`, `observaciones`
- **senderos**: `zona`, `tipo`, `highway`, `superficie`, `nombre`, `osm_id`, `osm_parte`, `osm_version`, `osm_fecha_edicion`, `longitud_m`, `fuente`, `fecha_descarga`, `licencia`, `atribucion`

Detalle de cada capa y de sus decisiones: `docs/PROGRESS.md` (tareas 3.1 a 4.7) y `docs/ARCHITECTURE.md` (ADR-30 a ADR-40).
