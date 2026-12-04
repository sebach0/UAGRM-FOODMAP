import { defineConfig } from '@playwright/test'

// Pruebas funcionales de los casos de uso CU-01 a CU-11 (tarea 8.1, ADR-63).
//
// Se ejecutan desde Windows, en la PC de escritorio, contra la aplicación que
// sirven los contenedores (docker compose up -d): frontend en localhost:5173 y,
// a través de su proxy, la API con los datos reales del levantamiento.
//
// Usan el Chrome instalado en el equipo (channel: 'chrome'): Playwright no
// descarga navegadores. Cada prueba corre en dos tamaños, porque la aplicación
// es responsiva: escritorio (panel lateral) y celular (hoja inferior, táctil).
//
// Los resultados esperados se obtienen de la API (PostGIS) dentro de cada prueba,
// no se escriben a mano; las capturas de evidencia van a docs/tests/evidencias/.

export default defineConfig({
  testDir: './tests',
  // El servidor de desarrollo de Vite compila los módulos al primer pedido: con
  // pocas pruebas a la vez no se satura.
  workers: 2,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: process.env.URL_APP ?? 'http://localhost:5173',
    channel: 'chrome',
    locale: 'es-BO',
    timezoneId: 'America/La_Paz',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'escritorio',
      use: { viewport: { width: 1280, height: 800 } },
    },
    {
      name: 'movil',
      use: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
    },
  ],
})
