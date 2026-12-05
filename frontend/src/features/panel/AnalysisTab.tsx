import { useState } from 'react'
import { distancia, metros } from '../../lib/formato'
import type { CategoriaBuscada, MasCercano } from '../analisis/useMasCercano'
import type { Radio } from '../analisis/useRadio'
import { CategoryMarker } from '../map/CategoryIcon'
import type { Establecimientos } from '../map/layers/tipos'
import type { EstadoCapa } from '../map/layers/useGeoJson'
import { type ZonaSeleccion, ZONAS } from '../map/mapConfig'
import { estiloDeCategoria } from '../map/symbology'
import { type EstadoUbicacion, PRECISION_BAJA_M, type Ubicacion } from '../ubicacion/useUbicacion'
import { BOTON, BOTON_SECUNDARIO, PLURALES } from './analisisComun'
import { Herramienta, NotaSinUbicacion, SelectorCategoria } from './Herramienta'
import RadioHerramienta from './RadioHerramienta'
import SuperficiesHerramienta from './SuperficiesHerramienta'

// Pestaña "Análisis" (diseño de la tarea 6.1). Cada herramienta se implementa
// en la fase 7; los cálculos los hace el backend en EPSG:32720 (tarea 5.7).
// Desde la 7.1 muestra el estado de la ubicación del usuario y permite
// activarla: las herramientas de distancia la necesitan.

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

// Herramienta "Establecimiento más cercano" (tarea 7.3). Busca en las tres zonas
// (/api/analisis/mas-cercano/): el más cercano caminando por los senderos (ADR-67).
// El resultado queda elegido y resaltado en el mapa con el camino desde tu ubicación.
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
      <SelectorCategoria id="categoria-cercano" valor={categoria} onCambio={setCategoria} />
      <button
        type="button"
        onClick={() => buscar(categoria)}
        disabled={!hayUbicacion || r.estado === 'buscando'}
        className={BOTON}
      >
        {r.estado === 'buscando' ? 'Buscando…' : 'Buscar el más cercano'}
      </button>
      {!hayUbicacion && <NotaSinUbicacion />}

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
              {/* Caminando por los senderos (ADR-67); si no se llega por la red, en línea recta. */}
              {r.establecimiento.properties.distancia_red_m !== null ? (
                <p className="text-xs text-stone-600">
                  <span className="font-medium text-stone-900 tabular-nums">
                    {distancia(r.establecimiento.properties.distancia_red_m, aproximada)}
                  </span>{' '}
                  caminando · {distancia(r.establecimiento.properties.distancia_m, aproximada)} en línea recta
                </p>
              ) : (
                <p className="text-xs text-stone-600">
                  <span className="font-medium text-stone-900 tabular-nums">
                    {distancia(r.establecimiento.properties.distancia_m, aproximada)}
                  </span>{' '}
                  en línea recta (sin camino por los senderos)
                </p>
              )}
            </div>
            <button type="button" onClick={onVerFicha} className={BOTON_SECUNDARIO}>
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
  // Búsqueda por radio (tarea 7.4).
  radio: Radio
  visiblesEnMapa: ReadonlySet<string> | null
  onElegir: (codigo: string) => void
  // Tabla de superficies (tarea 7.5).
  zona: ZonaSeleccion
  establecimientos: EstadoCapa<Establecimientos>
}

export default function AnalysisTab({
  ubicacion,
  masCercano,
  elegido,
  onVerFicha,
  radio,
  visiblesEnMapa,
  onElegir,
  zona,
  establecimientos,
}: AnalysisTabProps) {
  const u = ubicacion.ubicacion
  const posicion = u.estado === 'activa' || u.estado === 'buscando' ? u.posicion : null
  const aproximada = (posicion?.precision ?? 0) > PRECISION_BAJA_M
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
        aproximada={aproximada}
        elegido={elegido}
        onVerFicha={onVerFicha}
      />

      <RadioHerramienta
        radio={radio}
        hayUbicacion={posicion !== null}
        aproximada={aproximada}
        visiblesEnMapa={visiblesEnMapa}
        onElegir={onElegir}
      />

      <SuperficiesHerramienta zonaSeleccionada={zona} establecimientos={establecimientos} onElegir={onElegir} />
    </div>
  )
}
