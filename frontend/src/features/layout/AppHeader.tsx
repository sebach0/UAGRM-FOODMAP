import ApiStatus from '../health/ApiStatus'
import type { ZonaSeleccion } from '../map/mapConfig'
import ZoneSelector from './ZoneSelector'

// Encabezado (diseño de la tarea 6.1): nombre, selector de zona y estado.
// En móvil el selector baja a una segunda fila para que los botones no se aprieten.
interface AppHeaderProps {
  zona: ZonaSeleccion
  onCambioZona: (zona: ZonaSeleccion) => void
}

export default function AppHeader({ zona, onCambioZona }: AppHeaderProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 bg-emerald-700 px-4 py-2 text-white">
      <h1 className="text-lg font-bold">
        UAGRM FoodMap
        <span className="ml-2 hidden text-sm font-normal text-emerald-100 lg:inline">
          Lugares de comida y comedores
        </span>
      </h1>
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
