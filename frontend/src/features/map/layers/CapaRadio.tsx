import { latLng } from 'leaflet'
import { useEffect } from 'react'
import { Circle, CircleMarker, Pane, Tooltip, useMap } from 'react-leaflet'
import type { Posicion } from '../../ubicacion/useUbicacion'
import { opcionesDeEncuadre } from './margenes'

// Círculo de la búsqueda por radio (tarea 7.4, ADR-61): el "buffer" alrededor de
// la ubicación del usuario. L.circle recibe el radio en metros sobre el terreno
// (Leaflet lo convierte a píxeles según la latitud y el zoom), así que el círculo
// mide en el mapa lo mismo que el radio con que filtró PostGIS.
//
// Va entre los senderos (420) y las superficies (430), sin interacción: no tapa
// los clics a los locales. La etiqueta "Radio de 300 m" va en el borde norte del
// círculo, para no quedar encima del punto de la ubicación (en el centro).
const Z_INDEX = 425
const COLOR = '#047857' // emerald-700

// Como en el más cercano (7.3): se encuadra después de un posible cambio de zona
// y con margen extra para que el círculo no quede pegado al borde.
const ESPERA_MS = 250
const MARGEN_PX = 40
const ZOOM_MAXIMO = 18

interface CapaRadioProps {
  desde: Posicion
  radio: number
}

export default function CapaRadio({ desde, radio }: CapaRadioProps) {
  const map = useMap()
  const centro = latLng(desde.lat, desde.lon)
  // toBounds recibe el lado del cuadrado en metros: el que contiene al círculo.
  const limites = centro.toBounds(2 * radio)
  const norte = latLng(limites.getNorth(), desde.lon)

  useEffect(() => {
    const temporizador = window.setTimeout(() => {
      const reducirMovimiento = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      map.fitBounds(latLng(desde.lat, desde.lon).toBounds(2 * radio), {
        ...opcionesDeEncuadre(map, MARGEN_PX),
        maxZoom: ZOOM_MAXIMO,
        animate: !reducirMovimiento,
      })
    }, ESPERA_MS)
    return () => window.clearTimeout(temporizador)
  }, [map, desde.lat, desde.lon, radio])

  return (
    <Pane name="radio" style={{ zIndex: Z_INDEX }}>
      <Circle
        center={centro}
        radius={radio}
        interactive={false}
        pathOptions={{ color: COLOR, weight: 2, dashArray: '8 6', fillColor: COLOR, fillOpacity: 0.07 }}
      />
      {/* Punto invisible en el borde norte: solo sostiene la etiqueta permanente. */}
      <CircleMarker center={norte} radius={0} interactive={false} pathOptions={{ opacity: 0, fillOpacity: 0 }}>
        <Tooltip permanent direction="top" className="font-medium">
          Radio de {radio} m
        </Tooltip>
      </CircleMarker>
    </Pane>
  )
}
