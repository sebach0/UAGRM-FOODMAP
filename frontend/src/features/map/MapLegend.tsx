import type { PathOptions } from 'leaflet'
import { type ReactNode, useState } from 'react'
import { CategoryMarker } from './CategoryIcon'
import { CATEGORIAS, ESTILO_SENDERO, ESTILO_ZONA, estiloSuperficie } from './symbology'

// Leyenda del mapa (tarea 6.1). También es el control de capas: cada grupo
// tiene su casilla para mostrarlo u ocultarlo. En la maqueta las casillas
// están desactivadas; funcionan desde la tarea 6.2.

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

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <fieldset className="space-y-1.5">
      <legend className="mb-1 flex w-full items-center gap-2 text-xs font-semibold uppercase tracking-wide text-stone-500">
        <input type="checkbox" defaultChecked disabled title="Se activa en la tarea 6.2" className="accent-emerald-700" />
        {titulo}
      </legend>
      {children}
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

export default function MapLegend() {
  // Abierta en pantallas anchas; plegada en móvil para no tapar el mapa.
  const [abierta, setAbierta] = useState(() => window.matchMedia('(min-width: 768px)').matches)

  return (
    <div className="absolute top-2 right-2 z-[1000] w-60 max-w-[calc(100vw-1rem)] rounded-lg bg-white/95 shadow-md">
      <button
        type="button"
        onClick={() => setAbierta((v) => !v)}
        aria-expanded={abierta}
        aria-controls="leyenda-contenido"
        className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-sm font-semibold text-stone-900 hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-emerald-700"
      >
        Leyenda y capas
        <span aria-hidden="true">{abierta ? '▴' : '▾'}</span>
      </button>
      {abierta && (
        <div id="leyenda-contenido" className="max-h-[60svh] space-y-3 overflow-y-auto px-3 pb-3">
          <Grupo titulo="Establecimientos">
            {CATEGORIAS.map((c) => (
              <Item key={c.codigo} muestra={<CategoryMarker codigo={c.codigo} size="sm" />} texto={c.nombre} />
            ))}
          </Grupo>
          <Grupo titulo="Superficies">
            <Item muestra={<AreaMuestra estilo={estiloSuperficie('cafeteria', 'alta')} />} texto="Contorno visible" />
            <Item muestra={<AreaMuestra estilo={estiloSuperficie('cafeteria', 'media')} />} texto="Contorno estimado" />
            <p className="text-xs text-stone-500">Del color de su categoría.</p>
          </Grupo>
          <Grupo titulo="Senderos">
            <Item muestra={<LineaMuestra estilo={ESTILO_SENDERO.peatonal} />} texto="Peatonal" />
            <Item muestra={<LineaMuestra estilo={ESTILO_SENDERO['vehicular interno']} />} texto="Vehicular interno" />
          </Grupo>
          <Grupo titulo="Zonas universitarias">
            <Item muestra={<AreaMuestra estilo={ESTILO_ZONA} />} texto="Límite del predio" />
          </Grupo>
        </div>
      )}
    </div>
  )
}
