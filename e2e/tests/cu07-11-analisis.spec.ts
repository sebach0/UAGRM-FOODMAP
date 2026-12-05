import { expect, type Page, test } from '@playwright/test'
import os from 'node:os'
import {
  abrir,
  activarUbicacion,
  api,
  type Coleccion,
  desde,
  distancia,
  elegirZona,
  establecimientos,
  evidencia,
  filasExplorar,
  hectareas,
  herramienta,
  mapaQuieto,
  numero,
  porcentaje,
  type PropsEstablecimiento,
  PUNTOS,
  pestana,
  rutaApi,
  trazos,
} from './apoyo'

// CU-07 a CU-11 — Análisis espacial (M05). La ubicación se simula con la
// geolocalización del navegador en puntos tomados de la base (PUNTOS).

const estadoUbicacion = (page: Page) => herramienta(page, 'Tu ubicación').getByRole('status')
const masCercano = (page: Page) => herramienta(page, 'Establecimiento más cercano')
const radio = (page: Page) => herramienta(page, 'Búsqueda por radio')
const superficies = (page: Page) => herramienta(page, 'Superficies')
// El círculo del radio es el trazo punteado del pane (el otro trazo es el punto
// invisible que sostiene la etiqueta "Radio de 300 m").
const circuloRadio = (page: Page) => page.locator('.leaflet-radio-pane path[stroke-dasharray]')

const cercanos = (request: Parameters<typeof establecimientos>[0], consulta: string) =>
  api<Coleccion<PropsEstablecimiento>>(request, `/analisis/cercanos/?${consulta}`).then((c) => c.features.map((f) => f.properties))

// Abre la aplicación con la ubicación activa (permiso concedido en test.use).
async function conUbicacion(page: Page) {
  await abrir(page)
  await activarUbicacion(page)
  await mapaQuieto(page)
  await pestana(page, 'Análisis')
  await expect(estadoUbicacion(page)).toContainText('Activa')
}

