import { latLngBounds } from 'leaflet'
import { useEffect } from 'react'
import { Pane, Polyline, Tooltip, useMap } from 'react-leaflet'
import { distancia } from '../../../lib/formato'
import type { EstablecimientoCercano } from '../../analisis/useMasCercano'
import { PRECISION_BAJA_M, type Posicion } from '../../ubicacion/useUbicacion'
import { opcionesDeEncuadre } from './margenes'

// Resultado del "más cercano" en el mapa (tarea 7.3, ADR-60): línea punteada
// desde la ubicación del usuario hasta el establecimiento, con la distancia que
// calculó PostGIS, y encuadre de los dos puntos (el más cercano de Vallecitos
// puede estar a ~10 km). El marcador del establecimiento ya queda resaltado
// porque el resultado pasa a ser el elegido (6.4).
//
// La línea va entre los senderos (420) y la ubicación (440), debajo de los
// marcadores, y no responde al cursor: no tapa los clics a otras capas.
const Z_INDEX = 435
const COLOR = '#065f46' // emerald-800, el color de la selección

// El cambio de zona (EncuadreZona) anima el mapa hacia el predio durante 0,8 s
// y la hoja móvil tarda 200 ms en abrirse: se encuadra después, y fitBounds
// detiene la animación anterior.
const ESPERA_MS = 250
const ZOOM_MAXIMO = 18
// Con 0 m (el usuario está en la entrada) no hay línea que dibujar.
const DISTANCIA_MINIMA_LINEA_M = 1
// fitBounds deja los dos puntos justo en el borde del área libre: se suma el
// radio del marcador elegido (40 px) y lo que ocupan la escala y la atribución
// abajo, para que ninguno de los dos extremos quede cortado o tapado.
const MARGEN_EXTREMOS_PX = 40

interface CapaMasCercanoProps {
  desde: Posicion
  establecimiento: EstablecimientoCercano
}

export default function CapaMasCercano({ desde, establecimiento }: CapaMasCercanoProps) {
  const map = useMap()
  const [lon, lat] = establecimiento.geometry.coordinates // GeoJSON: [longitud, latitud]
  const { distancia_m: metros, codigo } = establecimiento.properties
  const aproximada = desde.precision > PRECISION_BAJA_M

  useEffect(() => {
    const temporizador = window.setTimeout(() => {
      const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      map.fitBounds(
        latLngBounds([
          [desde.lat, desde.lon],
          [lat, lon],
        ]),
        { ...opcionesDeEncuadre(map, MARGEN_EXTREMOS_PX), maxZoom: ZOOM_MAXIMO, animate: !reducirMovimiento },
      )
    }, ESPERA_MS)
    return () => window.clearTimeout(temporizador)
    // Se encuadra una vez por resultado (código y punto de partida).
  }, [map, codigo, desde.lat, desde.lon, lat, lon])

  if (metros < DISTANCIA_MINIMA_LINEA_M) return null
  return (
    <Pane name="mas-cercano" style={{ zIndex: Z_INDEX }}>
      <Polyline
        positions={[
          [desde.lat, desde.lon],
          [lat, lon],
        ]}
        interactive={false}
        pathOptions={{ color: COLOR, weight: 3, dashArray: '6 6', opacity: 0.9 }}
      >
        {/* Permanente: la medida se lee sin pasar el cursor. */}
        <Tooltip permanent direction="center" className="font-medium">
          {distancia(metros, aproximada)} en línea recta
        </Tooltip>
      </Polyline>
    </Pane>
  )
}
