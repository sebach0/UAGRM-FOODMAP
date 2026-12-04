import type { Feature, Point } from 'geojson'
import { useEffect, useState } from 'react'
import { mensajeDeError, obtenerJson } from '../../lib/api'
import type { EstablecimientoProps } from '../map/layers/tipos'

// Ficha de un establecimiento: GET /api/establecimientos/{codigo}/ (tarea 6.3).
// La lista del mapa es liviana; horarios, precios y fotos solo vienen aquí.
// Solo se declaran los atributos que usa la interfaz (tareas 6.3 y 6.7). Un
// dato desconocido llega como texto vacío o null (ADR-42).

export interface Horario {
  dia: number // 1 = lunes … 7 = domingo
  dia_nombre: string
  hora_apertura: string // "HH:MM"
  hora_cierre: string
}

export interface Precio {
  producto: string
  precio_bs: number
  fecha_consulta: string // AAAA-MM-DD
}

export interface Fotografia {
  url: string
  tipo: 'fachada' | 'interior' | 'otro'
  descripcion: string
  fecha: string
}

export interface FichaProps extends EstablecimientoProps {
  categoria_nombre: string
  zona_nombre: string
  referencia_ubicacion: string
  superficie_m2: number | null
  superficie_criterio: string
  superficie_confianza: 'alta' | 'media' | 'baja' | ''
  tipo_oferta: string // valores separados por ";" (p. ej. "desayuno;almuerzo")
  cobertura: 'techado' | 'parcialmente techado' | 'abierto' | ''
  capacidad_personas: number | null
  atiende_vacaciones: boolean | null
  fecha_levantamiento: string // AAAA-MM-DD
  observaciones: string
  estado_validacion: 'pendiente' | 'validado' | 'con_dudas'
  horarios: Horario[]
  precios: Precio[]
  fotografias: Fotografia[]
}

export type Ficha = Feature<Point, FichaProps>

export type EstadoFicha =
  | { estado: 'vacia' }
  | { estado: 'cargando' }
  | { estado: 'lista'; ficha: Ficha }
  | { estado: 'error'; mensaje: string }

type Resultado = { estado: 'lista'; ficha: Ficha } | { estado: 'error'; mensaje: string }

// Pide la ficha cada vez que cambia el código. Si se elige otro establecimiento
// antes de que llegue la respuesta, la petición anterior se cancela: nunca se
// muestra la ficha de un local con el nombre de otro.
// "vacia" y "cargando" se deducen al renderizar (no hay setState síncrono en el
// efecto): mientras el resultado guardado sea de otro código, se está cargando.
export function useFicha(codigo: string | null): EstadoFicha {
  const [resultado, setResultado] = useState<{ codigo: string; resultado: Resultado } | null>(null)

  useEffect(() => {
    if (!codigo) return
    const controller = new AbortController()
    obtenerJson<Ficha>(`/establecimientos/${encodeURIComponent(codigo)}/`, controller.signal)
      .then((ficha) => setResultado({ codigo, resultado: { estado: 'lista', ficha } }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setResultado({ codigo, resultado: { estado: 'error', mensaje: mensajeDeError(err) } })
      })
    return () => controller.abort()
  }, [codigo])

  if (!codigo) return { estado: 'vacia' }
  if (resultado?.codigo !== codigo) return { estado: 'cargando' }
  return resultado.resultado
}