test.describe('CU-07 Obtener mi ubicación', () => {
  test.describe('con permiso', () => {
    test.use({ geolocation: PUNTOS.MOD_006, permissions: ['geolocation'] })

    test('CP-07.1 muestra el punto, el círculo de precisión y el estado "Activa"', async ({ page }) => {
      await conUbicacion(page)
      await expect(estadoUbicacion(page)).toContainText('Activa · precisión ±15 m')
      await expect(trazos(page, 'ubicacion-punto')).toHaveCount(1)
      await expect(trazos(page, 'ubicacion-precision')).toHaveCount(1)
      await expect(herramienta(page, 'Tu ubicación').getByRole('button', { name: 'Actualizar mi ubicación' })).toBeEnabled()
      await evidencia(page, 'CP-07.1-ubicacion-activa')
    })
  })

  test.describe('con precisión baja', () => {
    test.use({ geolocation: { ...PUNTOS.MOD_006, accuracy: 20_000 }, permissions: ['geolocation'] })

    test('CP-07.3 avisa la precisión baja y las distancias llevan "≈"', async ({ page }) => {
      await conUbicacion(page)
      await expect(estadoUbicacion(page)).toContainText('Precisión baja: las distancias serán aproximadas.')
      await pestana(page, 'Explorar')
      const distancias = page.locator('#panel-explorar li [title^="Distancia"]')
      await expect(distancias.first()).toHaveText(/^≈ \d/)
      for (const texto of await distancias.allTextContents()) expect(texto).toMatch(/^≈ /)
      await evidencia(page, 'CP-07.3-precision-baja')
    })
  })

  test('CP-07.2 permiso denegado: aviso con cómo activarlo', async ({ page }) => {
    // Sin permiso concedido, el navegador de prueba lo deniega.
    await abrir(page)
    await activarUbicacion(page)
    await expect(page.getByRole('alert').filter({ hasText: 'Permiso de ubicación denegado.' })).toContainText(
      'Puedes activarlo desde el ícono a la izquierda de la dirección (configuración del sitio).',
    )
    await evidencia(page, 'CP-07.2-permiso-denegado')
  })

  test('CP-07.4 en una conexión sin HTTPS avisa que se necesita una conexión segura', async ({ page, request }) => {
    // La aplicación abierta por la IP de la red local (http://192.168…:5173), como
    // desde un celular: no es un contexto seguro y el navegador no da la ubicación.
    const candidatas = Object.values(os.networkInterfaces())
      .flat()
      .filter((i) => i && i.family === 'IPv4' && !i.internal)
      .map((i) => i!.address)
    let url: string | undefined
    for (const ip of candidatas) {
      const r = await request.get(`http://${ip}:5173/`, { timeout: 3_000 }).catch(() => null)
      if (r?.ok()) {
        url = `http://${ip}:5173/`
        break
      }
    }
    test.skip(!url, 'Ninguna IP de la red local sirve la aplicación.')
    // El aviso lo da el navegador antes de pedir nada a la API. Por esta dirección
    // la API responde 400 (DisallowedHost) si la IP no está en DJANGO_ALLOWED_HOSTS
    // del .env (.env.example explica cómo agregarla): no se espera a la API.
    await page.goto(url!)
    await expect(page.locator('.leaflet-container')).toBeVisible()
    expect(await page.evaluate(() => window.isSecureContext)).toBe(false)
    await activarUbicacion(page)
    await expect(page.getByRole('alert')).toContainText('El navegador solo permite la ubicación en una conexión segura (HTTPS).')
    await evidencia(page, 'CP-07.4-sin-https')
  })

  test('CP-07.5 sin señal: aviso y "Intentar de nuevo" (error simulado)', async ({ page }) => {
    // Se reemplaza la geolocalización del navegador por una que responde
    // "posición no disponible" (código 2), lo que pasa sin señal o sin GPS.
    await page.addInitScript(() => {
      const error = { code: 2, message: 'simulado', PERMISSION_DENIED: 1, POSITION_UNAVAILABLE: 2, TIMEOUT: 3 }
      Object.defineProperty(navigator, 'geolocation', {
        value: {
          getCurrentPosition: (_ok: unknown, fallo: (e: unknown) => void) => setTimeout(() => fallo(error), 100),
          watchPosition: () => 0,
          clearWatch: () => undefined,
        },
      })
    })
    await abrir(page)
    await pestana(page, 'Análisis')
    await herramienta(page, 'Tu ubicación').getByRole('button', { name: 'Activar mi ubicación' }).click()
    await expect(estadoUbicacion(page)).toContainText('No se pudo obtener tu ubicación. Intenta de nuevo.')
    await expect(herramienta(page, 'Tu ubicación').getByRole('button', { name: 'Intentar de nuevo' })).toBeVisible()
  })
})

test.describe('CU-08 Ver distancias y ordenar por cercanía', () => {
  test.use({ geolocation: PUNTOS.MOD_006, permissions: ['geolocation'] })

  test('CP-08.1 la lista se ordena por distancia y coincide con PostGIS; la ficha muestra la suya', async ({ page, request }) => {
    const esperados = await cercanos(request, `${desde(PUNTOS.MOD_006)}&zona=MOD`)

    await conUbicacion(page)
    await pestana(page, 'Explorar')
    await expect(filasExplorar(page)).toHaveCount(esperados.length)
    // Mientras llegan las distancias la columna muestra "…" y el orden es el
    // alfabético: se espera a que la primera fila tenga su distancia.
    await expect(filasExplorar(page).first()).toContainText(distancia(esperados[0].distancia_m!))
    const filas = await filasExplorar(page).allInnerTexts()
    esperados.forEach((e, i) => {
      expect(filas[i], `fila ${i + 1}`).toContain(e.nombre ?? 'Sin nombre visible')
      expect(filas[i], `fila ${i + 1}`).toContain(distancia(e.distancia_m!))
    })
    await evidencia(page, 'CP-08.1-lista-por-cercania')
    // Ficha del último de la lista: su distancia.
    const ultimo = esperados.at(-1)!
    await filasExplorar(page).nth(esperados.length - 1).getByRole('button').click()
    await expect(page.locator('#panel-ficha')).toContainText(`Distancia: ${distancia(ultimo.distancia_m!)}`)
  })
})

