import { type APIRequestContext, expect, type Page, test } from '@playwright/test'
import {
  abrir,
  activarUbicacion,
  api,
  cerrarLeyenda,
  distancia,
  elegirZona,
  esMovil,
  establecimientos,
  evidencia,
  filasExplorar,
  herramienta,
  mapaQuieto,
  marcadores,
  metrosCuadrados,
  pestana,
  PUNTOS,
  rutaApi,
  trazos,
} from './apoyo'

// CU-05 — Seleccionar un establecimiento (M01, M02) y CU-06 — Consultar la
// ficha (M02).

interface Ficha {
  properties: {
    codigo: string
    nombre: string | null
    categoria_nombre: string
    zona_nombre: string
    referencia_ubicacion: string
    superficie_m2: number | null
    superficie_criterio: string
    horarios: { hora_apertura: string; hora_cierre: string }[]
    precios: { producto: string }[]
    fotografias: { url: string; tipo: string }[]
  }
}

const ficha = (request: APIRequestContext, codigo: string) => api<Ficha>(request, `/establecimientos/${codigo}/`).then((f) => f.properties)

async function fichas(request: APIRequestContext, consulta = '') {
  const codigos = (await establecimientos(request, consulta)).map((e) => e.codigo)
  return Promise.all(codigos.map((c) => ficha(request, c)))
}

const titulo = (page: Page) => page.locator('#panel-ficha h2')

// Elige un establecimiento desde la lista de Explorar por su nombre.
// Con `codigo`, entre varias filas con el mismo texto ("Sin nombre visible")
// prueba una por una hasta abrir la ficha de ese código.
async function elegirEnLista(page: Page, nombre: string, codigo?: string) {
  await pestana(page, 'Explorar')
  const filas = filasExplorar(page).filter({ hasText: nombre })
  const total = codigo ? await filas.count() : 1
  for (let i = 0; i < total; i++) {
    if (i > 0) await pestana(page, 'Explorar')
    await (codigo ? filas.nth(i) : filas).getByRole('button').click()
    await expect(page.getByRole('tab', { name: 'Ficha' })).toHaveAttribute('aria-selected', 'true')
    if (!codigo) return
    await expect(page.locator('#panel-ficha h2')).toBeVisible()
    if ((await page.locator('#panel-ficha').textContent())?.includes(codigo)) return
  }
}

test.describe('CU-05 Seleccionar un establecimiento', () => {
  test('CP-05.1 desde la lista: abre la ficha y resalta su marcador', async ({ page, request }) => {
    const e = await ficha(request, 'MOD-002')
    await abrir(page)
    await elegirEnLista(page, e.nombre!)
    await expect(titulo(page)).toHaveText(e.nombre!)
    const elegido = page.locator('.leaflet-marker-icon[aria-current="true"]')
    await expect(elegido).toHaveCount(1)
    await expect(elegido).toHaveAttribute('aria-label', new RegExp(`\\(${e.codigo}\\)$`))
    await evidencia(page, 'CP-05.1-elegido-desde-lista')
  })

  test('CP-05.2 desde el mapa: tocar el marcador abre la ficha', async ({ page, request }) => {
    const e = await ficha(request, 'MOD-007')
    await abrir(page)
    await cerrarLeyenda(page)
    await marcadores(page).and(page.locator(`[aria-label$="(${e.codigo})"]`)).click()
    if (esMovil()) {
      // En el celular la hoja se despliega sola al elegir en el mapa.
      await expect(page.locator('#panel-lateral > button[aria-expanded]')).toHaveAttribute('aria-expanded', 'true')
    }
    await expect(page.getByRole('tab', { name: 'Ficha' })).toHaveAttribute('aria-selected', 'true')
    await expect(titulo(page)).toHaveText(e.nombre!)
    await evidencia(page, 'CP-05.2-elegido-desde-mapa')
  })
})

