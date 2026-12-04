import { useCallback, useRef, useState } from 'react'

// Ubicación del usuario (tarea 7.1, ADR-58). La usan el mapa (punto y círculo
// de precisión), la pestaña Análisis y, desde la 7.2, las distancias.
//
// - Se pide solo cuando el usuario toca "Mi ubicación" (mapa) o "Activar mi
//   ubicación" (Análisis); nunca al cargar la página. El navegador muestra
//   entonces su propio aviso de permiso.
// - Una lectura por pedido (getCurrentPosition): tocar de nuevo la actualiza.
//   Sin seguimiento continuo (watchPosition): cada movimiento volvería a pedir
//   distancias al servidor.
// - La posición vive solo en la memoria del navegador: no se guarda en ningún
//   lado (desde la 7.2 viaja a nuestra API como parámetro de la consulta).

export interface Posicion {
  lat: number
  lon: number
  // Radio de precisión en metros que informa el navegador (95 % de confianza).
  precision: number
  // Momento de la lectura (milisegundos desde 1970).
  momento: number
  // Número de lectura: cada una nueva vuelve a acercar el mapa.
  n: number
}

export type MotivoError = 'denegada' | 'inseguro' | 'no_soportada' | 'sin_senal'

export type EstadoUbicacion =
  | { estado: 'inactiva' }
  // Mientras se actualiza se sigue mostrando la lectura anterior, si la hay.
  | { estado: 'buscando'; posicion: Posicion | null }
  | { estado: 'activa'; posicion: Posicion }
  | { estado: 'error'; motivo: MotivoError; mensaje: string }

const MENSAJES: Record<MotivoError, string> = {
  denegada: 'Permiso de ubicación denegado. Puedes activarlo desde el ícono a la izquierda de la dirección (configuración del sitio).',
  inseguro: 'El navegador solo permite la ubicación en una conexión segura (HTTPS).',
  no_soportada: 'Este navegador no permite obtener la ubicación.',
  sin_senal: 'No se pudo obtener tu ubicación. Intenta de nuevo.',
}

// Precisión peor que esta (en metros): se avisa que es baja. Con GPS al aire
// libre suele ser de 5 a 20 m; en una computadora sin GPS (por Wi-Fi o por la
// IP) puede pasar de 1 km.
export const PRECISION_BAJA_M = 100

const OPCIONES: PositionOptions = {
  enableHighAccuracy: true, // GPS si el equipo lo tiene
  timeout: 15_000, // sin respuesta en 15 s: error "sin señal"
  maximumAge: 30_000, // acepta una lectura de hasta 30 s de antigüedad
}

const error = (motivo: MotivoError): EstadoUbicacion => ({ estado: 'error', motivo, mensaje: MENSAJES[motivo] })

export interface Ubicacion {
  ubicacion: EstadoUbicacion
  ubicar: () => void
  descartarError: () => void
}

export function useUbicacion(): Ubicacion {
  const [ubicacion, setUbicacion] = useState<EstadoUbicacion>({ estado: 'inactiva' })
  const lecturas = useRef(0)
  const buscando = useRef(false)

  const ubicar = useCallback(() => {
    if (buscando.current) return // ya hay un pedido en curso
    // Fuera de HTTPS o localhost (p. ej. un celular en http://192.168.x.x) el
    // navegador rechaza el pedido sin preguntar: se explica el motivo real.
    if (!window.isSecureContext) return setUbicacion(error('inseguro'))
    if (!('geolocation' in navigator)) return setUbicacion(error('no_soportada'))

    buscando.current = true
    setUbicacion((anterior) => ({
      estado: 'buscando',
      posicion: anterior.estado === 'activa' || anterior.estado === 'buscando' ? anterior.posicion : null,
    }))
    navigator.geolocation.getCurrentPosition(
      ({ coords, timestamp }) => {
        buscando.current = false
        lecturas.current += 1
        setUbicacion({
          estado: 'activa',
          posicion: {
            lat: coords.latitude,
            lon: coords.longitude,
            precision: coords.accuracy,
            momento: timestamp,
            n: lecturas.current,
          },
        })
      },
      (err) => {
        buscando.current = false
        setUbicacion(error(err.code === err.PERMISSION_DENIED ? 'denegada' : 'sin_senal'))
      },
      OPCIONES,
    )
  }, [])

  const descartarError = useCallback(
    () => setUbicacion((actual) => (actual.estado === 'error' ? { estado: 'inactiva' } : actual)),
    [],
  )

  return { ubicacion, ubicar, descartarError }
}

// La posición vigente (activa o la anterior mientras se actualiza), o null.
export function posicionDe(ubicacion: EstadoUbicacion): Posicion | null {
  return ubicacion.estado === 'activa' || ubicacion.estado === 'buscando' ? ubicacion.posicion : null
}
