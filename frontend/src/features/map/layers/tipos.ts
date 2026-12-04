import type { FeatureCollection, LineString, MultiPolygon, Point } from 'geojson'
import type { ZonaCodigo } from '../mapConfig'
import type { CategoriaCodigo } from '../symbology'

// Atributos de las capas que entrega la API (tarea 6.3; contrato probado en
// backend/apps/establishments/test_contrato.py). Solo se declaran los que usa la
// interfaz; el resto llega igual, pero no se lee. Un nombre desconocido llega null.

// Las medidas (area_m2, longitud_m) las calcula PostGIS en EPSG:32720; el mapa las
// muestra en los tooltips (tarea 6.4).

export interface ZonaProps {
  zona: ZonaCodigo
  nombre: string
  area_m2: number
}

export interface SenderoProps {
  zona: ZonaCodigo
  tipo: 'peatonal' | 'vehicular interno'
  nombre: string | null
  longitud_m: number
}

export interface SuperficieProps {
  codigo: string
  // Cómo se obtuvo el contorno (visible o estimado) y la confianza son datos
  // distintos (ver contornoDe en symbology.ts).
  criterio: string
  confianza: 'alta' | 'media' | 'baja'
  area_m2: number
}

export interface EstablecimientoProps {
  codigo: string
  nombre: string | null
  categoria: CategoriaCodigo
  zona: ZonaCodigo
  sector: string
}

export type Zonas = FeatureCollection<MultiPolygon, ZonaProps>
export type Senderos = FeatureCollection<LineString, SenderoProps>
export type Superficies = FeatureCollection<MultiPolygon, SuperficieProps>
export type Establecimientos = FeatureCollection<Point, EstablecimientoProps>

export type CapaId = 'establecimientos' | 'superficies' | 'senderos' | 'zonas'

export const NOMBRE_CAPA: Record<CapaId, string> = {
  establecimientos: 'Establecimientos',
  superficies: 'Superficies',
  senderos: 'Senderos',
  zonas: 'Zonas universitarias',
}
