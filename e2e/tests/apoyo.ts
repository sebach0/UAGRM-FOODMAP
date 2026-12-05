import { type APIRequestContext, expect, type Locator, type Page, test } from '@playwright/test'
import path from 'node:path'

// Auxiliares de las pruebas funcionales (tarea 8.1).

// --- Puntos de prueba -------------------------------------------------------
// Tomados de la base (tarea 7.3), no inventados: la entrada del MOD-006 y la del
// VAL-001. Precisión de 15 m, como un GPS de celular al aire libre.
export const PUNTOS = {
  MOD_006: { latitude: -17.776162, longitude: -63.194456, accuracy: 15 },
  VAL_001: { latitude: -17.698906, longitude: -63.148188, accuracy: 15 },
} as const

export const esMovil = () => test.info().project.name === 'movil'

// --- API: de aquí salen los resultados esperados ----------------------------

export interface PropsEstablecimiento {
  codigo: string
  nombre: string | null
  categoria: 'comedor' | 'cafeteria' | 'restaurante' | 'kiosco'
  zona: 'MOD' | 'CAM' | 'VAL'
  distancia_m?: number
  distancia_red_m?: number | null // más cercano: caminando por los senderos (ADR-67)
}

// Camino por los senderos (/api/analisis/ruta/, ADR-67).
export interface PropsRuta {
  codigo: string
  tipo: 'red' | 'directo' | 'linea_recta'
  motivo: string | null
  longitud_m: number
  distancia_recta_m: number
}

export interface Coleccion<P> {
  type: 'FeatureCollection'
  features: { properties: P }[]
}

export async function api<T>(request: APIRequestContext, ruta: string): Promise<T> {
  const respuesta = await request.get(`/api${ruta}`)
  expect(respuesta.ok(), `GET /api${ruta}`).toBeTruthy()
  return (await respuesta.json()) as T
}

export const establecimientos = (request: APIRequestContext, consulta = '') =>
  api<Coleccion<PropsEstablecimiento>>(request, `/establecimientos/${consulta}`).then((c) => c.features.map((f) => f.properties))

export const desde = (punto: { latitude: number; longitude: number }) => `lat=${punto.latitude}&lon=${punto.longitude}`

export const rutaApi = (request: APIRequestContext, punto: { latitude: number; longitude: number }, codigo: string) =>
  api<{ properties: PropsRuta }>(request, `/analisis/ruta/?${desde(punto)}&codigo=${codigo}`).then((f) => f.properties)

// --- Formatos de la interfaz (lib/formato.ts del frontend) -----------------
// Se repiten aquí para comparar el texto que se ve con el valor de la API.

