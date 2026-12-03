import type { FeatureCollection } from 'geojson'
import { useEffect, useState } from 'react'

export type EstadoCapa<T extends FeatureCollection> =
  | { estado: 'cargando' }
  | { estado: 'lista'; datos: T }
  | { estado: 'error'; mensaje: string }

// Carga un GeoJSON con fetch. Cada capa usa su propio hook: si una falla, las
// demás se siguen mostrando.
// GeoJSON está en EPSG:4326 con orden [longitud, latitud]; Leaflet lo convierte
// a [latitud, longitud] y lo proyecta a EPSG:3857 para dibujarlo.
export function useGeoJson<T extends FeatureCollection>(url: string): EstadoCapa<T> {
  const [estado, setEstado] = useState<EstadoCapa<T>>({ estado: 'cargando' })

  useEffect(() => {
    const controller = new AbortController()
    fetch(url, { signal: controller.signal })
      .then((respuesta) => {
        if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`)
        // Si el archivo no existe, el servidor de desarrollo de Vite responde
        // con la página principal (HTML) y código 200: no es JSON.
        return respuesta.json().catch(() => {
          throw new Error('archivo no encontrado o no es JSON')
        }) as Promise<T>
      })
      .then((datos) => {
        if (datos?.type !== 'FeatureCollection' || !Array.isArray(datos.features)) {
          throw new Error('el archivo no es una FeatureCollection')
        }
        setEstado({ estado: 'lista', datos })
      })
      .catch((err: unknown) => {
        // Cancelación por desmontaje: no es un error de la capa.
        if (controller.signal.aborted) return
        setEstado({ estado: 'error', mensaje: err instanceof Error ? err.message : String(err) })
      })
    return () => controller.abort()
  }, [url])

  return estado
}