test.describe('CU-09 Encontrar el establecimiento más cercano', () => {
  test.describe('desde la entrada del MOD-006', () => {
    test.use({ geolocation: PUNTOS.MOD_006, permissions: ['geolocation'] })

    test('CP-09.1 la cafetería más cercana caminando: tarjeta, camino por los senderos y distancias del servidor', async ({ page, request }) => {
      const e = await api<{ properties: PropsEstablecimiento }>(
        request,
        `/analisis/mas-cercano/?${desde(PUNTOS.MOD_006)}&categoria=cafeteria`,
      ).then((f) => f.properties)
      const r = await rutaApi(request, PUNTOS.MOD_006, e.codigo)
      expect(r.tipo).toBe('red')
      expect(r.longitud_m).toBe(e.distancia_red_m) // la misma medida en las dos rutas de la API

      await conUbicacion(page)
      await masCercano(page).getByLabel('Categoría').selectOption('cafeteria')
      await masCercano(page).getByRole('button', { name: 'Buscar el más cercano' }).click()
      const tarjeta = masCercano(page).getByRole('status')
      await expect(tarjeta).toContainText(e.nombre ?? 'Sin nombre visible')
      await expect(tarjeta).toContainText(`${distancia(e.distancia_red_m!)} caminando`)
      await expect(tarjeta).toContainText(`${distancia(e.distancia_m!)} en línea recta`)
      // Acceso punteado, recorrido por los senderos y acceso final.
      await expect(trazos(page, 'ruta')).toHaveCount(3)
      await expect(page.locator('.leaflet-tooltip').filter({ hasText: 'caminando' })).toContainText(
        `${distancia(r.longitud_m)} caminando por los senderos`,
      )
      await mapaQuieto(page)
      await evidencia(page, 'CP-09.1-cafeteria-mas-cercana')
      await masCercano(page).getByRole('button', { name: 'Ver ficha' }).click()
      await expect(page.locator('#panel-ficha')).toContainText(e.codigo)
    })

    test('CP-09.2 una categoría sin locales: "No hay kioscos o snacks relevados." (respuesta simulada)', async ({ page }) => {
      // Desde la carga de los kioscos (2026-12-04) todas las categorías tienen
      // locales: se simula el 404 que la API devuelve cuando ninguno cumple.
      await page.route(/\/api\/analisis\/mas-cercano\//, (ruta) =>
        ruta.fulfill({ status: 404, json: { detail: 'Ningún establecimiento cumple los filtros.' } }),
      )
      await conUbicacion(page)
      await masCercano(page).getByLabel('Categoría').selectOption('kiosco')
      await masCercano(page).getByRole('button', { name: 'Buscar el más cercano' }).click()
      await expect(masCercano(page)).toContainText('No hay kioscos o snacks relevados.')
    })

    test('CP-09.5 el kiosco más cercano caminando: tarjeta y camino por los senderos', async ({ page, request }) => {
      const e = await api<{ properties: PropsEstablecimiento }>(
        request,
        `/analisis/mas-cercano/?${desde(PUNTOS.MOD_006)}&categoria=kiosco`,
      ).then((f) => f.properties)
      expect(e.categoria).toBe('kiosco')

      await conUbicacion(page)
      await masCercano(page).getByLabel('Categoría').selectOption('kiosco')
      await masCercano(page).getByRole('button', { name: 'Buscar el más cercano' }).click()
      const tarjeta = masCercano(page).getByRole('status')
      await expect(tarjeta).toContainText(e.nombre ?? 'Sin nombre visible')
      await expect(tarjeta).toContainText(`${distancia(e.distancia_red_m!)} caminando`)
      await expect(trazos(page, 'ruta')).toHaveCount(3)
      await mapaQuieto(page)
      await evidencia(page, 'CP-09.5-kiosco-mas-cercano')
      await masCercano(page).getByRole('button', { name: 'Ver ficha' }).click()
      await expect(page.locator('#panel-ficha')).toContainText(e.codigo)
    })
  })

  test.describe('desde la entrada del VAL-001', () => {
    test.use({ geolocation: PUNTOS.VAL_001, permissions: ['geolocation'] })

    test('CP-09.4 el resultado de otra zona cambia el selector y se encuadra', async ({ page, request }) => {
      const e = await api<{ properties: PropsEstablecimiento }>(
        request,
        `/analisis/mas-cercano/?${desde(PUNTOS.VAL_001)}&categoria=restaurante`,
      ).then((f) => f.properties)
      expect(e.zona).not.toBe('VAL')
      expect(e.distancia_red_m).toBeNull() // ningún sendero une Vallecitos con los otros predios

      await abrir(page)
      await elegirZona(page, 'Vallecitos')
      await activarUbicacion(page)
      await pestana(page, 'Análisis')
      await expect(estadoUbicacion(page)).toContainText('Activa')
      await masCercano(page).getByLabel('Categoría').selectOption('restaurante')
      await masCercano(page).getByRole('button', { name: 'Buscar el más cercano' }).click()
      await expect(masCercano(page).getByRole('status')).toContainText(
        `${distancia(e.distancia_m!)} en línea recta (sin camino por los senderos)`,
      )
      await expect(trazos(page, 'ruta')).toHaveCount(1) // una sola línea punteada
      await expect(page.getByRole('radio', { name: e.zona === 'MOD' ? 'Módulos' : 'Campus' })).toBeChecked()
      await mapaQuieto(page)
      // Encuadre: el punto de la ubicación y el marcador elegido a la vista.
      const mapa = (await page.locator('.leaflet-container').boundingBox())!
      for (const elemento of [trazos(page, 'ubicacion-punto'), page.locator('.leaflet-marker-icon[aria-current="true"]')]) {
        const caja = (await elemento.boundingBox())!
        expect(caja.x).toBeGreaterThanOrEqual(mapa.x)
        expect(caja.x + caja.width).toBeLessThanOrEqual(mapa.x + mapa.width)
        expect(caja.y).toBeGreaterThanOrEqual(mapa.y)
        expect(caja.y + caja.height).toBeLessThanOrEqual(mapa.y + mapa.height)
      }
      await evidencia(page, 'CP-09.4-mas-cercano-otra-zona')
    })
  })

  test('CP-09.3 sin ubicación las herramientas están desactivadas', async ({ page }) => {
    await abrir(page)
    await pestana(page, 'Análisis')
    await expect(masCercano(page).getByRole('button', { name: 'Buscar el más cercano' })).toBeDisabled()
    await expect(radio(page).getByRole('button', { name: 'Buscar dentro del radio' })).toBeDisabled()
    await expect(masCercano(page)).toContainText('Activa tu ubicación arriba para usar esta herramienta.')
    await expect(radio(page)).toContainText('Activa tu ubicación arriba para usar esta herramienta.')
  })
})

