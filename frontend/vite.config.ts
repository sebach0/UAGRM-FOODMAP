import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { lookup as dnsLookup } from 'node:dns'
import { Agent } from 'node:http'
import type { LookupFunction } from 'node:net'
import { defineConfig, type ProxyOptions } from 'vite'

// Resolución del nombre del backend con memoria de fallos (tarea 6.3).
// Con el contenedor del backend detenido, el DNS de Docker tarda ~3,3 s en
// responder que "backend" no existe (reenvía la consulta al DNS del equipo) y
// Node resuelve de a pocas consultas a la vez: las 10 peticiones iniciales de la
// página tardaban hasta 16 s en fallar. Aquí las consultas simultáneas por el
// mismo nombre comparten una sola resolución, y durante 5 s después de un fallo
// se responde enseguida, sin volver a consultar.
const MEMORIA_FALLO_MS = 5_000
let ultimoFallo = 0
type Respuesta = (...resultado: unknown[]) => void
const pendientes = new Map<string, Respuesta[]>()
const resolver = dnsLookup as unknown as (host: string, opciones: object, listo: Respuesta) => void

const lookupConMemoria = ((host: string, opciones: object, listo: Respuesta) => {
  if (Date.now() - ultimoFallo < MEMORIA_FALLO_MS) {
    const error = Object.assign(new Error(`getaddrinfo ENOTFOUND ${host}`), { code: 'ENOTFOUND', hostname: host })
    process.nextTick(listo, error)
    return
  }
  const clave = `${host}|${JSON.stringify(opciones)}`
  const esperando = pendientes.get(clave)
  if (esperando) {
    esperando.push(listo)
    return
  }
  pendientes.set(clave, [listo])
  resolver(host, opciones, (...resultado) => {
    if (resultado[0]) ultimoFallo = Date.now()
    const todos = pendientes.get(clave) ?? []
    pendientes.delete(clave)
    for (const respuesta of todos) respuesta(...resultado)
  })
}) as unknown as LookupFunction

// Proxy hacia el backend (tarea 6.3, ADR-54): el frontend pide /api/... y /media/...
// a su propio origen y Vite los reenvía a Django. Así funciona también desde otro
// equipo o un celular de la red local (para ellos, "localhost:8000" sería su propio
// equipo) y no hace falta CORS. En Docker el destino es el servicio "backend"
// (docker-compose.yml); con `npm run dev` fuera de Docker, el backend local.
const proxyBackend: ProxyOptions = {
  target: process.env.API_PROXY_TARGET ?? 'http://localhost:8000',
  // false: Django recibe el Host original (p. ej. localhost:5173) y arma con él
  // la URL absoluta de las fotos, que así también pasan por este proxy.
  changeOrigin: false,
  agent: new Agent({ lookup: lookupConMemoria }),
  // Backend detenido: 502 en vez del 500 genérico de Vite, para que la interfaz
  // diga "sin conexión con el servidor" (src/lib/api.ts).
  configure: (proxy) => {
    proxy.on('error', (_err, _req, res) => {
      if ('writeHead' in res && !res.headersSent) res.writeHead(502).end()
    })
  },
}

// https://vite.dev/config/
export default defineConfig({
  // react(): JSX/TSX y recarga en caliente (HMR).
  // tailwindcss(): genera solo las clases de Tailwind usadas en el código.
  plugins: [react(), tailwindcss()],
  server: {
    watch: {
      // Docker Desktop en Windows monta el código con 9p, que no emite eventos de
      // cambio (inotify): dentro del contenedor se revisan los archivos cada 300 ms.
      // Fuera de Docker (WATCH_POLLING sin definir) se usan los eventos nativos.
      usePolling: process.env.WATCH_POLLING === 'true',
      interval: 300,
    },
    proxy: { '/api': proxyBackend, '/media': proxyBackend },
  },
})
