import type { CategoriaBuscada } from '../analisis/useMasCercano'

// Lo que comparten las herramientas de la pestaña Análisis (tareas 7.3 y 7.4).
// Va en un archivo aparte de los componentes (regla only-export-components).

export const BOTON =
  'w-full rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600'

export const BOTON_SECUNDARIO =
  'shrink-0 rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50 tactil:min-h-11 focus-visible:outline-2 focus-visible:outline-emerald-700'

// Para "No hay … relevados" cuando la categoría no tiene ningún local (hoy, los kioscos).
export const PLURALES: Record<CategoriaBuscada, string> = {
  todas: 'establecimientos',
  comedor: 'comedores universitarios',
  cafeteria: 'cafeterías',
  restaurante: 'restaurantes o pensiones',
  kiosco: 'kioscos o snacks',
}