test.describe('CU-10 Buscar establecimientos dentro de un radio', () => {
  test.describe('desde la entrada del MOD-006', () => {
    test.use({ geolocation: PUNTOS.MOD_006, permissions: ['geolocation'] })

    test('CP-10.1 300 m: círculo, resultados de ST_DWithin y fila que abre la ficha; "Quitar" los borra', async ({ page, request }) => {
      const esperados = await cercanos(request, `${desde(PUNTOS.MOD_006)}&radio=300`)

      await conUbicacion(page)
      await radio(page).getByRole('slider').fill('300')
      await expect(radio(page).locator('output')).toHaveText('300 m')
      await radio(page).getByRole('button', { name: 'Buscar dentro del radio' }).click()
      await expect(radio(page)).toContainText(`${esperados.length} resultados a menos de 300 m`)
      const filas = radio(page).getByRole('status').locator('li')
      await expect(filas).toHaveCount(esperados.length)
      const textos = await filas.allInnerTexts()
      esperados.forEach((e, i) => {
        expect(textos[i]).toContain(e.codigo)
        expect(textos[i]).toContain(distancia(e.distancia_m!))
      })
      await expect(circuloRadio(page)).toHaveCount(1)
      await expect(page.locator('.leaflet-tooltip').filter({ hasText: 'Radio de 300 m' })).toBeVisible()
      await mapaQuieto(page)
      await evidencia(page, 'CP-10.1-radio-300')

      await radio(page).getByRole('button', { name: 'Quitar' }).click()
      await expect(circuloRadio(page)).toHaveCount(0)
      await expect(filas).toHaveCount(0)

      await radio(page).getByRole('button', { name: 'Buscar dentro del radio' }).click()
      await filas.last().getByRole('button').click()
      await expect(page.locator('#panel-ficha')).toContainText(esperados.at(-1)!.codigo)
    })

    test('CP-10.3 avisa cuántos resultados ocultan los filtros de Explorar', async ({ page, request }) => {
      const enRadio = (await cercanos(request, `${desde(PUNTOS.MOD_006)}&radio=300`)).map((e) => e.codigo)
      const visibles = new Set((await establecimientos(request, '?zona=MOD&q=busch')).map((e) => e.codigo))
      const ocultos = enRadio.filter((c) => !visibles.has(c)).length
      expect(ocultos).toBeGreaterThan(1)

      await conUbicacion(page)
      await pestana(page, 'Explorar')
      await page.getByRole('searchbox').fill('busch')
      await expect(filasExplorar(page)).toHaveCount(visibles.size)
      await pestana(page, 'Análisis')
      await radio(page).getByRole('button', { name: 'Buscar dentro del radio' }).click()
      await expect(radio(page)).toContainText(`${ocultos} están ocultos en el mapa por los filtros de Explorar.`)
      await evidencia(page, 'CP-10.3-ocultos-por-filtros')
    })
  })

  test.describe('desde la entrada del VAL-001', () => {
    test.use({ geolocation: PUNTOS.VAL_001, permissions: ['geolocation'] })

    test('CP-10.2 ninguno dentro del radio: mensaje', async ({ page, request }) => {
      expect(await cercanos(request, `${desde(PUNTOS.VAL_001)}&radio=50&categoria=restaurante`)).toHaveLength(0)
      await abrir(page)
      await elegirZona(page, 'Vallecitos')
      await activarUbicacion(page)
      await pestana(page, 'Análisis')
      await expect(estadoUbicacion(page)).toContainText('Activa')
      await radio(page).getByRole('slider').fill('50')
      await radio(page).getByLabel('Categoría').selectOption('restaurante')
      await radio(page).getByRole('button', { name: 'Buscar dentro del radio' }).click()
      await expect(radio(page)).toContainText('Ningún establecimiento a menos de 50 m · Restaurante o pensión.')
      await expect(circuloRadio(page)).toHaveCount(1)
    })
  })
})

