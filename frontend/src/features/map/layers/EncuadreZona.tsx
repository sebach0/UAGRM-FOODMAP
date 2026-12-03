import type { FitBoundsOptions, PointExpression } from 'leaflet'
import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import { limitesDe, type ZonaSeleccion } from '../mapConfig'

// Encuadra el mapa en la zona elegida (tarea 6.5). No dibuja nada: usa la
// instancia de Leaflet (useMap) cada vez que cambia la zona.

// Márgenes en píxeles para que el predio no quede bajo los controles:
// - móvil: la hoja del panel plegada ocupa 56 px abajo;
// - escritorio: la leyenda abierta ocupa ~250 px a la derecha.
const MARGEN = 24
const HOJA_MOVIL = 56
const LEYENDA_ESCRITORIO = 250

function opcionesDeEncuadre(): FitBoundsOptions {
  const movil = !window.matchMedia('(min-width: 768px)').matches
  const abajoDerecha: PointExpression = movil
    ? [MARGEN, MARGEN + HOJA_MOVIL]
    : [MARGEN + LEYENDA_ESCRITORIO, MARGEN]
  return { paddingTopLeft: [MARGEN, MARGEN], paddingBottomRight: abajoDerecha }
}

export default function EncuadreZona({ zona }: { zona: ZonaSeleccion }) {
  const map = useMap()
  const primeraVez = useRef(true)

  useEffect(() => {
    const opciones = opcionesDeEncuadre()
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
