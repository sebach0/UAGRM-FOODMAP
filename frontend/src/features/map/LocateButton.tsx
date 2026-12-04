import type { EstadoUbicacion } from '../ubicacion/useUbicacion'

// Botón "Mi ubicación" (diseño de la tarea 6.1; activo desde la 7.1).
// Va debajo de los botones de zoom de Leaflet (esquina superior izquierda).
// En pantallas táctiles o angostas mide 44 px, igual que los botones de zoom
// (index.css), y baja para quedar debajo de ellos: 10 + 2 × 44 + bordes ≈ 112.
// Al tocarlo se pide la ubicación (el navegador pregunta el permiso la primera
// vez); con la ubicación activa, tocarlo de nuevo la actualiza.

interface LocateButtonProps {
  estado: EstadoUbicacion['estado']
  onUbicar: () => void
}

const ETIQUETAS: Record<EstadoUbicacion['estado'], string> = {
  inactiva: 'Mostrar mi ubicación',
  buscando: 'Buscando tu ubicación…',
  activa: 'Actualizar mi ubicación',
  error: 'Mostrar mi ubicación',
}

export default function LocateButton({ estado, onUbicar }: LocateButtonProps) {
  const buscando = estado === 'buscando'
  const activa = estado === 'activa'
  return (
    <button
      type="button"
      onClick={onUbicar}
      disabled={buscando}
      aria-busy={buscando}
      title={ETIQUETAS[estado]}
      aria-label={ETIQUETAS[estado]}
      className={`absolute top-[84px] left-[10px] z-[1000] flex size-[34px] tactil:top-[112px] tactil:size-[48px] items-center justify-center rounded border-2 border-black/20 bg-white bg-clip-padding hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-emerald-700 disabled:cursor-wait ${
        activa ? 'text-emerald-700' : 'text-stone-700'
      }`}
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        // Mientras busca, el ícono late (sin animación si el sistema pide reducir el movimiento).
        className={`size-5 ${buscando ? 'motion-safe:animate-pulse' : ''}`}
        aria-hidden="true"
      >
        {/* Con la ubicación activa, el centro va relleno. */}
        <circle cx="12" cy="12" r="4" fill={activa ? 'currentColor' : 'none'} />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
      </svg>
    </button>
  )
}
