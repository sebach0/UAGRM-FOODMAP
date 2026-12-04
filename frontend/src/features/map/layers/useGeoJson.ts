import type { FeatureCollection } from 'geojson'
import { useEffect, useState } from 'react'
import { mensajeDeError, obtenerJson } from '../../../lib/api'

export type EstadoCapa<T extends FeatureCollection> =
  | { estado: 'cargando' }
  | { estado: 'lista'; datos: T }
  | { estado: 'error'; mensaje: string }

// Carga una capa GeoJSON de la API (tarea 6.3). Cada capa usa su propio hook:
// si una falla, las demás se siguen mostrando.
// GeoJSON está en EPSG:4326 con orden [longitud, latitud]; Leaflet lo convierte
// a [latitud, longitud] y lo proyecta a EPSG:3857 para dibujarlo.
export function useGeoJson<T extends FeatureCollection>(ruta: string): EstadoCapa<T> {
  const [estado, setEstado] = useState<EstadoCapa<T>>({ estado: 'cargando' })

  useEffect(() => {
    const controller = new AbortController()
    obtenerJson<T>(ruta, controller.signal)
      .then((datos) => {
        if (datos?.type !== 'FeatureCollection' || !Array.isArray(datos.features)) {
          throw new Error('la respuesta no es una FeatureCollection')
        }
        setEstado({ estado: 'lista', datos })
      })
      .catch((err: unknown) => {
        // Cancelación por desmontaje: no es un error de la capa.
        if (controller.signal.aborted) return
        setEstado({ estado: 'error', mensaje: mensajeDeError(err) })
      })
    return () => controller.abort()
  }, [ruta])

  return estado
}
