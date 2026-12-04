import { useEffect, useState } from 'react'
import { conParametros, mensajeDeError, obtenerJson } from '../../lib/api'
import type { Establecimientos } from '../map/layers/tipos'
import { PRECISION_BAJA_M, type Posicion } from './useUbicacion'

// Distancia de cada establecimiento a la ubicación del usuario (tarea 7.2, ADR-59).
//
// La calcula PostGIS en EPSG:32720 (UTM 20S, metros) en /api/analisis/cercanos/
// (tarea 5.7): ST_Distance entre los puntos transformados, en línea recta. No se
// calcula en JavaScript: la medida es la del SIG, la misma que usan el más
// cercano (7.3) y el radio (7.4).
//
// Una sola petición por lectura de ubicación, sin filtros: la lista y la ficha
// leen de la misma tabla, escribir en el buscador no recalcula nada y la ficha
// tiene su distancia aunque el elegido quede fuera de los filtros. Con 13
// establecimientos la respuesta pesa ~3 KB.

export type EstadoDistancias =
  | { estado: 'sin_ubicacion' }
  | { estado: 'calculando' }
  // aproximadas: la ubicación tiene precisión baja (> 100 m).
  | { estado: 'lista'; porCodigo: ReadonlyMap<string, number>; aproximadas: boolean }
  | { estado: 'error'; mensaje: string }

type Resultado = Extract<EstadoDistancias, { estado: 'lista' | 'error' }>

interface PropsConDistancia {
  codigo: string
  distancia_m: number
}

export function useDistancias(posicion: Posicion | null): EstadoDistancias {
  // Resultado guardado junto con el número de la lectura que lo pidió.
  const [guardado, setGuardado] = useState<{ n: number; resultado: Resultado } | null>(null)
  const n = posicion?.n ?? 0
  const lat = posicion?.lat
  const lon = posicion?.lon
  const aproximadas = (posicion?.precision ?? 0) > PRECISION_BAJA_M

  useEffect(() => {
    if (!n || lat === undefined || lon === undefined) return
    // Una lectura nueva antes de la respuesta cancela la petición anterior.
    const controller = new AbortController()
    const ruta = conParametros('/analisis/cercanos/', { lat: String(lat), lon: String(lon) })
    obtenerJson<Establecimientos>(ruta, controller.signal)
      .then((datos) => {
        const porCodigo = new Map<string, number>()
        for (const { properties } of datos.features) {
          const p = properties as unknown as PropsConDistancia
          porCodigo.set(p.codigo, p.distancia_m)
        }
        setGuardado({ n, resultado: { estado: 'lista', porCodigo, aproximadas } })
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setGuardado({ n, resultado: { estado: 'error', mensaje: mensajeDeError(err) } })
      })
    return () => controller.abort()
    // lat, lon y la precisión solo cambian con una lectura nueva (n): mientras se
    // actualiza la ubicación se conserva la anterior y no se vuelve a pedir.
  }, [n, lat, lon, aproximadas])

  // "sin_ubicacion" y "calculando" se deducen al renderizar (sin setState
  // síncrono en el efecto), como en useFicha.
  if (!n) return { estado: 'sin_ubicacion' }
  if (guardado?.n !== n) return { estado: 'calculando' }
  return guardado.resultado
}
