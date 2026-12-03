import type { FeatureCollection } from 'geojson'
import { useMemo, useState } from 'react'
import { MapContainer, ScaleControl, TileLayer } from 'react-leaflet'
import './fixLeafletIcons'
import { CapaEstablecimientos, CapaSenderos, CapaSuperficies, CapaZonas } from './layers/Capas'
import { type CapaId, type Establecimientos, NOMBRE_CAPA, type Senderos, type Superficies, type Zonas } from './layers/tipos'
import { type EstadoCapa, useGeoJson } from './layers/useGeoJson'
import LocateButton from './LocateButton'
import MapLegend from './MapLegend'
import { CAPAS_URL, INITIAL_BOUNDS, OSM_ATTRIBUTION, OSM_MAX_ZOOM, OSM_TILE_URL } from './mapConfig'
import type { CategoriaCodigo } from './symbology'

export type Visibilidad = Record<CapaId, boolean>

const TODAS_VISIBLES: Visibilidad = { establecimientos: true, superficies: true, senderos: true, zonas: true }

// Lo que muestra la leyenda junto al nombre de cada capa.
export type Conteo = number | 'cargando' | 'error'

function cantidad(capa: EstadoCapa<FeatureCollection>): Conteo {
  return capa.estado === 'lista' ? capa.datos.features.length : capa.estado
}

export default function MapView() {
  const zonas = useGeoJson<Zonas>(CAPAS_URL.zonas)
  const senderos = useGeoJson<Senderos>(CAPAS_URL.senderos)
  const superficies = useGeoJson<Superficies>(CAPAS_URL.superficies)
  const establecimientos = useGeoJson<Establecimientos>(CAPAS_URL.establecimientos)
  const [visibles, setVisibles] = useState<Visibilidad>(TODAS_VISIBLES)

  // Categoría de cada establecimiento por código, para colorear su superficie.
  const categorias = useMemo(() => {
    const mapa = new Map<string, CategoriaCodigo>()
    if (establecimientos.estado === 'lista') {
      for (const f of establecimientos.datos.features) mapa.set(f.properties.codigo, f.properties.categoria)
    }
    return mapa
  }, [establecimientos])

  const estados = { establecimientos, superficies, senderos, zonas }
  const conteos = {
    establecimientos: cantidad(establecimientos),
    superficies: cantidad(superficies),
    senderos: cantidad(senderos),
    zonas: cantidad(zonas),
  }
  const errores = (Object.keys(estados) as CapaId[]).flatMap((id) => {
    const capa = estados[id]
    return capa.estado === 'error' ? [`${NOMBRE_CAPA[id]} (${capa.mensaje})`] : []
  })

  const alternar = (id: CapaId) => setVisibles((v) => ({ ...v, [id]: !v[id] }))

  return (
    <div className="relative h-full w-full">
      <MapContainer bounds={INITIAL_BOUNDS} className="h-full w-full">
        <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} maxZoom={OSM_MAX_ZOOM} />
        {/* Escala métrica: en un SIG, el mapa debe indicar su escala. */}
        <ScaleControl position="bottomleft" imperial={false} />
        {visibles.zonas && zonas.estado === 'lista' && <CapaZonas datos={zonas.datos} />}
        {visibles.senderos && senderos.estado === 'lista' && <CapaSenderos datos={senderos.datos} />}
        {visibles.superficies && superficies.estado === 'lista' && (
          <CapaSuperficies datos={superficies.datos} categorias={categorias} />
        )}
        {visibles.establecimientos && establecimientos.estado === 'lista' && (
          <CapaEstablecimientos datos={establecimientos.datos} />
        )}
      </MapContainer>
      <MapLegend visibles={visibles} conteos={conteos} onAlternar={alternar} />
      <LocateButton />
      {errores.length > 0 && (
        <div
          role="alert"
          className="absolute bottom-20 left-1/2 z-[1000] w-max max-w-[calc(100%-1rem)] -translate-x-1/2 rounded bg-red-100 px-4 py-2 text-sm text-red-800 shadow md:bottom-8"
        >
          No se pudo cargar: {errores.join('; ')}.
        </div>
      )}
    </div>
  )
}
