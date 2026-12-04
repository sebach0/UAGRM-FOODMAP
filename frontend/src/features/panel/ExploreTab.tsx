import { useState } from 'react'
import { CategoryMarker } from '../map/CategoryIcon'
import { CATEGORIAS, type CategoriaCodigo, estiloDeCategoria } from '../map/symbology'
import { ZONAS } from '../map/mapConfig'
import type { Establecimientos } from '../map/layers/tipos'
import type { EstadoCapa } from '../map/layers/useGeoJson'

// Pestaña "Explorar" (diseño de la tarea 6.1): buscador, filtros por categoría
// y lista de resultados. Desde la tarea 6.3 la lista son los establecimientos de
// la API (los mismos que dibuja el mapa, cargados una vez en App). Buscar y
// filtrar se implementan en la tarea 6.6: hasta entonces los botones cambian de
// aspecto pero la lista no se filtra.

interface ExploreTabProps {
  establecimientos: EstadoCapa<Establecimientos>
  // El elegido (tarea 6.4) queda marcado en la lista, como en el mapa.
  elegido: string | null
  onSelect: (codigo: string) => void
}

export default function ExploreTab({ establecimientos, elegido, onSelect }: ExploreTabProps) {
  const [activas, setActivas] = useState<Set<CategoriaCodigo>>(() => new Set(CATEGORIAS.map((c) => c.codigo)))

  const alternar = (codigo: CategoriaCodigo) =>
    setActivas((prev) => {
      const next = new Set(prev)
      if (next.has(codigo)) next.delete(codigo)
      else next.add(codigo)
      return next
    })

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="buscar" className="sr-only">Buscar establecimiento</label>
        <input
          id="buscar"
          // En móvil la letra es de 16 px: con menos, Safari de iPhone amplía la
          // página al tocar el campo.
          type="search"
          placeholder="Buscar por nombre o referencia…"
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm tactil:min-h-11 tactil:text-base placeholder:text-stone-500 focus:border-emerald-700 focus:outline-2 focus:outline-emerald-700/30"
        />
      </div>

      <fieldset>
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Categorías</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIAS.map((c) => {
            const activa = activas.has(c.codigo)
            return (
              <button
                key={c.codigo}
                type="button"
                aria-pressed={activa}
                onClick={() => alternar(c.codigo)}
                className={`flex items-center gap-1.5 rounded-full border py-1 pr-3 pl-1 text-sm transition tactil:min-h-11 ${
                  activa ? 'border-stone-300 bg-white text-stone-900' : 'border-dashed border-stone-300 bg-stone-100 text-stone-500 opacity-70'
                }`}
              >
                <CategoryMarker codigo={c.codigo} size="sm" />
                {c.nombre.split(' ')[0]}
              </button>
            )
          })}
        </div>
      </fieldset>

      <section aria-labelledby="resultados-titulo">
        <h2 id="resultados-titulo" className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">
          {establecimientos.estado === 'lista' ? `${establecimientos.datos.features.length} resultados` : 'Resultados'}
        </h2>
        {establecimientos.estado === 'cargando' && (
          <p role="status" className="text-sm text-stone-500">Cargando establecimientos…</p>
        )}
        {establecimientos.estado === 'error' && (
          <p role="alert" className="text-sm text-red-800">
            No se pudieron cargar los establecimientos: {establecimientos.mensaje}.
          </p>
        )}
        {establecimientos.estado === 'lista' && (
          <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200">
            {establecimientos.datos.features.map(({ properties: e }) => (
              <li key={e.codigo}>
                <button
                  type="button"
                  onClick={() => onSelect(e.codigo)}
                  aria-current={e.codigo === elegido ? 'true' : undefined}
                  className={`flex w-full items-center gap-3 border-l-4 px-3 py-2.5 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-700 ${
                    e.codigo === elegido ? 'border-emerald-800 bg-emerald-50' : 'border-transparent hover:bg-stone-50'
                  }`}
                >
                  <CategoryMarker codigo={e.categoria} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-stone-900">
                      {e.nombre ?? <em className="font-normal text-stone-500">Sin nombre visible</em>}
                    </span>
                    <span className="block truncate text-xs text-stone-500">
                      {estiloDeCategoria(e.categoria).nombre} · {ZONAS.find((z) => z.codigo === e.zona)?.nombreCorto}
                    </span>
                  </span>
                  <span className="text-xs text-stone-500" title="Distancia desde tu ubicación (tarea 7.2)">— m</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
