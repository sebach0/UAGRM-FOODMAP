import { type KeyboardEvent, useEffect, useRef, useState } from 'react'
import AnalysisTab from './AnalysisTab'
import DetailTab from './DetailTab'
import ExploreTab from './ExploreTab'
import type { Busqueda, Filtros } from '../busqueda/useBusqueda'
import type { Seleccion } from '../map/seleccion'
import type { Establecimientos } from '../map/layers/tipos'
import type { EstadoCapa } from '../map/layers/useGeoJson'
import type { CategoriaCodigo } from '../map/symbology'
import type { EstadoDistancias } from '../ubicacion/useDistancias'
import type { Ubicacion } from '../ubicacion/useUbicacion'
import type { MasCercano } from '../analisis/useMasCercano'
import type { Ruta } from '../analisis/useRuta'
import type { Radio } from '../analisis/useRadio'

// Panel de la aplicación (diseño de la tarea 6.1).
// - Escritorio (≥ 768 px): columna fija a la izquierda del mapa, que se puede
//   ocultar desde el encabezado (tarea 6.8; útil en celulares en horizontal).
// - Móvil: hoja que se desliza desde abajo, sobre el mapa. Plegada solo deja
//   ver la barra para abrirla, así el mapa ocupa casi toda la pantalla.
//   Escape la cierra. Su alto suma la zona segura inferior del sistema
//   (barra de inicio del iPhone).

export type Pestana = 'explorar' | 'ficha' | 'analisis'

const PESTANAS: { id: Pestana; texto: string }[] = [
  { id: 'explorar', texto: 'Explorar' },
  { id: 'ficha', texto: 'Ficha' },
  { id: 'analisis', texto: 'Análisis' },
]

interface SidePanelProps {
  visibleEscritorio: boolean
  // Búsqueda y filtros (tarea 6.6): el estado vive en App porque también filtra el mapa.
  busqueda: Busqueda
  filtros: Filtros
  onTexto: (texto: string) => void
  onAlternarCategoria: (codigo: CategoriaCodigo) => void
  onLimpiarFiltros: () => void
  onTodasLasZonas: () => void
  // Establecimiento elegido (en el mapa o en la lista), guardado en App (tarea 6.4).
  seleccion: Seleccion | null
  onElegir: (codigo: string) => void
  // Ubicación del usuario (tarea 7.1), guardada en App: la usa Análisis.
  ubicacion: Ubicacion
  // Distancias a la ubicación (tarea 7.2): las usan la lista y la ficha.
  distancias: EstadoDistancias
  // Más cercano (tarea 7.3): la herramienta está en Análisis.
  masCercano: MasCercano
  // Búsqueda por radio (tarea 7.4).
  radio: Radio
  // Camino hasta un local (ADR-67): "Cómo llegar" en la ficha.
  ruta: Ruta
  // Todos los establecimientos (los carga App): el detalle de superficies (7.5).
  establecimientos: EstadoCapa<Establecimientos>
}