test.describe('CU-06 Consultar la ficha', () => {
  test('CP-06.1 la ficha muestra los datos del levantamiento como los entrega la API', async ({ page, request }) => {
    // Un establecimiento con todos los datos: nombre, foto, horarios, precios y superficie.
    const todas = await fichas(request, '?zona=MOD')
    const e = todas.find((f) => f.nombre && f.fotografias.length && f.horarios.length && f.precios.length && f.superficie_m2)
    expect(e, 'algún establecimiento con todos los datos').toBeTruthy()

    await abrir(page)
    await elegirEnLista(page, e!.nombre!)
    const panel = page.locator('#panel-ficha')
    await expect(titulo(page)).toHaveText(e!.nombre!)
    await expect(panel).toContainText(e!.categoria_nombre)
    await expect(panel).toContainText(e!.codigo)
    // Fotografía: se carga y se abre completa en otra pestaña.
    const foto = panel.locator('figure img')
    await expect(foto).toBeVisible()
    await expect.poll(() => foto.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0), { message: 'la foto se carga' }).toBe(true)
    const enlace = panel.locator('figure a')
    await expect(enlace).toHaveAttribute('target', '_blank')
    const respuestaFoto = await request.get((await enlace.getAttribute('href'))!)
    expect(respuestaFoto.ok()).toBeTruthy()
    expect(respuestaFoto.headers()['content-type']).toMatch(/^image\//)
    // Horarios, precios y superficie.
    const horarios = herramienta(page, 'Horarios')
    for (const h of e!.horarios) await expect(horarios).toContainText(h.hora_apertura)
    const precios = herramienta(page, 'Precios referenciales')
    for (const p of e!.precios) await expect(precios).toContainText(p.producto)
    await expect(precios).toContainText('Pueden cambiar.')
    await expect(herramienta(page, 'Superficie')).toContainText(metrosCuadrados(e!.superficie_m2!))
    await evidencia(page, 'CP-06.1-ficha-completa')
  })

  test('CP-06.2 un dato no registrado se dice, no se inventa', async ({ page, request }) => {
    // Casos reales del levantamiento, buscados en la API (todas las zonas).
    const todas = await fichas(request)
    const sinNombre = todas.find((f) => f.nombre === null)
    const sinPrecios = todas.find((f) => f.precios.length === 0)
    const sinHorario = todas.find((f) => f.horarios.length === 0)
    test.info().annotations.push({
      type: 'datos reales',
      description: `sin nombre: ${sinNombre?.codigo ?? 'ninguno'}; sin precios: ${sinPrecios?.codigo ?? 'ninguno'}; sin horario: ${sinHorario?.codigo ?? 'ninguno'}`,
    })
    await abrir(page)
    await elegirZona(page, 'Todas')
    // La fila se ubica por su código de zona y nombre (o "Sin nombre visible").
    const abrirFicha = async (f: Ficha['properties']) => {
      await elegirEnLista(page, f.nombre ?? 'Sin nombre visible', f.codigo)
      await expect(page.locator('#panel-ficha')).toContainText(f.codigo)
    }
    if (sinNombre) {
      await abrirFicha(sinNombre)
      await expect(titulo(page)).toHaveText('Sin nombre visible')
    }
    if (sinPrecios) {
      await abrirFicha(sinPrecios)
      await expect(herramienta(page, 'Precios referenciales')).toContainText('No se registraron precios.')
    }
    if (sinHorario) {
      await abrirFicha(sinHorario)
      await expect(herramienta(page, 'Horarios')).toContainText('Horario sin datos.')
    }
    await evidencia(page, 'CP-06.2-dato-no-registrado')
  })

  test('CP-06.3 sin fotografía ni horario: lo dice (respuesta simulada)', async ({ page, request }) => {
    // Los 13 establecimientos tienen foto y horario: se simula una ficha sin
    // ellos vaciando solo esos campos de la respuesta real.
    const e = await ficha(request, 'MOD-002')
    await page.route(`**/api/establecimientos/${e.codigo}/`, async (ruta) => {
      const respuesta = await ruta.fetch()
      const json = await respuesta.json()
      json.properties.fotografias = []
      json.properties.horarios = []
      await ruta.fulfill({ response: respuesta, json })
    })
    await abrir(page)
    await elegirEnLista(page, e.nombre!)
    await expect(page.locator('#panel-ficha').getByText('Sin fotografía disponible')).toBeVisible()
    await expect(herramienta(page, 'Horarios')).toContainText('Horario sin datos.')
    await evidencia(page, 'CP-06.3-sin-foto-ni-horario')
  })

  test('CP-06.4 si la API falla, la ficha lo informa', async ({ page, request }) => {
    const e = await ficha(request, 'MOD-002')
    await page.route(`**/api/establecimientos/${e.codigo}/`, (ruta) => ruta.fulfill({ status: 503, body: '' }))
    await abrir(page)
    await elegirEnLista(page, e.nombre!)
    await expect(page.locator('#panel-ficha')).toContainText(`No se pudo cargar la ficha de ${e.codigo}: sin conexión con el servidor.`)
    await evidencia(page, 'CP-06.4-ficha-api-caida')
  })
})

// "Cómo llegar" (ADR-67): camino por los senderos desde la ubicación hasta el
// local de la ficha. La ubicación se simula en la entrada del MOD-006.
test.describe('CU-06 Cómo llegar desde la ficha', () => {
  test.use({ geolocation: PUNTOS.MOD_006, permissions: ['geolocation'] })

  async function comoLlegar(page: Page, codigo: string) {
    const e = await ficha(page.request, codigo)
    await abrir(page)
    await activarUbicacion(page)
    await elegirZona(page, 'Todas')
    await elegirEnLista(page, e.nombre ?? 'Sin nombre visible', codigo)
    await page.locator('#panel-ficha').getByRole('button', { name: 'Cómo llegar' }).click()
  }

  test('CP-06.5 traza el camino por los senderos con la distancia del servidor', async ({ page, request }) => {
    const r = await rutaApi(request, PUNTOS.MOD_006, 'MOD-008')
    expect(r.tipo).toBe('red')
    await comoLlegar(page, 'MOD-008')
    await expect(page.locator('#panel-ficha').getByRole('status')).toContainText(
      `${distancia(r.longitud_m)} caminando por los senderos. El camino está en el mapa.`,
    )
    await expect(trazos(page, 'ruta')).toHaveCount(3)
    await mapaQuieto(page)
    await evidencia(page, 'CP-06.5-como-llegar')
  })

  test('CP-06.6 sin camino por los senderos: lo dice y usa la línea recta', async ({ page, request }) => {
    // Ningún sendero de OSM cruza la Av. 26 de Febrero entre Módulos y Campus.
    const r = await rutaApi(request, PUNTOS.MOD_006, 'CAM-001')
    expect([r.tipo, r.motivo]).toEqual(['linea_recta', 'sin_camino'])
    await comoLlegar(page, 'CAM-001')
    await expect(page.locator('#panel-ficha').getByRole('status')).toContainText(
      `${distancia(r.distancia_recta_m)} en línea recta (sin camino por los senderos)`,
    )
    await expect(trazos(page, 'ruta')).toHaveCount(1)
  })
})
