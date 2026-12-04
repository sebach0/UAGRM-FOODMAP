import { useEffect, useState } from 'react'
import { conParametros, mensajeDeError, obtenerJson } from '../../lib/api'
import type { Superficies } from '../map/layers/tipos'
import type { ZonaCodigo } from '../map/mapConfig'

// Tabla de superficies (tarea 7.5, ADR-62).
//
// - /api/analisis/superficies/: por zona, el área del predio y la suma de las
//   superficies de sus establecimientos (ST_Area sobre ST_Transform a EPSG:32720
//   y SUM en PostGIS). El frontend no mide nada: solo divide para el porcentaje.
// - /api/superficies/?zona=: el área de cada establecimiento de una zona, para el
//   detalle que se despliega al tocar la fila.
//
// No dependen de la ubicación y no cambian durante la visita, así que cada
// respuesta se pide una vez y se guarda aquí (fuera de React): la pestaña Análisis
// se desmonta al cambiar de pestaña y no vuelve a pedirla. Los errores no se
// guardan: al volver a la pestaña se reintenta.

export interface SuperficiesZona {
  zona: ZonaCodigo
  nombre: string
  area_predio_m2: number
  establecimientos: number
  con_superficie: number
  superficie_establecimientos_m2: number
}

export type EstadoConsulta<T> = { estado: 'cargando' } | { estado: 'lista'; datos: T } | { estado: 'error'; mensaje: string }

const respuestas = new Map<string, unknown>()

// GET de `ruta` (null: no pedir nada), con la respuesta guardada para la sesión.
function useConsulta<T>(ruta: string | null): EstadoConsulta<T> | null {
  // Solo el resultado de la última ruta pedida; el estado se deduce al renderizar.
  const [guardado, setGuardado] = useState<{ ruta: string; estado: EstadoConsulta<T> } | null>(null)

  useEffect(() => {
    if (!ruta || respuestas.has(ruta)) return
    const controller = new AbortController()
    obtenerJson<T>(ruta, controller.signal)
      .then((datos) => {
        respuestas.set(ruta, datos)
        setGuardado({ ruta, estado: { estado: 'lista', datos } })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setGuardado({ ruta, estado: { estado: 'error', mensaje: mensajeDeError(err) } })
      })
    return () => controller.abort()
  }, [ruta])

  if (!ruta) return null
  if (respuestas.has(ruta)) return { estado: 'lista', datos: respuestas.get(ruta) as T }
  return guardado?.ruta === ruta ? guardado.estado : { estado: 'cargando' }
}

export function useSuperficiesPorZona(): EstadoConsulta<SuperficiesZona[]> {
  return useConsulta<SuperficiesZona[]>('/analisis/superficies/') ?? { estado: 'cargando' }
}

// Superficies de los establecimientos de una zona (null: ninguna desplegada).
export function useSuperficiesDeZona(zona: ZonaCodigo | null): EstadoConsulta<Superficies> | null {
  return useConsulta<Superficies>(zona ? conParametros('/superficies/', { zona }) : null)
}
