import { useState } from 'react'
import { distancia } from '../../lib/formato'
import type { CategoriaBuscada } from '../analisis/useMasCercano'
import type { Radio } from '../analisis/useRadio'
import { CategoryMarker } from '../map/CategoryIcon'
import { estiloDeCategoria } from '../map/symbology'
import { BOTON, BOTON_SECUNDARIO } from './analisisComun'
import { Herramienta, NotaSinUbicacion, SelectorCategoria } from './Herramienta'

// Herramienta "Búsqueda por radio" (tarea 7.4, ADR-61). PostGIS devuelve los
// establecimientos a menos de N metros (ST_DWithin en EPSG:32720) ordenados por
// distancia; el mapa dibuja el círculo. Se busca al tocar el botón, no mientras
// se arrastra el deslizador: así no sale una petición por cada paso.

const RADIO_MINIMO = 50
const RADIO_MAXIMO = 1000 // el mismo límite que valida la API (RADIO_MAXIMO_M)
const PASO = 50

interface RadioHerramientaProps {
  radio: Radio
  hayUbicacion: boolean
  aproximada: boolean
  // Códigos con marcador en el mapa (lista de Explorar), o null mientras carga:
  // los que no están ahí los ocultan los filtros de Explorar.
  visiblesEnMapa: ReadonlySet<string> | null
  onElegir: (codigo: string) => void
}

export default function RadioHerramienta({ radio: { radio: r, buscar, quitar }, hayUbicacion, aproximada, visiblesEnMapa, onElegir }: RadioHerramientaProps) {
  const [metros, setMetros] = useState(300)
  const [categoria, setCategoria] = useState<CategoriaBuscada>('todas')

  const ocultos =
    r.estado === 'lista' && visiblesEnMapa
      ? r.establecimientos.filter((f) => !visiblesEnMapa.has(f.properties.codigo)).length
      : 0
  const filtroTexto = r.estado === 'lista' && r.categoria !== 'todas' ? ` · ${estiloDeCategoria(r.categoria).nombre}` : ''

  return (
    <Herramienta titulo="Búsqueda por radio" tarea="7.4">
      <label htmlFor="radio" className="flex justify-between text-sm text-stone-600">
        Radio de búsqueda{' '}
        <output htmlFor="radio" className="font-medium text-stone-900 tabular-nums">
          {metros} m
        </output>
      </label>
      <input
        id="radio"
        type="range"
        min={RADIO_MINIMO}
        max={RADIO_MAXIMO}
        step={PASO}
        value={metros}
        onChange={(ev) => setMetros(Number(ev.target.value))}
        className="w-full accent-emerald-700 tactil:min-h-11"
      />
      <SelectorCategoria id="categoria-radio" valor={categoria} onCambio={setCategoria} />
      <button
        type="button"
        onClick={() => buscar(metros, categoria)}
        disabled={!hayUbicacion || r.estado === 'buscando'}
        className={BOTON}
      >
        {r.estado === 'buscando' ? 'Buscando…' : 'Buscar dentro del radio'}
      </button>
      {!hayUbicacion && <NotaSinUbicacion />}

      <div role="status" className="space-y-2">
        {r.estado === 'lista' && (
          <>
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-medium text-stone-900">
                {r.establecimientos.length === 0
                  ? `Ningún establecimiento a menos de ${r.radio} m${filtroTexto}.`
                  : `${r.establecimientos.length} ${r.establecimientos.length === 1 ? 'resultado' : 'resultados'} a menos de ${r.radio} m${filtroTexto}`}
              </p>
              <button type="button" onClick={quitar} className={BOTON_SECUNDARIO}>
                Quitar
              </button>
            </div>
            {aproximada && (
              <p className="text-xs text-amber-900">Con la precisión baja de tu ubicación, el radio es aproximado.</p>
            )}
            {ocultos > 0 && (
              <p className="text-xs text-stone-600">
                {ocultos === 1 ? '1 está oculto' : `${ocultos} están ocultos`} en el mapa por los filtros de Explorar.
              </p>
            )}
            {r.establecimientos.length > 0 && (
              // Al tocar una fila se abre su ficha (como en la lista de Explorar).
              <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200">
                {r.establecimientos.map(({ properties: e }) => (
                  <li key={e.codigo}>
                    <button
                      type="button"
                      onClick={() => onElegir(e.codigo)}
                      className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-stone-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-700"
                    >
                      <CategoryMarker codigo={e.categoria} size="sm" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm text-stone-900">
                          {e.nombre ?? <em className="text-stone-500">Sin nombre visible</em>}
                        </span>
                        <span className="block truncate text-xs text-stone-500">
                          {estiloDeCategoria(e.categoria).nombre} · {e.codigo}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-stone-600 tabular-nums">{distancia(e.distancia_m, aproximada)}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
        {r.estado === 'error' && <p className="text-sm text-red-800">No se pudo buscar: {r.mensaje}.</p>}
      </div>
    </Herramienta>
  )
}
