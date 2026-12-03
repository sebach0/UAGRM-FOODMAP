import type { Feature, FeatureCollection } from 'geojson'
import type { Layer, PathOptions } from 'leaflet'
import { useEffect, useState } from 'react'
import { GeoJSON, MapContainer, ScaleControl, TileLayer } from 'react-leaflet'
import './fixLeafletIcons'
import LocateButton from './LocateButton'
import MapLegend from './MapLegend'
import {
  INITIAL_BOUNDS,
  OSM_ATTRIBUTION,
  OSM_MAX_ZOOM,
  OSM_TILE_URL,
  TEST_GEOJSON_URL,
} from './mapConfig'

// Simbología provisional según el tipo de geometría.
// (Los puntos usan el marcador por defecto; style solo aplica a líneas y polígonos.)
function styleByGeometry(feature?: Feature): PathOptions {
  switch (feature?.geometry.type) {
    case 'LineString':
    case 'MultiLineString':
      return { color: '#b45309', weight: 4, dashArray: '8 6' }
    case 'Polygon':
    case 'MultiPolygon':
      return { color: '#047857', weight: 2, fillColor: '#10b981', fillOpacity: 0.3 }
    default:
      return {}
  }
}

// Popup con los atributos básicos. Se usa textContent (no HTML) para evitar
// inyección de código cuando los datos provengan de la API.
function bindFeaturePopup(feature: Feature, layer: Layer) {
  const nombre = String(feature.properties?.nombre ?? 'Sin nombre')
  const content = document.createElement('div')
  const title = document.createElement('strong')
  title.textContent = nombre
  const type = document.createElement('div')
  type.textContent = `Geometría: ${feature.geometry.type}`
  content.append(title, type)
  layer.bindPopup(content)
}

export default function MapView() {
  const [data, setData] = useState<FeatureCollection | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Carga del GeoJSON local. GeoJSON usa EPSG:4326 con orden [longitud, latitud];
  // Leaflet lo convierte a [latitud, longitud] y lo proyecta a EPSG:3857.
  useEffect(() => {
    const controller = new AbortController()
    fetch(TEST_GEOJSON_URL, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json() as Promise<FeatureCollection>
      })
      .then(setData)
      .catch((err: unknown) => {
        if (!controller.signal.aborted) {
          setError(`No se pudo cargar la capa de prueba (${String(err)})`)
        }
      })
    return () => controller.abort()
  }, [])

  return (
    <div className="relative h-full w-full">
      <MapContainer bounds={INITIAL_BOUNDS} className="h-full w-full">
        <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} maxZoom={OSM_MAX_ZOOM} />
        {/* Escala métrica: en un SIG, el mapa debe indicar su escala. */}
        <ScaleControl position="bottomleft" imperial={false} />
        {data && <GeoJSON data={data} style={styleByGeometry} onEachFeature={bindFeaturePopup} />}
      </MapContainer>
      <MapLegend />
      <LocateButton />
      {error && (
        <div className="absolute bottom-4 left-1/2 z-[1000] -translate-x-1/2 rounded bg-red-100 px-4 py-2 text-sm text-red-800 shadow">
          {error}
        </div>
      )}
    </div>
  )
}
