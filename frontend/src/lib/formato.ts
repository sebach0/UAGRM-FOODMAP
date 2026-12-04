// Formato de medidas para la interfaz (tareas 6.3 y 6.4). Las medidas las calcula
// PostGIS en EPSG:32720 (metros) y llegan de la API como números.

const formatoUnDecimal = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 1 })

// 1740.4 → "1740,4 m²"
export const metrosCuadrados = (valor: number) => `${formatoUnDecimal.format(valor)} m²`

// 85.27 → "85,3 m"
export const metros = (valor: number) => `${formatoUnDecimal.format(valor)} m`

// Fechas de la API ("AAAA-MM-DD", tarea 6.7). Se arma la fecha en UTC y se
// formatea en UTC: con new Date("2026-12-02") y la hora de Bolivia (UTC−4) se
// mostraría el día anterior.
const formatoFecha = new Intl.DateTimeFormat('es-BO', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

// "2026-12-02" → "2 dic 2026"; un texto que no es fecha se devuelve tal cual.
export function fechaCorta(iso: string): string {
  const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso)
  if (!partes) return iso
  const [, anio, mes, dia] = partes.map(Number)
  return formatoFecha.format(new Date(Date.UTC(anio, mes - 1, dia)))
}
