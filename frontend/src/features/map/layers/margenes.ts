import type { FitBoundsOptions, Map as MapaLeaflet } from 'leaflet'

// Márgenes del mapa que quedan tapados por otros elementos (tareas 6.5, 6.8 y
// 6.4). Los usan EncuadreZona (encuadrar el predio) y EnfoqueSeleccion (mostrar
// el local elegido sin taparlo).

const MARGEN = 24

// Márgenes para que el predio no quede bajo lo que tapa el mapa. Se miden en
// el momento (tarea 6.8): la leyenda puede estar abierta o plegada, la hoja
// móvil plegada o abierta y los botones de zoom cambian de tamaño en
// pantallas táctiles.
// `extra`: píxeles que se suman a cada lado (p. ej. para que un marcador en el
// borde no quede cortado, CapaMasCercano).
export function opcionesDeEncuadre(map: MapaLeaflet, extra = 0): FitBoundsOptions {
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

  return {
    paddingTopLeft: [izquierda + extra, arriba + extra],
    paddingBottomRight: [derecha + extra, abajo + extra],
  }
}
