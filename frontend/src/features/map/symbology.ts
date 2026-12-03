import type { PathOptions } from 'leaflet'

// Simbología del mapa (tarea 6.1, docs/planning/diseno_interfaz.md, sección 4).
// La usan la leyenda y, desde la tarea 6.4, las capas reales.

export type CategoriaCodigo = 'comedor' | 'cafeteria' | 'restaurante' | 'kiosco'

export interface CategoriaEstilo {
  codigo: CategoriaCodigo
  nombre: string
  color: string
}

// Colores de la paleta Okabe-Ito, elegida porque se distingue con los tres
// tipos de daltonismo. Se comprobó con un validador de paletas (separación
// mínima ΔE 9,6 entre cualquier par, incluso simulando daltonismo).
// El naranja del kiosco tiene poco contraste sobre fondo blanco (2,25:1), por
// eso ningún marcador depende solo del color: lleva ícono, borde blanco y la
// categoría aparece escrita en la leyenda, la lista y la ficha.
// El orden es fijo: un filtro nunca cambia el color de una categoría.
export const CATEGORIAS: readonly CategoriaEstilo[] = [
  { codigo: 'comedor', nombre: 'Comedor universitario', color: '#D55E00' },
  { codigo: 'cafeteria', nombre: 'Cafetería', color: '#0072B2' },
  { codigo: 'restaurante', nombre: 'Restaurante o pensión', color: '#CC79A7' },
  { codigo: 'kiosco', nombre: 'Kiosco o snack', color: '#E69F00' },
]

export function estiloDeCategoria(codigo: CategoriaCodigo): CategoriaEstilo {
  return CATEGORIAS.find((c) => c.codigo === codigo) ?? CATEGORIAS[0]
}

// Zonas: solo contorno, para no tapar el mapa base ni los establecimientos.
export const ESTILO_ZONA: PathOptions = {
  color: '#065f46', // emerald-800, el color de la marca
  weight: 2.5,
  fill: false,
}

// Senderos: el ancho distingue el tipo (no el color), así la diferencia se
// mantiene aunque el mapa se imprima en escala de grises.
export const ESTILO_SENDERO = {
  peatonal: { color: '#57534e', weight: 2, opacity: 0.9 } satisfies PathOptions, // stone-600
  'vehicular interno': { color: '#44403c', weight: 4.5, opacity: 0.7 } satisfies PathOptions, // stone-700
} as const

// Superficie física: color de su categoría, relleno semitransparente. Si el
// contorno es estimado (confianza media o baja) el borde es punteado (ADR-36).
export function estiloSuperficie(codigo: CategoriaCodigo, confianza: 'alta' | 'media' | 'baja'): PathOptions {
  const { color } = estiloDeCategoria(codigo)
  return {
    color,
    weight: 2,
    fillColor: color,
    fillOpacity: 0.25,
    dashArray: confianza === 'alta' ? undefined : '5 4',
  }
}
