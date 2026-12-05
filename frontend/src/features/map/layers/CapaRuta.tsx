import { latLngBounds, type LatLngTuple } from 'leaflet'
import { useEffect } from 'react'
import { Pane, Polyline, Tooltip, useMap } from 'react-leaflet'
import { distancia } from '../../../lib/formato'
import { type RutaFeature, textoRuta } from '../../analisis/useRuta'
import { PRECISION_BAJA_M, type Posicion } from '../../ubicacion/useUbicacion'
import { opcionesDeEncuadre } from './margenes'

// Camino hasta el establecimiento elegido (ADR-67; antes, la línea recta del más
// cercano de la tarea 7.3). Con tipo "red": línea continua por los senderos y, en
// punteado, los tramos de acceso en línea recta (de la ubicación al sendero y del
// sendero a la entrada del local). Sin camino por la red o junto al local: una
// sola línea punteada. Encuadra todo el recorrido.
//
// Va entre los senderos (420) y la ubicación (440), debajo de los marcadores, y no
// responde al cursor: no tapa los clics a otras capas.
const Z_INDEX = 435
const COLOR = '#065f46' // emerald-800, el color de la selección
const PUNTEADO = { color: COLOR, weight: 3, dashArray: '6 6', opacity: 0.9 }

// El cambio de zona (EncuadreZona) anima el mapa hacia el predio durante 0,8 s
// y la hoja móvil tarda 200 ms en abrirse: se encuadra después, y fitBounds
// detiene la animación anterior.
const ESPERA_MS = 250
const ZOOM_MAXIMO = 18
// Con 0 m (el usuario está en la entrada) no hay línea que dibujar.
const DISTANCIA_MINIMA_LINEA_M = 1
// fitBounds deja los extremos justo en el borde del área libre: se suma el radio
// del marcador elegido (40 px) y lo que ocupan la escala y la atribución abajo.
const MARGEN_EXTREMOS_PX = 40

interface CapaRutaProps {
  desde: Posicion
  ruta: RutaFeature
}

export default function CapaRuta({ desde, ruta }: CapaRutaProps) {
  const map = useMap()
  const p = ruta.properties
  const inicio: LatLngTuple = [desde.lat, desde.lon]
  const fin: LatLngTuple = [p.destino[1], p.destino[0]] // GeoJSON: [longitud, latitud]
  const recorrido = ruta.geometry.coordinates.map(([lon, lat]): LatLngTuple => [lat, lon])
  const porLaRed = p.tipo === 'red'
  const { medida, detalle } = textoRuta(p)
  const aproximada = desde.precision > PRECISION_BAJA_M

  useEffect(() => {
    const temporizador = window.setTimeout(() => {
      const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      const puntos: LatLngTuple[] = [
        [desde.lat, desde.lon],
        ...ruta.geometry.coordinates.map(([lon, lat]): LatLngTuple => [lat, lon]),
        [ruta.properties.destino[1], ruta.properties.destino[0]],
      ]
      map.fitBounds(latLngBounds(puntos), {
        ...opcionesDeEncuadre(map, MARGEN_EXTREMOS_PX),
        maxZoom: ZOOM_MAXIMO,
        animate: !reducirMovimiento,
      })
    }, ESPERA_MS)
    return () => window.clearTimeout(temporizador)
    // Se encuadra una vez por ruta: CapaRuta se monta con key = id del pedido, y
    // desde y ruta no cambian mientras está montada.
  }, [map, desde, ruta])

  if (medida < DISTANCIA_MINIMA_LINEA_M) return null
  // Permanente: la medida se lee sin pasar el cursor.
  const etiqueta = (
    <Tooltip permanent direction="center" className="font-medium">
      {distancia(medida, aproximada)} {detalle}
    </Tooltip>
  )
  return (
    <Pane name="ruta" style={{ zIndex: Z_INDEX }}>
      {porLaRed ? (
        <>
          <Polyline positions={[inicio, recorrido[0]]} interactive={false} pathOptions={PUNTEADO} />
          <Polyline positions={recorrido} interactive={false} pathOptions={{ color: COLOR, weight: 4, opacity: 0.9 }}>
            {etiqueta}
          </Polyline>
          <Polyline positions={[recorrido.at(-1)!, fin]} interactive={false} pathOptions={PUNTEADO} />
        </>
      ) : (
        <Polyline positions={[inicio, fin]} interactive={false} pathOptions={PUNTEADO}>
          {etiqueta}
        </Polyline>
      )}
    </Pane>
  )
}
