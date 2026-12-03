import type { FeatureCollection, LineString, MultiPolygon, Point } from 'geojson'
import type { ZonaCodigo } from '../mapConfig'
import type { CategoriaCodigo } from '../symbology'

// Atributos de las capas de gis/geojson/ (ver gis/geojson/README.md). Solo se
// declaran los que usa el mapa; el resto llega igual, pero no se lee.

export interface ZonaProps {
  zona: ZonaCodigo
  nombre_zona: string
}

export interface SenderoProps {
  zona: ZonaCodigo
  tipo: 'peatonal' | 'vehicular interno'
  nombre: string | null
}

export interface SuperficieProps {
  codigo: string
  confianza: 'alta' | 'media' | 'baja'
}

export interface EstablecimientoProps {
  codigo: string
  nombre: string | null
  categoria: CategoriaCodigo
  zona: ZonaCodigo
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
