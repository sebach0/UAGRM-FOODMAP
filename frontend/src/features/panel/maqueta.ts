import type { CategoriaCodigo } from '../map/symbology'
import type { ZonaCodigo } from '../map/mapConfig'

// DATOS FICTICIOS para la maqueta de diseño (tarea 6.1). No representan
// ningún establecimiento real: solo muestran cómo se ve cada campo. Desde la
// tarea 6.3 el panel se llena con la API.

export interface EstablecimientoMaqueta {
  id: number
  codigo: string
  nombre: string | null
  categoria: CategoriaCodigo
  zona: ZonaCodigo
  sector: string
  referencia: string
  superficieM2: number | null
  confianza: 'alta' | 'media' | 'baja' | null
  estado: 'pendiente' | 'validado' | 'con_dudas'
  horarios: { dias: string; horas: string }[]
  precios: { producto: string; precioBs: number; fecha: string }[]
}

export const ESTABLECIMIENTOS_MAQUETA: readonly EstablecimientoMaqueta[] = [
  {
    id: 1,
    codigo: 'MOD-901',
    nombre: '[FICTICIO] Comedor de ejemplo',
    categoria: 'comedor',
    zona: 'MOD',
    sector: 'MOD-NE',
    referencia: '[FICTICIO] Junto a un módulo de ejemplo',
    superficieM2: 120.5,
    confianza: 'alta',
    estado: 'validado',
    horarios: [
      { dias: 'Lunes a viernes', horas: '11:30–14:30' },
      { dias: 'Sábado', horas: 'Cerrado' },
    ],
    precios: [{ producto: '[FICTICIO] Almuerzo', precioBs: 10, fecha: '2026-01-01' }],
  },
  {
    id: 2,
    codigo: 'MOD-902',
    nombre: null,
    categoria: 'cafeteria',
    zona: 'MOD',
    sector: 'MOD-SO',
    referencia: '[FICTICIO] Pasillo de ejemplo',
    superficieM2: 35.2,
    confianza: 'media',
    estado: 'pendiente',
    horarios: [{ dias: 'Lunes a sábado', horas: '07:00–20:00' }],
    precios: [],
  },
  {
    id: 3,
    codigo: 'VAL-901',
    nombre: '[FICTICIO] Restaurante de ejemplo',
    categoria: 'restaurante',
    zona: 'VAL',
    sector: 'VAL-O',
    referencia: '[FICTICIO] Entrada de ejemplo',
    superficieM2: null,
    confianza: null,
    estado: 'con_dudas',
    horarios: [],
    precios: [],
  },
]
