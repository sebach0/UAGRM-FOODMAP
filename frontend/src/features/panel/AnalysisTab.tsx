import { type ReactNode, useState } from 'react'
import { distancia, metros } from '../../lib/formato'
import type { CategoriaBuscada, MasCercano } from '../analisis/useMasCercano'
import { CategoryMarker } from '../map/CategoryIcon'
import { ZONAS } from '../map/mapConfig'
import { CATEGORIAS, estiloDeCategoria } from '../map/symbology'
import { type EstadoUbicacion, PRECISION_BAJA_M, type Ubicacion } from '../ubicacion/useUbicacion'

// Pestaña "Análisis" (diseño de la tarea 6.1). Cada herramienta se implementa
// en la fase 7; los cálculos los hace el backend en EPSG:32720 (tarea 5.7).
// Desde la 7.1 muestra el estado de la ubicación del usuario y permite
// activarla: las herramientas de distancia la necesitan.

function Herramienta({ titulo, tarea, children }: { titulo: string; tarea: string; children: ReactNode }) {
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

const BOTON =
  'w-full rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600'

const formatoHora = new Intl.DateTimeFormat('es-BO', { hour: '2-digit', minute: '2-digit' })

const TEXTO_BOTON: Record<EstadoUbicacion['estado'], string> = {
  inactiva: 'Activar mi ubicación',
  buscando: 'Buscando…',
  activa: 'Actualizar mi ubicación',
  error: 'Intentar de nuevo',
}

// Estado de la ubicación y botón para pedirla (tarea 7.1). El texto cambia con
// role="status", así el lector de pantalla anuncia el resultado.
function TuUbicacion({ ubicacion, ubicar }: Ubicacion) {
  const u = ubicacion
  return (
    <section aria-labelledby="ubicacion-titulo" className="space-y-2 rounded-lg border border-stone-200 p-3">
      <h3 id="ubicacion-titulo" className="text-sm font-semibold text-stone-900">
        Tu ubicación
      </h3>
      <div role="status" className="text-sm">
        {u.estado === 'inactiva' && (
          <p className="text-stone-600">
            Sin activar. El más cercano y la búsqueda por radio la necesitan; el navegador te pedirá permiso.
          </p>
        )}
        {u.estado === 'buscando' && <p className="text-stone-600">Buscando tu ubicación…</p>}
        {u.estado === 'activa' && (
          <>
            <p className="text-stone-800">
              <span className="font-medium text-emerald-800">Activa</span> · precisión ±
              {metros(Math.round(u.posicion.precision))} · {formatoHora.format(u.posicion.momento)}
            </p>
            {u.posicion.precision > PRECISION_BAJA_M && (
              <p className="mt-1 text-xs text-amber-900">
                Precisión baja: las distancias serán aproximadas. Con el GPS del celular, al aire libre, mejora.
              </p>
            )}
          </>
        )}
        {u.estado === 'error' && <p className="text-red-800">{u.mensaje}</p>}
      </div>
      <button type="button" onClick={ubicar} disabled={u.estado === 'buscando'} className={BOTON}>
        {TEXTO_BOTON[u.estado]}
      </button>
    </section>
  )
}

// Para "No hay … relevados" cuando la categoría no tiene ningún local (hoy, los kioscos).
const PLURALES: Record<CategoriaBuscada, string> = {
  todas: 'establecimientos',
  comedor: 'comedores universitarios',
  cafeteria: 'cafeterías',
  restaurante: 'restaurantes o pensiones',
  kiosco: 'kioscos o snacks',
}

// Herramienta "Establecimiento más cercano" (tarea 7.3). Busca en las tres zonas
// con PostGIS (/api/analisis/mas-cercano/); el resultado queda elegido y
// resaltado en el mapa con una línea desde tu ubicación.
function MasCercanoHerramienta({
  masCercano: { masCercano, buscar },
  hayUbicacion,
  aproximada,
  elegido,
  onVerFicha,
}: {
  masCercano: MasCercano
  hayUbicacion: boolean
  aproximada: boolean
  elegido: string | null
  onVerFicha: () => void
}) {
  const [categoria, setCategoria] = useState<CategoriaBuscada>('todas')
  const r = masCercano
  return (
    <Herramienta titulo="Establecimiento más cercano" tarea="7.3">
      <p className="text-sm text-stone-600">Encuentra el lugar de comida más cercano a ti y lo resalta en el mapa.</p>
      <label htmlFor="categoria-cercano" className="block text-sm text-stone-600">
        Categoría
      </label>
      <select
        id="categoria-cercano"
        value={categoria}
        onChange={(ev) => setCategoria(ev.target.value as CategoriaBuscada)}
        className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 tactil:min-h-11 tactil:text-base focus:border-emerald-700 focus:outline-2 focus:outline-emerald-700/30"
      >
        <option value="todas">Cualquier categoría</option>
        {CATEGORIAS.map((c) => (
          <option key={c.codigo} value={c.codigo}>
            {c.nombre}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={() => buscar(categoria)}
        disabled={!hayUbicacion || r.estado === 'buscando'}
        className={BOTON}
      >
        {r.estado === 'buscando' ? 'Buscando…' : 'Buscar el más cercano'}
      </button>
      {!hayUbicacion && <p className="text-xs text-stone-500">Activa tu ubicación arriba para usar esta herramienta.</p>}

      <div role="status">
        {r.estado === 'encontrado' && (
          <div
            className={`flex items-center gap-3 rounded-lg border p-2.5 ${
              r.establecimiento.properties.codigo === elegido ? 'border-emerald-700 bg-emerald-50' : 'border-stone-200'
            }`}
          >
            <CategoryMarker codigo={r.establecimiento.properties.categoria} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-stone-900">
                {r.establecimiento.properties.nombre ?? (
                  <em className="font-normal text-stone-500">Sin nombre visible</em>
                )}
              </p>
              <p className="truncate text-xs text-stone-600">
                {estiloDeCategoria(r.establecimiento.properties.categoria).nombre} ·{' '}
                {ZONAS.find((z) => z.codigo === r.establecimiento.properties.zona)?.nombreCorto}
              </p>
              <p className="text-xs text-stone-600">
                <span className="font-medium text-stone-900 tabular-nums">
                  {distancia(r.establecimiento.properties.distancia_m, aproximada)}
                </span>{' '}
                en línea recta
              </p>
            </div>
            <button
              type="button"
              onClick={onVerFicha}
              className="shrink-0 rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium text-stone-700 hover:bg-stone-50 tactil:min-h-11 focus-visible:outline-2 focus-visible:outline-emerald-700"
            >
              Ver ficha
            </button>
          </div>
        )}
        {r.estado === 'ninguno' && <p className="text-sm text-stone-600">No hay {PLURALES[r.categoria]} relevados.</p>}
        {r.estado === 'error' && <p className="text-sm text-red-800">No se pudo buscar: {r.mensaje}.</p>}
      </div>
    </Herramienta>
  )
}

interface AnalysisTabProps {
  ubicacion: Ubicacion
  masCercano: MasCercano
  // Elegido actual: la tarjeta del resultado se marca mientras siga elegido.
  elegido: string | null
  onVerFicha: () => void
}

export default function AnalysisTab({ ubicacion, masCercano, elegido, onVerFicha }: AnalysisTabProps) {
  const u = ubicacion.ubicacion
  const posicion = u.estado === 'activa' || u.estado === 'buscando' ? u.posicion : null
  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-600">
        Las herramientas que usan tu ubicación piden permiso antes de obtenerla. Las distancias y superficies se
        calculan en metros (UTM 20S, EPSG:32720).
      </p>

      <TuUbicacion {...ubicacion} />

      <MasCercanoHerramienta
        masCercano={masCercano}
        hayUbicacion={posicion !== null}
        aproximada={(posicion?.precision ?? 0) > PRECISION_BAJA_M}
        elegido={elegido}
        onVerFicha={onVerFicha}
      />

      <Herramienta titulo="Búsqueda por radio" tarea="7.4">
        <label htmlFor="radio" className="flex justify-between text-sm text-stone-600">
          Radio de búsqueda <output htmlFor="radio" className="font-medium text-stone-900 tabular-nums">300 m</output>
        </label>
        <input id="radio" type="range" min={50} max={1000} step={50} defaultValue={300} disabled className="w-full accent-emerald-700" />
        <button type="button" disabled className={BOTON}>Buscar dentro del radio</button>
      </Herramienta>

      <Herramienta titulo="Superficies" tarea="7.5">
        <p className="text-sm text-stone-600">Área de cada predio y de los establecimientos, en m².</p>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-stone-500">
              <th scope="col" className="pb-1 text-left font-medium">Zona</th>
              <th scope="col" className="pb-1 text-right font-medium">Predio</th>
              <th scope="col" className="pb-1 text-right font-medium">Establecimientos</th>
            </tr>
          </thead>
          <tbody className="text-stone-500">
            {['Módulos', 'Campo', 'Vallecitos'].map((z) => (
              <tr key={z} className="border-t border-stone-100">
                <td className="py-1 text-stone-800">{z}</td>
                <td className="py-1 text-right">— m²</td>
                <td className="py-1 text-right">— m²</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Herramienta>
    </div>
  )
}
