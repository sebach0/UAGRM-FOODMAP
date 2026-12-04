import type { ReactNode } from 'react'
import type { CategoriaBuscada } from '../analisis/useMasCercano'
import { CATEGORIAS } from '../map/symbology'

// Piezas comunes de las herramientas de Análisis (tareas 7.3 y 7.4).

export function Herramienta({ titulo, tarea, children }: { titulo: string; tarea: string; children: ReactNode }) {
  return (
    <section className="space-y-2 rounded-lg border border-stone-200 p-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-stone-900">{titulo}</h3>
        <span className="text-xs text-stone-500">tarea {tarea}</span>
      </div>
      {children}
    </section>
  )
}

// Selector "Cualquier categoría" o una de las cuatro. `id` distinto por herramienta.
export function SelectorCategoria({
  id,
  valor,
  onCambio,
}: {
  id: string
  valor: CategoriaBuscada
  onCambio: (categoria: CategoriaBuscada) => void
}) {
  return (
    <>
      <label htmlFor={id} className="block text-sm text-stone-600">
        Categoría
      </label>
      <select
        id={id}
        value={valor}
        onChange={(ev) => onCambio(ev.target.value as CategoriaBuscada)}
        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 tactil:min-h-11 tactil:text-base focus:border-emerald-700 focus:outline-2 focus:outline-emerald-700/30"
      >
        <option value="todas">Cualquier categoría</option>
        {CATEGORIAS.map((c) => (
          <option key={c.codigo} value={c.codigo}>
            {c.nombre}
          </option>
        ))}
      </select>
    </>
  )
}

export function NotaSinUbicacion() {
  return <p className="text-xs text-stone-500">Activa tu ubicación arriba para usar esta herramienta.</p>
}
