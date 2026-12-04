// Formato de medidas para la interfaz (tareas 6.3 y 6.4). Las medidas las calcula
// PostGIS en EPSG:32720 (metros) y llegan de la API como números.

const formatoUnDecimal = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 1 })

// 347429.7 → "347.429,7" (tablas con la unidad en el encabezado, tarea 7.5)
export const numero = (valor: number) => formatoUnDecimal.format(valor)

// 1740.4 → "1.740,4 m²"
export const metrosCuadrados = (valor: number) => `${numero(valor)} m²`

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

// Distancias al usuario (tarea 7.2). Metros enteros hasta 1 km (con un GPS de
// ±15 m los decimales no significan nada) y kilómetros con un decimal desde ahí.
// Con una ubicación de precisión baja va "≈" delante.
const formatoKm = new Intl.NumberFormat('es-BO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })

// 154.6 → "155 m"; 999.6 → "1,0 km"; 9854.7 → "9,9 km"
export function distancia(valor: number, aproximada = false): string {
  const enteros = Math.round(valor)
  const texto = enteros < 1000 ? `${enteros} m` : `${formatoKm.format(valor / 1000)} km`
  return aproximada ? `≈ ${texto}` : texto
}

// Superficies por zona (tarea 7.5). Hectáreas con un decimal, como referencia
// junto a los m²; porcentajes con dos decimales porque los establecimientos
// ocupan menos del 1 % de cada predio.
// 347429.7 → "34,7 ha"
export const hectareas = (m2: number) => `${formatoKm.format(m2 / 10_000)} ha`

const formatoPorcentaje = new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

// (3031.1, 347429.7) → "0,87 %"
export const porcentaje = (parte: number, total: number) => `${formatoPorcentaje.format((parte / total) * 100)} %`
