import { useEffect, useState } from 'react'
import { fetchHealth } from '../../lib/api'

type ApiState =
  | { kind: 'checking' }
  | { kind: 'online'; postgis: string }
  | { kind: 'offline' }

// Indicador del estado de la API (tarea 2.9): comprueba al cargar la página que
// el frontend se comunica con el backend y que este responde con PostGIS.
export default function ApiStatus() {
  const [state, setState] = useState<ApiState>({ kind: 'checking' })

  useEffect(() => {
    const controller = new AbortController()

    fetchHealth(controller.signal)
      .then((health) => {
        setState(
          health.status === 'ok' && health.postgis
            ? { kind: 'online', postgis: health.postgis }
            : { kind: 'offline' },
        )
      })
      .catch((error: unknown) => {
        // Cancelación por desmontaje: no es un fallo de la API.
        if (controller.signal.aborted) return
        console.error('No se pudo conectar con la API:', error)
        setState({ kind: 'offline' })
      })

    return () => controller.abort()
  }, [])

  const styles = {
    checking: 'bg-slate-100 text-slate-700',
    online: 'bg-emerald-100 text-emerald-800',
    offline: 'bg-red-100 text-red-800',
  }
  const label =
    state.kind === 'online'
      ? `API conectada · PostGIS ${state.postgis}`
      : state.kind === 'offline'
        ? 'API sin conexión'
        : 'Verificando API…'

  return (
    <span role="status" className={`rounded-full px-3 py-0.5 text-xs font-medium ${styles[state.kind]}`}>
      {label}
    </span>
  )
}
