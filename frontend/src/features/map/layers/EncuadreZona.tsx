import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import { limitesDe, type ZonaSeleccion } from '../mapConfig'
import { opcionesDeEncuadre } from './margenes'

// Encuadra el mapa en la zona elegida (tarea 6.5). No dibuja nada: usa la
// instancia de Leaflet (useMap) cada vez que cambia la zona.

export default function EncuadreZona({ zona }: { zona: ZonaSeleccion }) {
  const map = useMap()
  const primeraVez = useRef(true)

  useEffect(() => {
    const opciones = opcionesDeEncuadre(map)
    const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Al abrir la página se encuadra sin animación (ya con los márgenes); en
    // cada cambio posterior, con un desplazamiento corto, salvo que el sistema
    // pida reducir el movimiento.
    if (primeraVez.current || reducirMovimiento) {
      map.fitBounds(limitesDe(zona), opciones)
    } else {
      map.flyToBounds(limitesDe(zona), { ...opciones, duration: 0.8 })
    }
    primeraVez.current = false
  }, [map, zona])

  return null
}
