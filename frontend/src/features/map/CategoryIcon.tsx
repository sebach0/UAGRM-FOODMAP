import { type CategoriaCodigo, estiloDeCategoria } from './symbology'

// Íconos propios en SVG (sin dependencias). Trazos de 24 × 24 con el color del
// texto que los rodea (currentColor).
const TRAZOS: Record<CategoriaCodigo, string> = {
  // Tenedor y cuchillo
  comedor: 'M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2 1.5-3 4-3 7 0 1.7 1.3 3 3 3',
  // Taza con asa y vapor
  cafeteria: 'M4 10h12v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 11.5h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5v3M12 3.5v3',
  // Campana de plato
  restaurante: 'M3 18h18M5 18a7 7 0 0 1 14 0M12 9V7M10 7h4',
  // Toldo de local pequeño
  kiosco: 'M4 9l1.5-5h13L20 9M4 9a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0M5 11v9h14v-9M10 20v-5h4v5',
}

interface CategoryIconProps {
  codigo: CategoriaCodigo
  className?: string
}

export function CategoryIcon({ codigo, className = 'size-4' }: CategoryIconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d={TRAZOS[codigo]} />
    </svg>
  )
}

// Marcador de establecimiento: círculo del color de la categoría, borde blanco
// de 2 px (lo separa del mapa base y de otros marcadores) e ícono oscuro, que
// contrasta con los cuatro colores. Lo usa la leyenda; en la tarea 6.4 se
// convierte en el ícono de Leaflet (L.divIcon) con este mismo aspecto.
export function CategoryMarker({ codigo, size = 'md' }: { codigo: CategoriaCodigo; size?: 'sm' | 'md' }) {
  const { color } = estiloDeCategoria(codigo)
  const dims = size === 'sm' ? 'size-6' : 'size-8'
  const icon = size === 'sm' ? 'size-3.5' : 'size-4.5'
  return (
    <span
      className={`inline-flex ${dims} shrink-0 items-center justify-center rounded-full text-stone-900 shadow ring-2 ring-white`}
      style={{ backgroundColor: color }}
      aria-hidden="true"
    >
      <CategoryIcon codigo={codigo} className={icon} />
    </span>
  )
}
