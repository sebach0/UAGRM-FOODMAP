import { useEffect, useState } from 'react'
import { conParametros, mensajeDeError, obtenerJson } from '../../lib/api'
import type { Establecimientos } from '../map/layers/tipos'
import type { EstadoCapa } from '../map/layers/useGeoJson'
import { CAPAS_URL, type ZonaSeleccion } from '../map/mapConfig'
import { CATEGORIAS, type CategoriaCodigo } from '../map/symbology'

// Búsqueda y filtros de establecimientos (tarea 6.6, ADR-56). Filtra en el
// servidor con los parámetros de la API (tarea 5.6):
//   ?zona=MOD  ?categoria=cafeteria,comedor  ?q=texto (nombre o referencia,
//   sin distinguir tildes ni mayúsculas: extensión unaccent de PostgreSQL)
// Los filtros distintos se combinan con Y; las categorías entre sí, con O.

export interface Filtros {
  zona: ZonaSeleccion
  texto: string
  categorias: ReadonlySet<CategoriaCodigo>
}

export interface Busqueda {
  // Resultados para la lista y los marcadores del mapa.
  resultados: EstadoCapa<Establecimientos>
  // true mientras llega la respuesta de un cambio de filtros: se siguen
  // mostrando los resultados anteriores para que la lista no parpadee.
  buscando: boolean
  // Todas las categorías desactivadas: no se pide nada y no hay resultados.
  sinCategorias: boolean
  // Locales relevados en la zona elegida, sin otros filtros (null si aún no se
  // sabe). Con 0, el vacío se debe a la zona y no a la búsqueda.
  relevadosEnZona: number | null
}

// Se espera esta pausa en la escritura antes de pedir: "comedor" hace una
// petición y no siete. Los botones y el selector de zona no esperan.
const PAUSA_ESCRITURA_MS = 300

const VACIA: Establecimientos = { type: 'FeatureCollection', features: [] }

function rutaDeBusqueda({ zona, texto, categorias }: Filtros): string {
  const todas = categorias.size === CATEGORIAS.length
  return conParametros(CAPAS_URL.establecimientos, {
    zona: zona === 'TODAS' ? undefined : zona,
    // Con todas las categorías activas no se envía el parámetro.
    categoria: todas ? undefined : [...categorias].sort().join(','),
    q: texto.trim() || undefined,
  })
}

type Resultado = { ruta: string; capa: EstadoCapa<Establecimientos> }

// `todos`: la lista completa, que App ya pidió; sin filtros se reutiliza en vez
// de repetir la misma petición.
export function useBusqueda(filtros: Filtros, todos: EstadoCapa<Establecimientos>): Busqueda {
  const { zona, texto, categorias } = filtros

  // Texto tras la pausa de escritura. Se actualiza dentro del temporizador (no
  // de forma síncrona en el efecto).
  const [textoEstable, setTextoEstable] = useState(texto)
  useEffect(() => {
    const temporizador = window.setTimeout(() => setTextoEstable(texto), PAUSA_ESCRITURA_MS)
    return () => window.clearTimeout(temporizador)
  }, [texto])

  const sinCategorias = categorias.size === 0
  const ruta = rutaDeBusqueda({ zona, texto: textoEstable, categorias })
  const sinParametros = ruta === CAPAS_URL.establecimientos

  // Último resultado recibido y la ruta a la que corresponde.
  const [ultimo, setUltimo] = useState<Resultado | null>(null)
  useEffect(() => {
    if (sinCategorias || sinParametros) return
    // Si cambian los filtros antes de la respuesta, la petición se cancela.
    const controller = new AbortController()
    obtenerJson<Establecimientos>(ruta, controller.signal)
      .then((datos) => setUltimo({ ruta, capa: { estado: 'lista', datos } }))
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        setUltimo({ ruta, capa: { estado: 'error', mensaje: mensajeDeError(err) } })
      })
    return () => controller.abort()
  }, [ruta, sinCategorias, sinParametros])

  const relevadosEnZona =
    todos.estado === 'lista'
      ? todos.datos.features.filter((f) => zona === 'TODAS' || f.properties.zona === zona).length
      : null
  if (sinCategorias) {
    return { resultados: { estado: 'lista', datos: VACIA }, buscando: false, sinCategorias, relevadosEnZona }
  }
  if (sinParametros) return { resultados: todos, buscando: texto !== textoEstable, sinCategorias, relevadosEnZona }
  // Respuesta de la ruta actual, o la anterior mientras llega la nueva.
  const buscando = ultimo?.ruta !== ruta || texto !== textoEstable
  const resultados = ultimo?.capa ?? { estado: 'cargando' }
  return { resultados, buscando, sinCategorias, relevadosEnZona }
}
