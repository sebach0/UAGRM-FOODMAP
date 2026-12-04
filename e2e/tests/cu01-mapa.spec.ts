import { expect, test } from '@playwright/test'
import {
  abrir,
  abrirLeyenda,
  api,
  casillaCapa,
  type Coleccion,
  conteoCapa,
  esMovil,
  establecimientos,
  evidencia,
  mapaQuieto,
  marcadores,
  metrosCuadrados,
  trazos,
} from './apoyo'

// CU-01 — Explorar el mapa y sus capas (M01).

test.describe('CU-01 Explorar el mapa y sus capas', () => {
  test('CP-01.1 el mapa carga las cuatro capas y la leyenda cuenta lo mismo que la API', async ({ page, request }) => {
    const ests = await establecimientos(request, '?zona=MOD')
    const sups = await api<Coleccion<unknown>>(request, '/superficies/?zona=MOD')
    const sends = await api<Coleccion<unknown>>(request, '/senderos/?zona=MOD')
    const zonas = await api<Coleccion<unknown>>(request, '/zonas/')

    await abrir(page)
    // Zona inicial: Módulos.
    await expect(page.getByRole('radio', { name: 'Módulos' })).toBeChecked()
    await expect(marcadores(page)).toHaveCount(ests.length)
    await expect(trazos(page, 'superficies')).toHaveCount(sups.features.length)
    await abrirLeyenda(page)
    expect(await conteoCapa(page, 'Establecimientos')).toBe(ests.length)
    expect(await conteoCapa(page, 'Superficies')).toBe(sups.features.length)
    expect(await conteoCapa(page, 'Senderos')).toBe(sends.features.length)
    expect(await conteoCapa(page, 'Zonas')).toBe(zonas.features.length)
    // Mapa base de OpenStreetMap y escala gráfica.
    await expect(page.locator('.leaflet-tile-loaded').first()).toBeVisible()
    await expect(page.locator('.leaflet-control-scale')).toBeVisible()
    await evidencia(page, 'CP-01.1-mapa-inicial')
  })

  test('CP-01.2 la leyenda activa y desactiva cada capa', async ({ page, request }) => {
    const ests = await establecimientos(request, '?zona=MOD')
    await abrir(page)
    await abrirLeyenda(page)

    await casillaCapa(page, 'Establecimientos').uncheck()
    await expect(marcadores(page)).toHaveCount(0)
    await casillaCapa(page, 'Establecimientos').check()
    await expect(marcadores(page)).toHaveCount(ests.length)

    for (const [titulo, pane] of [
      ['Superficies', 'superficies'],
      ['Senderos', 'senderos'],
      ['Zonas', 'zonas'],
    ] as const) {
      // Los senderos (~150 KB) pueden llegar después que los marcadores.
      await expect.poll(() => trazos(page, pane).count(), { message: `${titulo} dibujados` }).toBeGreaterThan(0)
      const antes = await trazos(page, pane).count()
      await casillaCapa(page, titulo).uncheck()
      await expect(trazos(page, pane)).toHaveCount(0)
      await casillaCapa(page, titulo).check()
      await expect(trazos(page, pane)).toHaveCount(antes)
    }
  })

  test('CP-01.3 el tooltip de una superficie muestra el área calculada por PostGIS', async ({ page, request }) => {
    test.skip(esMovil(), 'En pantallas táctiles no hay "pasar el cursor": tocar una superficie abre la ficha (CP-05.2).')
    const sups = await api<Coleccion<{ codigo: string; area_m2: number }>>(request, '/superficies/?zona=MOD')
    const mayor = sups.features.map((f) => f.properties).sort((a, b) => b.area_m2 - a.area_m2)[0]

    await abrir(page)
    // Con la zona completa a la vista las superficies miden pocos píxeles y su
    // marcador las tapa: como haría el visitante, se acerca el mapa con la rueda
    // sobre la superficie más grande y luego se pasa el cursor por su interior.
    const cajaMayor = async () => {
      const cajas = await trazos(page, 'superficies').evaluateAll((els) =>
        els.map((el) => {
          const r = el.getBoundingClientRect()
          return { x: r.x, y: r.y, w: r.width, h: r.height }
        }),
      )
      return cajas.sort((a, b) => b.w * b.h - a.w * a.h)[0]
    }
    let caja = await cajaMayor()
    await page.mouse.move(caja.x + caja.w / 2, caja.y + caja.h / 2)
    for (let i = 0; i < 4; i++) {
      await page.mouse.wheel(0, -400)
      await mapaQuieto(page)
    }
    caja = await cajaMayor()
    expect(caja.w, 'la superficie se ve grande tras acercar').toBeGreaterThan(80)
    const tooltip = page.locator('.leaflet-tooltip').filter({ hasText: 'Superficie:' })
    // Puntos del interior lejos del centro, donde está el marcador.
    for (const [fx, fy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75], [0.5, 0.2], [0.5, 0.8]]) {
      await page.mouse.move(caja.x + caja.w * fx, caja.y + caja.h * fy)
      if (await tooltip.isVisible()) break
    }
    await expect(tooltip).toContainText(`(${mayor.codigo})`)
    await expect(tooltip).toContainText(`Superficie: ${metrosCuadrados(mayor.area_m2)}`)
    await evidencia(page, 'CP-01.3-tooltip-superficie')
  })

  test('CP-01.4 sin API: aviso en el encabezado y en el mapa; el mapa base sigue visible', async ({ page }) => {
    // Simula la API caída: toda petición a /api/ responde 503.
    await page.route('**/api/**', (ruta) => ruta.fulfill({ status: 503, body: '' }))
    await page.goto('/')
    // En el celular el indicador del encabezado está oculto: avisa el mapa.
    if (esMovil()) await expect(page.getByText('API sin conexión')).toBeAttached()
    else await expect(page.getByText('API sin conexión')).toBeVisible()
    await expect(page.getByRole('alert').filter({ hasText: 'No se pudo cargar:' })).toBeVisible()
    await expect(page.locator('.leaflet-tile-loaded').first()).toBeVisible()
    await expect(marcadores(page)).toHaveCount(0)
    await evidencia(page, 'CP-01.4-api-caida')
  })
})
