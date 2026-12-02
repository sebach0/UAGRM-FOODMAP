// Cliente mínimo de la API del backend (Django REST Framework).
//
// La URL base se toma de VITE_API_URL (en Docker la define docker-compose.yml a
// partir del .env). Si no está definida, por ejemplo al ejecutar `npm run dev`
// directamente en la laptop, se usa el backend local por defecto.
export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api').replace(/\/+$/, '')

// Tiempo máximo de espera de una petición antes de considerarla fallida.
const REQUEST_TIMEOUT_MS = 5000

export interface HealthResponse {
  status: 'ok' | 'error'
  database: 'ok' | 'unavailable'
  postgis?: string
}

// GET /api/health/: estado del backend y de PostGIS.
// `signal` permite cancelar la petición (p. ej. si el componente se desmonta).
export async function fetchHealth(signal: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(`${API_URL}/health/`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]),
  })
  if (!response.ok) {
    throw new Error(`La API respondió con HTTP ${response.status}`)
  }
  return (await response.json()) as HealthResponse
}
