import type { LatLngExpression } from 'leaflet'

// Centro inicial: coordenadas públicas y generales de la ciudad de
// Santa Cruz de la Sierra (vista de ciudad, NO un predio universitario).
// Se reemplazará por los límites reales de los predios en las Fases 3 y 4.
// Leaflet usa el orden [latitud, longitud].
export const INITIAL_CENTER: LatLngExpression = [-17.7833, -63.1821]
export const INITIAL_ZOOM = 13

// Mapa base de OpenStreetMap (proyección EPSG:3857, la que usa Leaflet por defecto).
// La atribución es obligatoria según la licencia ODbL de OpenStreetMap.
export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
export const OSM_MAX_ZOOM = 19

// Capa GeoJSON de prueba con datos FICTICIOS (servida desde frontend/public/data).
export const TEST_GEOJSON_URL = '/data/prueba_ficticio.geojson'
