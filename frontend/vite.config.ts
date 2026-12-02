import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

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
  },
})
