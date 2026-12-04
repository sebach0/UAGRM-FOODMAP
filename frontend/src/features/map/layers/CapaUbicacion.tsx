import { latLng } from 'leaflet'
import { useEffect, useRef } from 'react'
import { Circle, CircleMarker, Pane, Tooltip, useMap } from 'react-leaflet'
import { metros } from '../../../lib/formato'
import { PRECISION_BAJA_M, type Posicion } from '../../ubicacion/useUbicacion'
import { opcionesDeEncuadre } from './margenes'

// Ubicación del usuario en el mapa (tarea 7.1, ADR-58): un punto y el círculo
// de precisión que informa el navegador. Cada lectura nueva acerca el mapa.
//
// Colores: casi negro con borde blanco, distinto de las 4 categorías (el azul
// sería confundible con Cafetería). Panes propios (orden de dibujo, Capas.tsx):
//   - el círculo, debajo de los marcadores (600) y sin interacción, para no
//     tapar los clics a los establecimientos;
//   - el punto, encima de los marcadores, para que no quede escondido si el
//     usuario está en la puerta de un local.
const COLOR = '#1c1917' // stone-900
const Z_INDEX = { precision: 440, punto: 640 } as const

// Zoom máximo al acercar: muestra los edificios alrededor sin perder contexto.
const ZOOM_MAXIMO = 18
// Radio mínimo del encuadre: con una precisión de 5 m el mapa no se acerca de más.
const RADIO_MINIMO_ENCUADRE_M = 40

function Acercar({ posicion }: { posicion: Posicion }) {
  const map = useMap()
  const atendida = useRef(0)

  useEffect(() => {
    if (posicion.n === atendida.current) return
    atendida.current = posicion.n
    // Se encuadra el círculo de precisión completo (toBounds recibe el lado en
    // metros), dejando fuera lo que tapa el mapa (márgenes de la 6.4).
    const lado = 2 * Math.max(posicion.precision, RADIO_MINIMO_ENCUADRE_M)
    const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    map.fitBounds(latLng(posicion.lat, posicion.lon).toBounds(lado), {
      ...opcionesDeEncuadre(map),
      maxZoom: ZOOM_MAXIMO,
      animate: !reducirMovimiento,
    })
  }, [map, posicion])

  return null
}

export default function CapaUbicacion({ posicion }: { posicion: Posicion }) {
  const centro: [number, number] = [posicion.lat, posicion.lon]
  const baja = posicion.precision > PRECISION_BAJA_M
  return (
    <>
      <Acercar posicion={posicion} />
      <Pane name="ubicacion-precision" style={{ zIndex: Z_INDEX.precision }}>
        {/* Circle: radio en metros sobre el terreno (Leaflet lo convierte a píxeles según la latitud y el zoom). */}
        <Circle
          center={centro}
          radius={posicion.precision}
          interactive={false}
          pathOptions={{ color: COLOR, weight: 1, opacity: 0.5, fillColor: COLOR, fillOpacity: 0.08 }}
        />
      </Pane>
      <Pane name="ubicacion-punto" style={{ zIndex: Z_INDEX.punto }}>
        {/* CircleMarker: radio en píxeles, igual con cualquier zoom. */}
        <CircleMarker
          center={centro}
          radius={7}
          pathOptions={{ color: '#ffffff', weight: 3, fillColor: COLOR, fillOpacity: 1 }}
        >
          <Tooltip direction="top" offset={[0, -8]}>
            <strong>Tu ubicación</strong>
            <div>Precisión: ±{metros(Math.round(posicion.precision))}</div>
            {baja && <div>Precisión baja: las distancias serán aproximadas.</div>}
          </Tooltip>
        </CircleMarker>
      </Pane>
    </>
  )
}
