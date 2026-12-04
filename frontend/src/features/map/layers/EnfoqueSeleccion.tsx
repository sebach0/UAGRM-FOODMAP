import { latLng } from 'leaflet'
import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import type { Seleccion } from '../seleccion'
import { opcionesDeEncuadre } from './margenes'
import type { Establecimientos } from './tipos'

// Lleva el mapa hasta el establecimiento elegido (tarea 6.4). No dibuja nada.
// Si ya está a la vista no se mueve; si no, se desplaza lo justo (panInside),
// sin cambiar el zoom, dejando fuera lo que tapa el mapa: leyenda, botones y,
// en móvil, la hoja del panel.

// La hoja móvil se abre con una transición de 200 ms (SidePanel): se espera a
// que termine para medir cuánto tapa.
const ESPERA_HOJA_MS = 250

interface EnfoqueSeleccionProps {
  seleccion: Seleccion | null
  establecimientos: Establecimientos | null
}

export default function EnfoqueSeleccion({ seleccion, establecimientos }: EnfoqueSeleccionProps) {
  const map = useMap()
  // Última elección atendida: cambiar de zona recrea los datos filtrados, y eso
  // no debe volver a desplazar el mapa hacia una elección anterior.
  const atendida = useRef(0)

  useEffect(() => {
    if (!seleccion || seleccion.n === atendida.current || !establecimientos) return
    const feature = establecimientos.features.find((f) => f.properties.codigo === seleccion.codigo)
    // Al cambiar de zona, el encuadre del predio (EncuadreZona) ya lo muestra.
    // El resultado del más cercano lo encuadra CapaMasCercano (tarea 7.3).
    if (seleccion.cambioZona || seleccion.origen === 'analisis' || !feature) {
      atendida.current = seleccion.n
      return
    }
    const [lon, lat] = feature.geometry.coordinates // GeoJSON: [longitud, latitud]
    // Se marca como atendida al desplazar: si el efecto se repite antes (el
    // temporizador se cancela), se vuelve a programar.
    const temporizador = window.setTimeout(() => {
      atendida.current = seleccion.n
      const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      map.panInside(latLng(lat, lon), { ...opcionesDeEncuadre(map), animate: !reducirMovimiento })
    }, ESPERA_HOJA_MS)
    return () => window.clearTimeout(temporizador)
  }, [map, seleccion, establecimientos])

  return null
}
