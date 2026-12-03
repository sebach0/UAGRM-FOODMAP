import ApiStatus from '../health/ApiStatus'
import type { ZonaSeleccion } from '../map/mapConfig'
import ZoneSelector from './ZoneSelector'

// Encabezado (diseño de la tarea 6.1): nombre, selector de zona y estado.
// En móvil el selector baja a una segunda fila para que los botones no se aprieten.
// Los márgenes respetan las zonas seguras (muesca del celular, tarea 6.8).
interface AppHeaderProps {
  zona: ZonaSeleccion
  onCambioZona: (zona: ZonaSeleccion) => void
  panelVisible: boolean
  onAlternarPanel: () => void
}

export default function AppHeader({ zona, onCambioZona, panelVisible, onAlternarPanel }: AppHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-emerald-700 pt-[max(0.5rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-2 pl-[max(1rem,env(safe-area-inset-left))] text-white">
      <div className="flex items-center gap-2">
        {/* Mostrar u ocultar el panel lateral: solo en pantallas anchas (en
            móvil el panel es la hoja inferior, con su propia barra). */}
        <button
          type="button"
          onClick={onAlternarPanel}
          aria-expanded={panelVisible}
          aria-controls="panel-lateral"
          title={panelVisible ? 'Ocultar el panel' : 'Mostrar el panel'}
          className="hidden size-9 items-center justify-center rounded-md hover:bg-emerald-800 focus-visible:outline-2 focus-visible:outline-white md:inline-flex tactil:size-11"
        >
          <span className="sr-only">{panelVisible ? 'Ocultar el panel' : 'Mostrar el panel'}</span>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="size-5" aria-hidden="true">
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d={panelVisible ? 'M9 4v16M15 10l-2 2 2 2' : 'M9 4v16M13 10l2 2-2 2'} />
          </svg>
        </button>
        <h1 className="text-lg font-bold">
          UAGRM FoodMap
          <span className="ml-2 hidden text-sm font-normal text-emerald-100 lg:inline">
            Lugares de comida y comedores
          </span>
        </h1>
      </div>
      <div className="order-last w-full sm:order-none sm:w-auto">
        <ZoneSelector valor={zona} onCambio={onCambioZona} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {/* El estado de la API es información técnica: en móvil se oculta. */}
        <span className="hidden md:inline-flex">
          <ApiStatus />
        </span>
        {/* El aviso de datos ficticios se ve siempre (política de datos, CLAUDE.md). */}
        <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-medium text-amber-800">
          Panel con datos ficticios
        </span>
      </div>
    </header>
  )
}
