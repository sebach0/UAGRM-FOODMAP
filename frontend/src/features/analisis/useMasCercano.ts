import type { Feature, Point } from 'geojson'
import { useCallback, useRef, useState } from 'react'
import { conParametros, ErrorApi, mensajeDeError, obtenerJson } from '../../lib/api'
import type { EstablecimientoProps } from '../map/layers/tipos'
import type { CategoriaCodigo } from '../map/symbology'
import type { Posicion } from '../ubicacion/useUbicacion'

// Establecimiento más cercano a la ubicación del usuario (tarea 7.3, ADR-60).
//
// Usa /api/analisis/mas-cercano/ (tarea 5.7): el más cercano caminando por los
// senderos (Dijkstra sobre la red, ADR-67), con distancia_red_m; si no se llega
// por la red, el más cercano en línea recta (ST_Distance en EPSG:32720) y
// distancia_red_m = null. Admite filtrar por categoría ("la cafetería más cercana").
// El camino hasta el resultado lo traza useRuta.
// Busca en las tres zonas, sin importar el selector del encabezado.

export type CategoriaBuscada = CategoriaCodigo | 'todas'

export type EstablecimientoCercano = Feature<
  Point,
  EstablecimientoProps & { distancia_m: number; distancia_red_m: number | null }
>

interface Resultado {
  categoria: CategoriaBuscada
  // Punto desde el que se buscó: origen de la línea en el mapa.
  desde: Posicion
  // Número de búsqueda: repetir la misma búsqueda vuelve a encuadrar el mapa.
  id: number
}

export type EstadoMasCercano =
  | { estado: 'inicial' }
  | { estado: 'buscando' }
  | (Resultado & { estado: 'encontrado'; establecimiento: EstablecimientoCercano })
  // 404 de la API: ningún establecimiento de esa categoría.
  | (Resultado & { estado: 'ninguno' })
  | { estado: 'error'; mensaje: string }

export interface MasCercano {
  masCercano: EstadoMasCercano
  buscar: (categoria: CategoriaBuscada) => void
}

// alEncontrar: elige el resultado (App), así queda resaltado en el mapa.
export function useMasCercano(posicion: Posicion | null, alEncontrar: (codigo: string) => void): MasCercano {
  // Se guarda con el número de la lectura de ubicación: con una lectura nueva el
  // resultado ya no corresponde y se deja de mostrar (se deduce al renderizar).
  const [guardado, setGuardado] = useState<{ n: number; estado: EstadoMasCercano } | null>(null)
  const peticion = useRef<AbortController | null>(null)
  const busquedas = useRef(0)

  const buscar = useCallback(
    (categoria: CategoriaBuscada) => {
      if (!posicion) return
      peticion.current?.abort() // una búsqueda nueva cancela la anterior
      const controller = new AbortController()
      peticion.current = controller
      const { n, lat, lon } = posicion
      busquedas.current += 1
      const id = busquedas.current
      setGuardado({ n, estado: { estado: 'buscando' } })
      const ruta = conParametros('/analisis/mas-cercano/', {
        lat: String(lat),
        lon: String(lon),
        categoria: categoria === 'todas' ? undefined : categoria,
      })
      obtenerJson<EstablecimientoCercano>(ruta, controller.signal)
        .then((establecimiento) => {
          setGuardado({ n, estado: { estado: 'encontrado', establecimiento, categoria, desde: posicion, id } })
          alEncontrar(establecimiento.properties.codigo)
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return
          const estado: EstadoMasCercano =
            err instanceof ErrorApi && err.estado === 404
              ? { estado: 'ninguno', categoria, desde: posicion, id }
              : { estado: 'error', mensaje: mensajeDeError(err) }
          setGuardado({ n, estado })
        })
    },
    [posicion, alEncontrar],
  )

  const vigente = guardado && posicion && guardado.n === posicion.n
  return { masCercano: vigente ? guardado.estado : { estado: 'inicial' }, buscar }
}
