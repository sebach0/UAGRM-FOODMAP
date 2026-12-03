import { type CategoriaCodigo, estiloDeCategoria, TRAZOS_ICONO } from './symbology'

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
      <path d={TRAZOS_ICONO[codigo]} />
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
