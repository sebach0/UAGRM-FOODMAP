import type { Busqueda, Filtros } from '../busqueda/useBusqueda'
import { CategoryMarker } from '../map/CategoryIcon'
import { ZONAS } from '../map/mapConfig'
import { CATEGORIAS, type CategoriaCodigo, estiloDeCategoria } from '../map/symbology'

// Pestaña "Explorar" (diseño de la tarea 6.1): buscador, filtros por categoría
// y lista de resultados. Desde la tarea 6.6 buscan y filtran de verdad: la API
// responde con los establecimientos que cumplen el texto, las categorías y la
// zona del encabezado (useBusqueda), y el mapa muestra los mismos.

interface ExploreTabProps {
  busqueda: Busqueda
  filtros: Filtros
  onTexto: (texto: string) => void
  onAlternarCategoria: (codigo: CategoriaCodigo) => void
  onLimpiarFiltros: () => void
  onTodasLasZonas: () => void
  // El elegido (tarea 6.4) queda marcado en la lista, como en el mapa.
  elegido: string | null
  onSelect: (codigo: string) => void
}

const BOTON_SECUNDARIO =
  'rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50 tactil:min-h-11 focus-visible:outline-2 focus-visible:outline-emerald-700'

export default function ExploreTab({
  busqueda,
  filtros,
  onTexto,
  onAlternarCategoria,
  onLimpiarFiltros,
  onTodasLasZonas,
  elegido,
  onSelect,
}: ExploreTabProps) {
  const { resultados, buscando, sinCategorias, relevadosEnZona } = busqueda
  const { zona, texto, categorias } = filtros
  const filtrosDelPanel = texto.trim() !== '' || categorias.size < CATEGORIAS.length
  const cantidad = resultados.estado === 'lista' ? resultados.datos.features.length : null
  // Zona sin locales relevados (hoy, el Campo): el vacío no se debe a los
  // filtros, y limpiarlos no ayudaría.
  const zonaVacia = relevadosEnZona === 0

  // Texto del contador; el lector de pantalla lo anuncia al cambiar (role="status").
  const contador = sinCategorias
    ? 'Activa al menos una categoría'
    : cantidad === null
      ? 'Resultados'
      : `${cantidad} ${cantidad === 1 ? 'resultado' : 'resultados'}${buscando ? ' · buscando…' : ''}`

  return (
    <div className="space-y-4">
      <div>
        <label htmlFor="buscar" className="sr-only">Buscar establecimiento por nombre o referencia</label>
        <input
          id="buscar"
          // En móvil la letra es de 16 px: con menos, Safari de iPhone amplía la
          // página al tocar el campo.
          type="search"
          value={texto}
          onChange={(ev) => onTexto(ev.target.value)}
          autoComplete="off"
          placeholder="Buscar por nombre o referencia…"
          className="w-full rounded-lg border border-stone-300 px-3 py-2 text-sm tactil:min-h-11 tactil:text-base placeholder:text-stone-500 focus:border-emerald-700 focus:outline-2 focus:outline-emerald-700/30"
        />
        <p className="mt-1 text-xs text-stone-500">No distingue tildes ni mayúsculas.</p>
      </div>

      <fieldset>
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-stone-500">Categorías</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORIAS.map((c) => {
            const activa = categorias.has(c.codigo)
            return (
              <button
                key={c.codigo}
                type="button"
                aria-pressed={activa}
                onClick={() => onAlternarCategoria(c.codigo)}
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
          <span role="status">{contador}</span>
        </h2>
        {resultados.estado === 'cargando' && !sinCategorias && (
          <p className="text-sm text-stone-500">Cargando establecimientos…</p>
        )}
        {resultados.estado === 'error' && (
          <p role="alert" className="text-sm text-red-800">
            No se pudieron cargar los establecimientos: {resultados.mensaje}.
          </p>
        )}
        {cantidad === 0 && (
          <div className="space-y-3 rounded-lg border border-dashed border-stone-300 p-4 text-sm text-stone-600">
            <p>
              {zonaVacia
                ? `No hay establecimientos relevados en ${ZONAS.find((z) => z.codigo === zona)?.nombre ?? 'esta zona'}.`
                : sinCategorias
                  ? 'Todas las categorías están desactivadas.'
                  : 'Ningún establecimiento coincide con la búsqueda y los filtros.'}
            </p>
            <div className="flex flex-wrap gap-2">
              {filtrosDelPanel && !zonaVacia && (
                <button type="button" onClick={onLimpiarFiltros} className={BOTON_SECUNDARIO}>
                  Limpiar filtros
                </button>
              )}
              {zona !== 'TODAS' && (
                <button type="button" onClick={onTodasLasZonas} className={BOTON_SECUNDARIO}>
                  Buscar en todas las zonas
                </button>
              )}
            </div>
          </div>
        )}
        {resultados.estado === 'lista' && cantidad !== 0 && (
          // Atenuada mientras llega la respuesta de un cambio de filtros.
          <ul
            aria-busy={buscando}
            className={`divide-y divide-stone-200 rounded-lg border border-stone-200 transition-opacity ${buscando ? 'opacity-60' : ''}`}
          >
            {resultados.datos.features.map(({ properties: e }) => (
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
