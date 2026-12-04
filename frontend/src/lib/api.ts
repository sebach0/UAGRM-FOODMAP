// Cliente de la API del backend (Django REST Framework, tareas 2.9 y 6.3).
//
// Las rutas son relativas al propio frontend (/api/...): en desarrollo el servidor
// de Vite las reenvía al backend (proxy en vite.config.ts), así el navegador ve un
// solo origen, funciona también desde un celular en la red local y no hace falta
// CORS. VITE_API_URL permite apuntar a otra dirección (p. ej. en el despliegue, 8.6).
export const API_URL = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/+$/, '')

// Tiempo máximo de espera por defecto. La respuesta más pesada (senderos, ~150 KB)
// tarda hoy ~0,5 s en el servidor de desarrollo (tarea 5.8).
const TIEMPO_LIMITE_MS = 15_000

// Error con un mensaje en español apto para mostrar en la interfaz.
export class ErrorApi extends Error {
  readonly estado: number | null

  constructor(mensaje: string, estado: number | null = null) {
    super(mensaje)
    this.name = 'ErrorApi'
    this.estado = estado
  }
}

function mensajeDeEstado(estado: number): string {
  if (estado === 404) return 'no encontrado'
  // 502: el proxy de Vite no pudo conectar con el backend (vite.config.ts).
  if (estado === 502 || estado === 503) return 'sin conexión con el servidor'
  return `el servidor respondió con el error ${estado}`
}

// GET de un recurso JSON de la API. `ruta` empieza con "/" (p. ej. "/zonas/").
// `signal` permite cancelar la petición (componente desmontado o selección nueva);
// en ese caso se propaga el AbortError tal cual y quien llama lo ignora.
export async function obtenerJson<T>(ruta: string, signal?: AbortSignal, tiempoMs = TIEMPO_LIMITE_MS): Promise<T> {
  const senales = [AbortSignal.timeout(tiempoMs), ...(signal ? [signal] : [])]
  let respuesta: Response
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      headers: { Accept: 'application/json' },
      signal: AbortSignal.any(senales),
    })
  } catch (err) {
    if (signal?.aborted) throw err
    if (err instanceof DOMException && err.name === 'TimeoutError') throw new ErrorApi('tiempo de espera agotado')
    throw new ErrorApi('sin conexión con el servidor')
  }
  if (!respuesta.ok) throw new ErrorApi(mensajeDeEstado(respuesta.status), respuesta.status)
  try {
    return (await respuesta.json()) as T
  } catch {
    throw new ErrorApi('la respuesta del servidor no es JSON')
  }
}

// Agrega parámetros de consulta a una ruta, omitiendo los vacíos (tarea 6.6).
// URLSearchParams codifica los caracteres especiales (tildes, espacios, "&").
export function conParametros(ruta: string, parametros: Record<string, string | undefined>): string {
  const consulta = new URLSearchParams()
  for (const [clave, valor] of Object.entries(parametros)) {
    if (valor) consulta.set(clave, valor)
  }
  const texto = consulta.toString()
  return texto ? `${ruta}?${texto}` : ruta
}

// Texto para mostrar a partir de cualquier error capturado.
export function mensajeDeError(err: unknown): string {
  return err instanceof Error ? err.message : String(err)
}

export interface HealthResponse {
  status: 'ok' | 'error'
  database: 'ok' | 'unavailable'
  postgis?: string
}

// GET /api/health/: estado del backend y de PostGIS (indicador del encabezado).
export function fetchHealth(signal: AbortSignal): Promise<HealthResponse> {
  return obtenerJson<HealthResponse>('/health/', signal, 5_000)
}