const unDecimal = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 1 })
const fijoUnDecimal = new Intl.NumberFormat('es-BO', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
const dosDecimales = new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

export const numero = (valor: number) => unDecimal.format(valor)
export const metrosCuadrados = (valor: number) => `${numero(valor)} m²`
export const hectareas = (m2: number) => `${fijoUnDecimal.format(m2 / 10_000)} ha`
export const porcentaje = (parte: number, total: number) => `${dosDecimales.format((parte / total) * 100)} %`
export function distancia(valor: number, aproximada = false): string {
  const enteros = Math.round(valor)
  const texto = enteros < 1000 ? `${enteros} m` : `${fijoUnDecimal.format(valor / 1000)} km`
  return aproximada ? `≈ ${texto}` : texto
}

// --- Evidencias --------------------------------------------------------------

// Captura de pantalla en docs/tests/evidencias/8.1/<escritorio|movil>/<nombre>.jpg.
// JPEG y, en el celular, a tamaño CSS (390×844): un PNG del mapa pesa ~10 veces más
// y las evidencias se versionan en el repositorio.
export async function evidencia(page: Page, nombre: string) {
  const info = test.info()
  const ruta = path.join(info.project.testDir, '..', '..', 'docs', 'tests', 'evidencias', '8.1', info.project.name, `${nombre}.jpg`)
  await page.screenshot({ path: ruta, type: 'jpeg', quality: 75, scale: 'css' })
}

// --- Navegación ---------------------------------------------------------------

// Abre la aplicación y espera a que la API y los marcadores estén listos y a que
// termine el encuadre inicial. En el celular el indicador de la API está oculto
// (el encabezado es angosto): basta con que exista.
export async function abrir(page: Page, ruta = '/') {
  await page.goto(ruta)
  await expect(page.getByText(/API conectada/)).toBeAttached()
  await expect(marcadores(page).first()).toBeVisible()
  await mapaQuieto(page)
}

// Espera a que el mapa deje de moverse (encuadres animados): la posición del
// panel del mapa y el zoom no cambian entre dos lecturas seguidas.
export async function mapaQuieto(page: Page) {
  const estado = () =>
    page.locator('.leaflet-map-pane').evaluate((el) => {
      const contenedor = el.closest('.leaflet-container')
      return `${getComputedStyle(el).transform}|${contenedor?.classList.contains('leaflet-zoom-anim')}|${el.querySelector('.leaflet-tile-container')?.getAttribute('style') ?? ''}`
    })
  let anterior = ''
  await expect
    .poll(
      async () => {
        const actual = await estado()
        const quieto = actual === anterior && !actual.includes('|true|')
        anterior = actual
        return quieto
      },
      { intervals: [400], timeout: 15_000 },
    )
    .toBe(true)
}

export const marcadores = (page: Page) => page.locator('.leaflet-marker-icon')
export const trazos = (page: Page, pane: string) => page.locator(`.leaflet-${pane}-pane path`)

// Códigos de los marcadores dibujados (su aria-label termina en "(MOD-002)").
export async function codigosEnMapa(page: Page): Promise<string[]> {
  const etiquetas = await marcadores(page).evaluateAll((els) => els.map((el) => el.getAttribute('aria-label') ?? ''))
  return etiquetas.map((e) => /\(([A-Z]{3}-\d{3})\)$/.exec(e)?.[1] ?? e).sort()
}

// Selector de zona del encabezado (botones de radio con la etiqueta visible).
export async function elegirZona(page: Page, texto: 'Todas' | 'Módulos' | 'Campus' | 'Vallecitos') {
  await page.locator('label', { has: page.locator('input[name="zona"]') }).filter({ hasText: new RegExp(`^${texto}$`) }).click()
  await expect(page.getByRole('radio', { name: texto })).toBeChecked()
}

// En el celular el panel es una hoja inferior plegada: se abre antes de usarlo.
export async function abrirPanel(page: Page) {
  if (!esMovil()) return
  const barra = page.locator('#panel-lateral > button[aria-expanded]')
  if ((await barra.getAttribute('aria-expanded')) === 'false') await barra.click()
  await expect(barra).toHaveAttribute('aria-expanded', 'true')
}

export async function pestana(page: Page, nombre: 'Explorar' | 'Ficha' | 'Análisis') {
  await abrirPanel(page)
  const tab = page.getByRole('tab', { name: nombre })
  await tab.click()
  await expect(tab).toHaveAttribute('aria-selected', 'true')
}

export const filasExplorar = (page: Page) => page.locator('#panel-explorar li')

// Herramienta de Análisis por su título ("Búsqueda por radio", "Superficies"…).
export const herramienta = (page: Page, titulo: string): Locator =>
  page.locator('section').filter({ has: page.getByRole('heading', { name: titulo, exact: true }) })

// --- Leyenda --------------------------------------------------------------------

export async function abrirLeyenda(page: Page) {
  const boton = page.getByRole('button', { name: 'Leyenda y capas' })
  if ((await boton.getAttribute('aria-expanded')) === 'false') await boton.click()
  await expect(boton).toHaveAttribute('aria-expanded', 'true')
}

export async function cerrarLeyenda(page: Page) {
  const boton = page.getByRole('button', { name: 'Leyenda y capas' })
  if ((await boton.getAttribute('aria-expanded')) === 'true') await boton.click()
}

export const casillaCapa = (page: Page, titulo: string) => page.getByRole('checkbox', { name: new RegExp(`^${titulo}`) })

// Cantidad que la leyenda muestra entre paréntesis: "Establecimientos (11)".
export async function conteoCapa(page: Page, titulo: string): Promise<number> {
  const etiqueta = page.locator('label').filter({ has: casillaCapa(page, titulo) })
  await expect(etiqueta).toHaveText(/\(\d+\)/)
  return Number(/\((\d+)\)/.exec((await etiqueta.textContent()) ?? '')?.[1])
}

// --- Ubicación ---------------------------------------------------------------

export async function activarUbicacion(page: Page) {
  await page.getByRole('button', { name: 'Mostrar mi ubicación' }).click()
}
