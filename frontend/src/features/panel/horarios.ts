import type { Horario } from './ficha'

// Agrupación de horarios para la ficha (tarea 6.7, diseño sección 3).
// La API entrega una fila por franja y día (lunes = 1 … domingo = 7). Los días
// SEGUIDOS con exactamente las mismas franjas se agrupan:
//   lunes…viernes 11:30–14:00 y sábado 07:00–14:00
//   → "Lunes a viernes · 11:30–14:00" y "Sábado · 07:00–14:00"
// Un día sin filas corta el grupo. No se escribe "Cerrado": que no haya filas
// significa que no se registró horario, no que esté cerrado (política de datos).

const DIAS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'] as const

export interface GrupoHorario {
  dias: string // "Lunes a viernes", "Lunes y martes", "Sábado"
  horas: string // "11:30–14:00" o, con dos franjas, "08:00–12:00, 14:00–18:00"
}

export interface HorariosAgrupados {
  grupos: GrupoHorario[]
  // Hay días de la semana sin ninguna franja registrada.
  faltanDias: boolean
}

const mayuscula = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)

function nombreDeGrupo(desde: number, hasta: number): string {
  const primero = DIAS[desde - 1]
  if (desde === hasta) return mayuscula(primero)
  const ultimo = DIAS[hasta - 1]
  return mayuscula(hasta === desde + 1 ? `${primero} y ${ultimo}` : `${primero} a ${ultimo}`)
}

export function agruparHorarios(horarios: readonly Horario[]): HorariosAgrupados {
  // Franjas de cada día, ordenadas por hora de apertura ("HH:MM" se ordena como texto).
  const franjasPorDia = new Map<number, string>()
  for (let dia = 1; dia <= 7; dia++) {
    const franjas = horarios
      .filter((h) => h.dia === dia)
      .sort((a, b) => a.hora_apertura.localeCompare(b.hora_apertura))
      .map((h) => `${h.hora_apertura}–${h.hora_cierre}`)
    if (franjas.length) franjasPorDia.set(dia, franjas.join(', '))
  }

  const grupos: GrupoHorario[] = []
  let inicio = 0 // primer día del grupo en curso (0: ninguno)
  for (let dia = 1; dia <= 8; dia++) {
    // El día 8 no existe: cierra el último grupo.
    const horas = franjasPorDia.get(dia)
    const horasDelGrupo = inicio ? franjasPorDia.get(inicio) : undefined
    if (inicio && horas !== horasDelGrupo) {
      grupos.push({ dias: nombreDeGrupo(inicio, dia - 1), horas: horasDelGrupo ?? '' })
      inicio = 0
    }
    if (!inicio && horas) inicio = dia
  }

  return { grupos, faltanDias: franjasPorDia.size < 7 }
}
