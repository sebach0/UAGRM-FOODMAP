
// Leaflet usa el orden [latitud, longitud] (GeoJSON usa [longitud, latitud]).

export type ZonaCodigo = 'MOD' | 'CAM' | 'VAL'

// Lo que se elige en el selector de zona (tarea 6.5).
export type ZonaSeleccion = ZonaCodigo | 'TODAS'

// Rectángulo [[sur, oeste], [norte, este]] en grados (EPSG:4326).
export type Limites = [[number, number], [number, number]]

export interface ZonaVista {
  codigo: ZonaCodigo
  nombre: string
  nombreCorto: string
  // Rectángulo que contiene el predio.
  limites: Limites
}

// Extensión de cada predio, calculada a partir de gis/geojson/zonas.geojson
// (OpenStreetMap, tarea 4.7) y redondeada a 4 decimales hacia afuera (~11 m).
// La usa el selector de zonas (tarea 6.5) para encuadrar el mapa.
export const ZONAS: readonly ZonaVista[] = [
  { codigo: 'MOD', nombre: 'Módulos universitarios', nombreCorto: 'Módulos', limites: [[-17.7792, -63.1990], [-17.7689, -63.1908]] },
  { codigo: 'CAM', nombre: 'Campo Universitario', nombreCorto: 'Campo', limites: [[-17.7798, -63.1934], [-17.7750, -63.1900]] },
  { codigo: 'VAL', nombre: 'Vallecitos', nombreCorto: 'Vallecitos', limites: [[-17.7004, -63.1492], [-17.6950, -63.1409]] },
]

// Vista inicial: los Módulos, donde están 11 de los 13 establecimientos
// relevados. Vallecitos queda a ~10 km: con los tres predios a la vez los
// establecimientos se verían demasiado pequeños.
export const ZONA_INICIAL: ZonaSeleccion = 'MOD'

// "Todas": el rectángulo que contiene los tres predios.
const LIMITES_TODAS: Limites = [
  [Math.min(...ZONAS.map((z) => z.limites[0][0])), Math.min(...ZONAS.map((z) => z.limites[0][1]))],
  [Math.max(...ZONAS.map((z) => z.limites[1][0])), Math.max(...ZONAS.map((z) => z.limites[1][1]))],
]

export function limitesDe(seleccion: ZonaSeleccion): Limites {
  return seleccion === 'TODAS' ? LIMITES_TODAS : (ZONAS.find((z) => z.codigo === seleccion) ?? ZONAS[0]).limites
}

export const INITIAL_BOUNDS: Limites = limitesDe(ZONA_INICIAL)

// Mapa base de OpenStreetMap (proyección EPSG:3857, la que usa Leaflet por defecto).
// La atribución es obligatoria según la licencia ODbL de OpenStreetMap.
export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
export const OSM_MAX_ZOOM = 19

// Capas reales: copia temporal de gis/geojson/ en frontend/public/data/real/
// (tarea 6.2, ADR-47). Desde la tarea 6.3 se cargan desde la API REST.
export const CAPAS_URL = {
  zonas: '/data/real/zonas.geojson',
  senderos: '/data/real/senderos.geojson',
  superficies: '/data/real/superficies.geojson',
  establecimientos: '/data/real/establecimientos.geojson',
} as const
