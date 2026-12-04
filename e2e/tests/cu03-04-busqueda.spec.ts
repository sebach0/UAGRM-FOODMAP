import { expect, type Page, test } from '@playwright/test'
import { abrir, codigosEnMapa, establecimientos, evidencia, filasExplorar, marcadores, pestana } from './apoyo'

// CU-03 — Buscar un establecimiento y CU-04 — Filtrar por categoría (M04).

const buscador = (page: Page) => page.getByRole('searchbox', { name: 'Buscar establecimiento por nombre o referencia' })
const chip = (page: Page, texto: string) => page.locator('button[aria-pressed]', { hasText: texto })

test.describe('CU-03 Buscar un establecimiento', () => {
  test('CP-03.1 el texto filtra la lista y el mapa igual que la API', async ({ page, request }) => {
    const esperados = (await establecimientos(request, '?zona=MOD&q=busch')).map((e) => e.codigo).sort()
    expect(esperados.length).toBeGreaterThan(0)

    await abrir(page)
    await pestana(page, 'Explorar')
    await buscador(page).fill('busch')
    await expect(filasExplorar(page)).toHaveCount(esperados.length)
    await expect(marcadores(page)).toHaveCount(esperados.length)
    expect(await codigosEnMapa(page)).toEqual(esperados)
    await expect(page.locator('#panel-explorar [role="status"]')).toContainText(String(esperados.length))
    await evidencia(page, 'CP-03.1-busqueda-busch')
  })

  test('CP-03.2 sin coincidencias: mensaje y "Limpiar filtros" vuelve a mostrar todos', async ({ page, request }) => {
    const todos = await establecimientos(request, '?zona=MOD')
    expect(await establecimientos(request, '?zona=MOD&q=zzzz')).toHaveLength(0)

    await abrir(page)
    await pestana(page, 'Explorar')
    await buscador(page).fill('zzzz')
    await expect(page.locator('#panel-explorar').getByText('Ningún establecimiento coincide con la búsqueda y los filtros.')).toBeVisible()
    await expect(marcadores(page)).toHaveCount(0)
    await evidencia(page, 'CP-03.2-sin-coincidencias')
    await page.getByRole('button', { name: 'Limpiar filtros' }).click()
    await expect(buscador(page)).toHaveValue('')
    await expect(filasExplorar(page)).toHaveCount(todos.length)
  })

  test('CP-03.3 un establecimiento de otra zona se encuentra con "Buscar en todas las zonas"', async ({ page, request }) => {
    // "facultativo": nombre de un establecimiento de Vallecitos (según la API).
    expect(await establecimientos(request, '?zona=MOD&q=facultativo')).toHaveLength(0)
    const enTodas = await establecimientos(request, '?q=facultativo')
    expect(enTodas.length).toBeGreaterThan(0)

    await abrir(page)
    await pestana(page, 'Explorar')
    await buscador(page).fill('facultativo')
    await expect(page.locator('#panel-explorar').getByText('Ningún establecimiento coincide con la búsqueda y los filtros.')).toBeVisible()
    await page.getByRole('button', { name: 'Buscar en todas las zonas' }).click()
    await expect(page.getByRole('radio', { name: 'Todas' })).toBeChecked()
    await expect(filasExplorar(page)).toHaveCount(enTodas.length)
    await expect(filasExplorar(page).first()).toContainText(enTodas[0].nombre ?? 'Sin nombre visible')
  })
})

test.describe('CU-04 Filtrar por categoría', () => {
  test('CP-04.1 con solo "Cafetería" activa, la lista y el mapa coinciden con la API', async ({ page, request }) => {
    const esperados = (await establecimientos(request, '?zona=MOD&categoria=cafeteria')).map((e) => e.codigo).sort()
    expect(esperados.length).toBeGreaterThan(0)

    await abrir(page)
    await pestana(page, 'Explorar')
    for (const texto of ['Comedor', 'Restaurante', 'Kiosco']) {
      await chip(page, texto).click()
      await expect(chip(page, texto)).toHaveAttribute('aria-pressed', 'false')
    }
    await expect(chip(page, 'Cafetería')).toHaveAttribute('aria-pressed', 'true')
    await expect(filasExplorar(page)).toHaveCount(esperados.length)
    await expect(marcadores(page)).toHaveCount(esperados.length)
    expect(await codigosEnMapa(page)).toEqual(esperados)
    for (const fila of await filasExplorar(page).all()) await expect(fila).toContainText('Cafetería')
    await evidencia(page, 'CP-04.1-solo-cafeterias')
  })

  test('CP-04.2 con todas desactivadas avisa y "Limpiar filtros" las reactiva', async ({ page, request }) => {
    const todos = await establecimientos(request, '?zona=MOD')

    await abrir(page)
    await pestana(page, 'Explorar')
    for (const texto of ['Comedor', 'Cafetería', 'Restaurante', 'Kiosco']) await chip(page, texto).click()
    await expect(page.getByText('Todas las categorías están desactivadas.')).toBeVisible()
    await expect(marcadores(page)).toHaveCount(0)
    await page.getByRole('button', { name: 'Limpiar filtros' }).click()
    for (const texto of ['Comedor', 'Cafetería', 'Restaurante', 'Kiosco']) {
      await expect(chip(page, texto)).toHaveAttribute('aria-pressed', 'true')
    }
    await expect(filasExplorar(page)).toHaveCount(todos.length)
  })
})
