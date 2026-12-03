import type { FitBoundsOptions, Map as MapaLeaflet } from 'leaflet'
import { useEffect, useRef } from 'react'
import { useMap } from 'react-leaflet'
import { limitesDe, type ZonaSeleccion } from '../mapConfig'

// Encuadra el mapa en la zona elegida (tarea 6.5). No dibuja nada: usa la
// instancia de Leaflet (useMap) cada vez que cambia la zona.

const MARGEN = 24

// Márgenes para que el predio no quede bajo lo que tapa el mapa. Se miden en
// el momento (tarea 6.8): la leyenda puede estar abierta o plegada, la hoja
// móvil plegada o abierta y los botones de zoom cambian de tamaño en
// pantallas táctiles.
function opcionesDeEncuadre(map: MapaLeaflet): FitBoundsOptions {
  const mapa = map.getContainer().getBoundingClientRect()
  const medida = (selector: string) => document.querySelector(selector)?.getBoundingClientRect()

  let arriba = MARGEN
  let derecha = MARGEN
  let abajo = MARGEN
  let izquierda = MARGEN

  // Leyenda (arriba a la derecha): se reserva su ancho o su alto, lo que
  // quite menos superficie al mapa.
  const leyenda = medida('[data-leyenda]')
  if (leyenda) {
    const porAncho = mapa.right - leyenda.left + MARGEN
    const porAlto = leyenda.bottom - mapa.top + MARGEN
    if (porAncho * mapa.height < porAlto * mapa.width) derecha = Math.max(derecha, porAncho)
    else arriba = Math.max(arriba, porAlto)
  }

  // Botones de zoom y "mi ubicación" (arriba a la izquierda): su ancho.
  const zoom = medida('.leaflet-control-zoom')
  if (zoom) izquierda = Math.max(izquierda, zoom.right - mapa.left + MARGEN / 2)

  // Hoja del panel en móvil (abajo, sobre el mapa): la parte que tapa.
  const hoja = medida('[data-hoja]')
  if (hoja && hoja.top < mapa.bottom && hoja.left < mapa.right && hoja.right > mapa.left) {
    abajo = Math.max(abajo, mapa.bottom - hoja.top + MARGEN)
  }

  return { paddingTopLeft: [izquierda, arriba], paddingBottomRight: [derecha, abajo] }
}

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
