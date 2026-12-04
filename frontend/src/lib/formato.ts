// Formato de medidas para la interfaz (tareas 6.3 y 6.4). Las medidas las calcula
// PostGIS en EPSG:32720 (metros) y llegan de la API como números.

const formatoUnDecimal = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 1 })

// 1740.4 → "1740,4 m²"
export const metrosCuadrados = (valor: number) => `${formatoUnDecimal.format(valor)} m²`

// 85.27 → "85,3 m"
export const metros = (valor: number) => `${formatoUnDecimal.format(valor)} m`