export default function SidePanel({
  visibleEscritorio,
  seleccion,
  onElegir,
  ubicacion,
  distancias,
  masCercano,
  radio,
  ruta,
  establecimientos,
  ...explorar
}: SidePanelProps) {
  const [pestana, setPestana] = useState<Pestana>('explorar')
  const [abiertoMovil, setAbiertoMovil] = useState(false)
  // Cada elección nueva muestra la Ficha; si vino del mapa, en móvil abre la hoja.
  // El resultado del más cercano (origen 'analisis', tarea 7.3) deja el panel en
  // Análisis, donde se ve el resultado; "Ver ficha" lleva a la Ficha.
  // Se ajusta el estado durante el render al detectar la elección nueva (patrón
  // de React para derivar estado de las props), no en un efecto.
  const [eleccionVista, setEleccionVista] = useState(0)
  if (seleccion && seleccion.n !== eleccionVista) {
    setEleccionVista(seleccion.n)
    if (seleccion.origen !== 'analisis') setPestana('ficha')
    if (seleccion.origen === 'mapa') setAbiertoMovil(true)
  }
  const botones = useRef<(HTMLButtonElement | null)[]>([])

  useEffect(() => {
    if (!abiertoMovil) return
    const alPresionar = (ev: globalThis.KeyboardEvent) => {
      if (ev.key === 'Escape') setAbiertoMovil(false)
    }
    document.addEventListener('keydown', alPresionar)
    return () => document.removeEventListener('keydown', alPresionar)
  }, [abiertoMovil])


  // Patrón de pestañas accesible: las flechas mueven entre pestañas.
  const alTeclear = (ev: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const paso = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0
    if (!paso) return
    const j = (i + paso + PESTANAS.length) % PESTANAS.length
    setPestana(PESTANAS[j].id)
    botones.current[j]?.focus()
  }

  return (
    <aside
      id="panel-lateral"
      data-hoja
      aria-label="Panel de búsqueda e información"
      className={`absolute inset-x-0 bottom-0 z-[1100] flex flex-col rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.15)] transition-[height] duration-200 md:static md:h-auto md:w-96 md:shrink-0 md:rounded-none md:border-r md:border-stone-200 md:pb-0 md:shadow-none ${
        abiertoMovil ? 'h-[60svh]' : 'h-[calc(3.5rem+env(safe-area-inset-bottom))]'
      } ${visibleEscritorio ? '' : 'md:hidden'}`}
    >
      {/* Barra de la hoja móvil */}
      <button
        type="button"
        onClick={() => setAbiertoMovil((v) => !v)}
        aria-expanded={abiertoMovil}
        className="flex h-14 shrink-0 flex-col items-center justify-center gap-1 md:hidden"
      >
        <span className="h-1 w-10 rounded-full bg-stone-300" aria-hidden="true" />
        <span className="text-sm font-medium text-stone-700">
          {abiertoMovil ? 'Ocultar panel' : 'Buscar lugares de comida'}
        </span>
      </button>

      <div className={`min-h-0 flex-1 flex-col ${abiertoMovil ? 'flex' : 'hidden'} md:flex`}>
        <div role="tablist" aria-label="Secciones del panel" className="flex shrink-0 border-b border-stone-200 px-2">
          {PESTANAS.map((p, i) => {
            const activa = p.id === pestana
            return (
              <button
                key={p.id}
                ref={(el) => {
                  botones.current[i] = el
                }}
                type="button"
                role="tab"
                id={`tab-${p.id}`}
                aria-selected={activa}
                aria-controls={`panel-${p.id}`}
                tabIndex={activa ? 0 : -1}
                onClick={() => setPestana(p.id)}
                onKeyDown={(ev) => alTeclear(ev, i)}
                className={`-mb-px flex-1 border-b-2 px-3 py-2.5 text-sm font-medium tactil:min-h-11 focus-visible:outline-2 focus-visible:outline-emerald-700 ${
                  activa ? 'border-emerald-700 text-emerald-800' : 'border-transparent text-stone-500 hover:text-stone-800'
                }`}
              >
                {p.texto}
              </button>
            )
          })}
        </div>

        <div
          role="tabpanel"
          id={`panel-${pestana}`}
          aria-labelledby={`tab-${pestana}`}
          className="min-h-0 flex-1 overflow-y-auto p-4"
        >
          {pestana === 'explorar' && (
            <ExploreTab {...explorar} elegido={seleccion?.codigo ?? null} onSelect={onElegir} distancias={distancias} />
          )}
          {pestana === 'ficha' && (
            <DetailTab
              codigo={seleccion?.codigo ?? null}
              distancias={distancias}
              ubicacion={ubicacion.ubicacion.estado}
              onUbicar={ubicacion.ubicar}
              ruta={ruta}
            />
          )}
          {pestana === 'analisis' && (
            <AnalysisTab
              ubicacion={ubicacion}
              masCercano={masCercano}
              elegido={seleccion?.codigo ?? null}
              onVerFicha={() => setPestana('ficha')}
              radio={radio}
              // Códigos con marcador en el mapa: los resultados de Explorar, si
              // ya corresponden a los filtros actuales (no mientras busca).
              visiblesEnMapa={
                explorar.busqueda.resultados.estado === 'lista' && !explorar.busqueda.buscando
                  ? new Set(explorar.busqueda.resultados.datos.features.map((f) => f.properties.codigo))
                  : null
              }
              onElegir={onElegir}
              zona={explorar.filtros.zona}
              establecimientos={establecimientos}
            />
          )}
        </div>
      </div>
    </aside>
  )
}
