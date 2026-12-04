import { expect, test } from '@playwright/test'
import { abrir, codigosEnMapa, elegirZona, establecimientos, evidencia, filasExplorar, mapaQuieto, marcadores, pestana } from './apoyo'

// CU-02 — Cambiar de zona universitaria (M03).

test.describe('CU-02 Cambiar de zona universitaria', () => {
  test('CP-02.1 cada zona muestra en el mapa y en la lista sus establecimientos, encuadrados', async ({ page, request }) => {
    await abrir(page)
    for (const [texto, consulta] of [
      ['Vallecitos', '?zona=VAL'],
      ['Todas', ''],
      ['Módulos', '?zona=MOD'],
    ] as const) {
      const esperados = (await establecimientos(request, consulta)).map((e) => e.codigo).sort()
      await elegirZona(page, texto)
      await mapaQuieto(page)
      await expect(marcadores(page)).toHaveCount(esperados.length)
      expect(await codigosEnMapa(page), `marcadores de ${texto}`).toEqual(esperados)
      // Encuadre: todos los marcadores dentro del mapa.
      const mapa = (await page.locator('.leaflet-container').boundingBox())!
      for (const caja of await marcadores(page).evaluateAll((els) => els.map((el) => el.getBoundingClientRect().toJSON()))) {
        expect(caja.left).toBeGreaterThanOrEqual(mapa.x)
        expect(caja.right).toBeLessThanOrEqual(mapa.x + mapa.width)
        expect(caja.top).toBeGreaterThanOrEqual(mapa.y)
        expect(caja.bottom).toBeLessThanOrEqual(mapa.y + mapa.height)
      }
      if (texto === 'Vallecitos') await evidencia(page, 'CP-02.1-zona-vallecitos')
      await pestana(page, 'Explorar')
      await expect(filasExplorar(page)).toHaveCount(esperados.length)
      await page.keyboard.press('Escape') // en el celular pliega la hoja
    }
  })

  test('CP-02.2 Campo no tiene establecimientos relevados y ofrece buscar en todas las zonas', async ({ page, request }) => {
    const campo = await establecimientos(request, '?zona=CAM')
    const todos = await establecimientos(request)
    expect(campo).toHaveLength(0)

    await abrir(page)
    await elegirZona(page, 'Campo')
    await expect(marcadores(page)).toHaveCount(0)
    await pestana(page, 'Explorar')
    const aviso = 'No hay establecimientos relevados en Campo Universitario.'
    await expect(page.locator('#panel-explorar').getByText(aviso)).toBeVisible()
    // El mapa repite el aviso, porque queda sin marcadores.
    await expect(page.locator('.leaflet-container').locator('..').getByRole('status').getByText(aviso)).toBeAttached()
    await evidencia(page, 'CP-02.2-campo-sin-establecimientos')
    await page.getByRole('button', { name: 'Buscar en todas las zonas' }).click()
    await expect(page.getByRole('radio', { name: 'Todas' })).toBeChecked()
    await expect(filasExplorar(page)).toHaveCount(todos.length)
  })
})
