import type { Feature, LineString } from 'geojson'
import { useCallback, useRef, useState } from 'react'
import { conParametros, mensajeDeError, obtenerJson } from '../../lib/api'
import type { Posicion } from '../ubicacion/useUbicacion'

// Camino desde la ubicación del usuario hasta un establecimiento (ADR-67).
//
// Usa /api/analisis/ruta/: el backend arma la red de senderos con PostGIS (cortada
// en sus cruces, en metros UTM 20S) y busca el camino más corto con Dijkstra. Lo
// piden el "más cercano" (7.3) y el botón "Cómo llegar" de la ficha.

export interface RutaProps {
  codigo: string
  destino: [number, number] // entrada del local, [lon, lat]
  // red: por los senderos; directo: junto al local; linea_recta: sin camino por la red.
  tipo: 'red' | 'directo' | 'linea_recta'
  motivo: 'lejos_de_la_red' | 'destino_lejos_de_la_red' | 'sin_camino' | null
  longitud_m: number
  distancia_recta_m: number
}

export type RutaFeature = Feature<LineString, RutaProps>

export type EstadoRuta =
  | { estado: 'inicial' }
  | { estado: 'buscando'; codigo: string }
  // id: cada pedido vuelve a encuadrar el mapa, aunque sea el mismo local.
  | { estado: 'lista'; codigo: string; ruta: RutaFeature; desde: Posicion; id: number }
  | { estado: 'error'; codigo: string; mensaje: string }

export interface Ruta {
  ruta: EstadoRuta
  trazar: (codigo: string) => void
}

export function useRuta(posicion: Posicion | null): Ruta {
  // Como el más cercano: con una lectura nueva de la ubicación el camino ya no
  // corresponde y se deja de mostrar (se deduce al renderizar).
  const [guardado, setGuardado] = useState<{ n: number; estado: EstadoRuta } | null>(null)
  const peticion = useRef<AbortController | null>(null)
  const pedidos = useRef(0)

  const trazar = useCallback(
    (codigo: string) => {
      if (!posicion) return
      peticion.current?.abort() // un pedido nuevo cancela el anterior
      const controller = new AbortController()
      peticion.current = controller
      const { n, lat, lon } = posicion
      pedidos.current += 1
      const id = pedidos.current
      setGuardado({ n, estado: { estado: 'buscando', codigo } })
      obtenerJson<RutaFeature>(conParametros('/analisis/ruta/', { lat: String(lat), lon: String(lon), codigo }), controller.signal)
        .then((ruta) => setGuardado({ n, estado: { estado: 'lista', codigo, ruta, desde: posicion, id } }))
        .catch((err: unknown) => {
          if (controller.signal.aborted) return
          setGuardado({ n, estado: { estado: 'error', codigo, mensaje: mensajeDeError(err) } })
        })
    },
    [posicion],
  )

  const vigente = guardado && posicion && guardado.n === posicion.n
  return { ruta: vigente ? guardado.estado : { estado: 'inicial' }, trazar }
}

// Texto de la medida, el mismo en el mapa, el más cercano y la ficha.
export function textoRuta(p: RutaProps): { medida: number; detalle: string } {
  if (p.tipo === 'red') return { medida: p.longitud_m, detalle: 'caminando por los senderos' }
  if (p.tipo === 'directo') return { medida: p.longitud_m, detalle: 'en línea recta (estás junto al local)' }
  return { medida: p.distancia_recta_m, detalle: 'en línea recta (sin camino por los senderos)' }
}
