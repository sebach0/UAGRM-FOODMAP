import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // react(): JSX/TSX y recarga en caliente (HMR).
  // tailwindcss(): genera solo las clases de Tailwind usadas en el código.
  plugins: [react(), tailwindcss()],
})