test.describe('CU-11 Consultar la tabla de superficies', () => {
  interface FilaApi {
    zona: 'MOD' | 'CAM' | 'VAL'
    area_predio_m2: number
    establecimientos: number
    con_superficie: number
    superficie_establecimientos_m2: number
  }
  const NOMBRE = { MOD: 'Módulos', CAM: 'Campus', VAL: 'Vallecitos' } as const
  const filaZona = (page: Page, zona: keyof typeof NOMBRE) =>
    superficies(page).locator('tbody > tr:not([id])').filter({ hasText: NOMBRE[zona] })

  test('CP-11.1 la tabla muestra lo que calcula PostGIS, con el total y la zona elegida resaltada', async ({ page, request }) => {
    const filas = await api<FilaApi[]>(request, '/analisis/superficies/')

    await abrir(page)
    await pestana(page, 'Análisis')
    for (const f of filas) {
      const fila = filaZona(page, f.zona)
      await expect(fila).toContainText(numero(f.area_predio_m2))
      await expect(fila).toContainText(hectareas(f.area_predio_m2))
      if (f.establecimientos > 0) {
        await expect(fila).toContainText(`${f.con_superficie} de ${f.establecimientos} con superficie`)
        await expect(fila).toContainText(numero(f.superficie_establecimientos_m2))
        await expect(fila).toContainText(porcentaje(f.superficie_establecimientos_m2, f.area_predio_m2))
      } else {
        // Flujo A1: zona sin establecimientos.
        await expect(fila).toContainText('Sin establecimientos relevados')
        await expect(fila.getByRole('button')).toHaveCount(0)
      }
    }
    const predio = filas.reduce((s, f) => s + f.area_predio_m2, 0)
    const ocupada = filas.reduce((s, f) => s + f.superficie_establecimientos_m2, 0)
    const total = superficies(page).locator('tfoot tr')
    await expect(total).toContainText(numero(predio))
    await expect(total).toContainText(numero(ocupada))
    await expect(total).toContainText(porcentaje(ocupada, predio))
    await expect(filaZona(page, 'MOD')).toHaveClass(/bg-emerald-50/)
    await superficies(page).scrollIntoViewIfNeeded()
    await evidencia(page, 'CP-11.1-tabla-superficies')
  })

  test('CP-11.2 el detalle de Módulos ordena por área, marca los estimados y abre la ficha', async ({ page, request }) => {
    const sups = await api<Coleccion<{ codigo: string; area_m2: number; criterio: string }>>(request, '/superficies/?zona=MOD')
    const ordenadas = sups.features.map((f) => f.properties).sort((a, b) => b.area_m2 - a.area_m2)
    const estimadas = ordenadas.filter((s) => !s.criterio.toLowerCase().startsWith('contorno de techo visible')).length

    await abrir(page)
    await pestana(page, 'Análisis')
    await filaZona(page, 'MOD').getByRole('button', { name: 'Módulos' }).click()
    const filas = page.locator('#superficies-MOD li')
    await expect(filas).toHaveCount((await establecimientos(request, '?zona=MOD')).length)
    const textos = await filas.allInnerTexts()
    ordenadas.forEach((s, i) => {
      expect(textos[i]).toContain(s.codigo)
      expect(textos[i]).toContain(`${numero(s.area_m2)} m²`)
    })
    expect(textos.filter((t) => t.includes('estimado')).length).toBe(estimadas)
    await expect(page.locator('#superficies-MOD')).toContainText(`${estimadas} contornos estimados`)
    await page.locator('#superficies-MOD').scrollIntoViewIfNeeded()
    await evidencia(page, 'CP-11.2-detalle-modulos')
    await filas.first().getByRole('button').click()
    await expect(page.locator('#panel-ficha')).toContainText(ordenadas[0].codigo)
    await expect(page.locator('#panel-ficha')).toContainText(`${numero(ordenadas[0].area_m2)} m²`)
  })

  test('CP-11.3 si la API falla, la tabla lo informa', async ({ page }) => {
    await page.route('**/api/analisis/superficies/', (ruta) => ruta.fulfill({ status: 503, body: '' }))
    await abrir(page)
    await pestana(page, 'Análisis')
    await expect(superficies(page)).toContainText('No se pudieron obtener las superficies: sin conexión con el servidor.')
  })
})
