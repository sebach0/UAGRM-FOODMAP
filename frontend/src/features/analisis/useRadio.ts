import type { FeatureCollection, Point } from 'geojson'
import { useCallback, useRef, useState } from 'react'
import { conParametros, mensajeDeError, obtenerJson } from '../../lib/api'
import type { EstablecimientoProps } from '../map/layers/tipos'
import type { Posicion } from '../ubicacion/useUbicacion'
import type { CategoriaBuscada, EstablecimientoCercano } from './useMasCercano'

// Búsqueda por radio (tarea 7.4, ADR-61): establecimientos a menos de N metros
// de la ubicación del usuario.
//
// Usa /api/analisis/cercanos/?radio= (tarea 5.7): PostGIS filtra con ST_DWithin
// en EPSG:32720, que aprovecha el índice GiST funcional (ADR-52), y ordena por
// distancia. No se filtra la tabla de la 7.2 en el navegador: esta consulta es la
// operación espacial que la 7.4 demuestra. Radio de 1 a 1000 m (lo valida la API).

export interface ResultadoRadio {
  radio: number
  categoria: CategoriaBuscada
  // Centro del círculo: la ubicación con la que se buscó.
  desde: Posicion
  // Número de búsqueda: cada una vuelve a encuadrar el círculo.
  id: number
  establecimientos: EstablecimientoCercano[]
}

export type EstadoRadio =
  | { estado: 'inicial' }
  | { estado: 'buscando' }
  | (ResultadoRadio & { estado: 'lista' })
  | { estado: 'error'; mensaje: string }

export interface Radio {
  radio: EstadoRadio
  buscar: (radio: number, categoria: CategoriaBuscada) => void
  quitar: () => void
}

type Respuesta = FeatureCollection<Point, EstablecimientoProps & { distancia_m: number }>

// alEncontrar: recibe los resultados (App cambia el selector de zona si hace falta).
export function useRadio(posicion: Posicion | null, alEncontrar: (establecimientos: EstablecimientoCercano[]) => void): Radio {
  // Se guarda con el número de la lectura de ubicación: una lectura nueva deja el
  // resultado sin efecto (se deduce al renderizar, como en useMasCercano).
  const [guardado, setGuardado] = useState<{ n: number; estado: EstadoRadio } | null>(null)
  const peticion = useRef<AbortController | null>(null)
  const busquedas = useRef(0)

  const buscar = useCallback(
    (radio: number, categoria: CategoriaBuscada) => {
      if (!posicion) return
      peticion.current?.abort() // una búsqueda nueva cancela la anterior
      const controller = new AbortController()
      peticion.current = controller
      const { n, lat, lon } = posicion
      busquedas.current += 1
      const id = busquedas.current
      setGuardado({ n, estado: { estado: 'buscando' } })
      const ruta = conParametros('/analisis/cercanos/', {
        lat: String(lat),
        lon: String(lon),
        radio: String(radio),
        categoria: categoria === 'todas' ? undefined : categoria,
      })
      obtenerJson<Respuesta>(ruta, controller.signal)
        .then((datos) => {
          const establecimientos = datos.features as EstablecimientoCercano[]
          setGuardado({ n, estado: { estado: 'lista', radio, categoria, desde: posicion, id, establecimientos } })
          alEncontrar(establecimientos)
        })
        .catch((err: unknown) => {
          if (controller.signal.aborted) return
          setGuardado({ n, estado: { estado: 'error', mensaje: mensajeDeError(err) } })
        })
    },
    [posicion, alEncontrar],
  )

  const quitar = useCallback(() => {
    peticion.current?.abort()
    setGuardado(null)
  }, [])

  const vigente = guardado && posicion && guardado.n === posicion.n
  return { radio: vigente ? guardado.estado : { estado: 'inicial' }, buscar, quitar }
}
