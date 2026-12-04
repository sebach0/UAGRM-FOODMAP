import type { PathOptions } from 'leaflet'
import { type ReactNode, useState } from 'react'
import { CategoryMarker } from './CategoryIcon'
import type { CapaId } from './layers/tipos'
import type { Conteo, Visibilidad } from './MapView'
import { CATEGORIAS, ESTILO_SENDERO, ESTILO_ZONA, estiloSuperficie } from './symbology'

// Leyenda del mapa (diseño de la tarea 6.1). También es el control de capas
// (tarea 6.2): cada grupo tiene su casilla para mostrarlo u ocultarlo y la
// cantidad de elementos cargados.

function LineaMuestra({ estilo }: { estilo: PathOptions }) {
  return (
    <svg viewBox="0 0 32 12" className="h-3 w-8 shrink-0" aria-hidden="true">
      <line
        x1="2" y1="6" x2="30" y2="6"
        stroke={estilo.color} strokeWidth={estilo.weight} strokeOpacity={estilo.opacity}
        strokeDasharray={estilo.dashArray as string | undefined} strokeLinecap="round"
      />
    </svg>
  )
}

function AreaMuestra({ estilo }: { estilo: PathOptions }) {
  return (
    <svg viewBox="0 0 32 20" className="h-5 w-8 shrink-0" aria-hidden="true">
      <rect
        x="2" y="2" width="28" height="16" rx="2"
        fill={estilo.fill === false ? 'none' : estilo.fillColor}
        fillOpacity={estilo.fillOpacity}
        stroke={estilo.color} strokeWidth={estilo.weight}
        strokeDasharray={estilo.dashArray as string | undefined}
      />
    </svg>
  )
}

interface GrupoProps {
  titulo: string
  visible: boolean
  cantidad: Conteo
  onAlternar: () => void
  children: ReactNode
}

function Grupo({ titulo, visible, cantidad, onAlternar, children }: GrupoProps) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="mb-1 w-full">
        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold uppercase tracking-wide text-stone-600 tactil:min-h-11">
          <input type="checkbox" checked={visible} onChange={onAlternar} className="size-4 accent-emerald-700" />
          {titulo}
          <span className="font-normal whitespace-nowrap normal-case tracking-normal text-stone-500">
            {cantidad === 'cargando' ? '(cargando…)' : cantidad === 'error' ? '(no disponible)' : `(${cantidad})`}
          </span>
        </label>
      </legend>
      {/* Atenuado cuando la capa está apagada: la leyenda refleja el mapa. */}
      <div className={`space-y-1.5 ${visible ? '' : 'opacity-40'}`}>{children}</div>
    </fieldset>
  )
}

function Item({ muestra, texto }: { muestra: ReactNode; texto: string }) {
  return (
    <div className="flex items-center gap-2 text-sm text-stone-800">
      {muestra}
      <span>{texto}</span>
    </div>
  )
}

interface MapLegendProps {
  visibles: Visibilidad
  conteos: Record<CapaId, Conteo>
  onAlternar: (id: CapaId) => void
}

export default function MapLegend({ visibles, conteos, onAlternar }: MapLegendProps) {
  const grupo = (id: CapaId) => ({ visible: visibles[id], cantidad: conteos[id], onAlternar: () => onAlternar(id) })

  // Abierta solo en pantallas anchas y altas; plegada en móvil y en pantallas
  // bajas (celular horizontal, laptop chica) para no tapar el mapa (tarea 6.8).
  const [abierta, setAbierta] = useState(
    () => window.matchMedia('(min-width: 768px) and (min-height: 600px)').matches,
  )

  return (
    <div
      data-leyenda
      // Escape cierra la leyenda si el foco está dentro de ella.
      onKeyDown={(ev) => {
        if (ev.key === 'Escape' && abierta) setAbierta(false)
      }}
      className="absolute top-2 right-2 z-[1000] w-60 max-w-[calc(100vw-1rem)] rounded-lg bg-white/95 shadow-md"
    >
      <button
        type="button"
        onClick={() => setAbierta((v) => !v)}
        aria-expanded={abierta}
        aria-controls="leyenda-contenido"
        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold tactil:min-h-11 text-stone-900 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-emerald-700"
      >
        Leyenda y capas
        <span aria-hidden="true">{abierta ? '▴' : '▾'}</span>
      </button>
      {abierta && (
        <div id="leyenda-contenido" className="max-h-[60svh] space-y-3 overflow-y-auto px-3 pb-3">
          <Grupo titulo="Establecimientos" {...grupo('establecimientos')}>
            {CATEGORIAS.map((c) => (
              <Item key={c.codigo} muestra={<CategoryMarker codigo={c.codigo} size="sm" />} texto={c.nombre} />
            ))}
          </Grupo>
          <Grupo titulo="Superficies" {...grupo('superficies')}>
            <Item muestra={<AreaMuestra estilo={estiloSuperficie('cafeteria', 'visible')} />} texto="Contorno visible" />
            <Item muestra={<AreaMuestra estilo={estiloSuperficie('cafeteria', 'estimado')} />} texto="Contorno estimado" />
            <p className="text-xs text-stone-500">Del color de su categoría.</p>
          </Grupo>
          <Grupo titulo="Senderos" {...grupo('senderos')}>
            <Item muestra={<LineaMuestra estilo={ESTILO_SENDERO.peatonal} />} texto="Peatonal" />
            <Item muestra={<LineaMuestra estilo={ESTILO_SENDERO['vehicular interno']} />} texto="Vehicular interno" />
          </Grupo>
          <Grupo titulo="Zonas" {...grupo('zonas')}>
            <Item muestra={<AreaMuestra estilo={ESTILO_ZONA} />} texto="Límite del predio" />
          </Grupo>
        </div>
      )}
    </div>
  )
}
