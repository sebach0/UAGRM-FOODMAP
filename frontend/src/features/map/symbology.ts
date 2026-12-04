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

// Íconos propios en SVG (sin dependencias): trazos de 24 × 24. Los usan el
// componente CategoryIcon (leyenda, panel) y el marcador del mapa (divIcon).
export const TRAZOS_ICONO: Record<CategoriaCodigo, string> = {
  // Tenedor y cuchillo
  comedor: 'M7 3v18M4.5 3v5a2.5 2.5 0 0 0 5 0V3M17 21V3c-2 1.5-3 4-3 7 0 1.7 1.3 3 3 3',
  // Taza con asa y vapor
  cafeteria: 'M4 10h12v4a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 11.5h1.5a2.5 2.5 0 0 1 0 5H16M8 3.5v3M12 3.5v3',
  // Campana de plato
  restaurante: 'M3 18h18M5 18a7 7 0 0 1 14 0M12 9V7M10 7h4',
  // Toldo de local pequeño
  kiosco: 'M4 9l1.5-5h13L20 9M4 9a2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0 2 2 0 0 0 4 0M5 11v9h14v-9M10 20v-5h4v5',
}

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

// Establecimiento elegido (tarea 6.4): marcador de 40 px en vez de 32, con un
// anillo del color de la marca, y su superficie con el borde más grueso. Ningún
// otro elemento cambia de color: la paleta de categorías se mantiene.
export const MARCADOR_PX = { normal: 32, elegido: 40 } as const
export const GROSOR_SUPERFICIE_ELEGIDA = 4

// Cómo se obtuvo el contorno de una superficie (ADR-36, corregido en la tarea
// 6.7): "visible" si se trazó sobre un techo que se ve en la imagen satelital,
// "estimado" si se dibujó según el conocimiento del lugar. Es un dato distinto
// de la confianza: MOD-008 y MOD-009 tienen contorno estimado con confianza alta.
// El criterio es texto libre en la base; hoy tiene dos valores ("contorno de
// techo visible" y "estimado según conocimiento del lugar …") y se reconoce por
// su comienzo. Ante un texto desconocido se asume "estimado", el caso prudente.
export type Contorno = 'visible' | 'estimado'

export function contornoDe(criterio: string): Contorno {
  return criterio.trim().toLowerCase().startsWith('contorno de techo visible') ? 'visible' : 'estimado'
}

// Superficie física: color de su categoría, relleno semitransparente. Si el
// contorno es estimado el borde es punteado (ADR-36).
export function estiloSuperficie(codigo: CategoriaCodigo, contorno: Contorno): PathOptions {
  const { color } = estiloDeCategoria(codigo)
  return {
    color,
    weight: 2,
    fillColor: color,
    fillOpacity: 0.25,
    dashArray: contorno === 'visible' ? undefined : '5 4',
  }
}
