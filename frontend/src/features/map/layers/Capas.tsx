import type { Feature, Geometry, Point } from 'geojson'
import { divIcon, type LatLng, type Layer, type LeafletKeyboardEvent, marker, type PathOptions, type TooltipOptions } from 'leaflet'
import { GeoJSON, Pane } from 'react-leaflet'
import { metros, metrosCuadrados } from '../../../lib/formato'
import {
  ESTILO_SENDERO,
  ESTILO_ZONA,
  estiloDeCategoria,
  contornoDe,
  estiloSuperficie,
  GROSOR_SUPERFICIE_ELEGIDA,
  MARCADOR_PX,
  TRAZOS_ICONO,
} from '../symbology'
import type { CategoriaCodigo } from '../symbology'
import type { ZonaSeleccion } from '../mapConfig'
import type { EstablecimientoProps, Establecimientos, SenderoProps, Senderos, SuperficieProps, Superficies, ZonaProps, Zonas } from './tipos'

// Capas del mapa. La simbología está en symbology.ts (diseño de la tarea 6.1;
// capas reales desde la 6.2). Interacción (tarea 6.4): tooltip en las cuatro
// capas, clic en un establecimiento o en su superficie que abre la ficha, y
// resaltado del elegido.
//
// Orden de dibujo: cada capa va en su propio "pane" (un contenedor de Leaflet
// con z-index fijo). Así, apagar y volver a prender una capa no la deja encima
// de las demás. Leaflet usa 400 para overlayPane y 600 para los marcadores.
const Z_INDEX = { zonas: 410, senderos: 420, superficies: 430 } as const

// Atribuciones por capa: Leaflet las agrega al control de atribución cuando la
// capa está en el mapa y las quita cuando se apaga.
const ATRIBUCION_SUPERFICIES = 'Superficies: trazadas sobre Esri World Imagery'
const ATRIBUCION_OSM_DATOS = 'Zonas y senderos: OSM (ODbL)'

// `filtro` identifica el subconjunto de datos (la zona elegida, tarea 6.5; en
// marcadores y superficies, además los códigos que se dibujan: firma() en
// MapView) y el elegido (6.4). GeoJSON de react-leaflet no redibuja si cambian los datos ni las
// funciones de estilo: se usa como key del GeoJSON para recrearlo. La key va en
// el GeoJSON y no en el Pane, porque React crea el componente nuevo antes de
// quitar el viejo y Leaflet no admite dos panes con el mismo nombre.

const SIN_NOMBRE = 'Sin nombre visible'

// Contenido del tooltip como nodos de texto (textContent), no como HTML: los
// nombres vienen de la base y así no se interpretan como código.
function contenidoTooltip(titulo: string, ...lineas: string[]): HTMLElement {
  const caja = document.createElement('div')
  const fuerte = document.createElement('strong')
  fuerte.textContent = titulo
  caja.append(fuerte)
  for (const linea of lineas) {
    const fila = document.createElement('div')
    fila.textContent = linea
    caja.append(fila)
  }
  return caja
}

// Líneas y polígonos: el tooltip sigue al cursor (sticky); en pantallas táctiles
// Leaflet lo abre al tocar.
const TOOLTIP_TRAZO: TooltipOptions = { sticky: true, direction: 'top', offset: [0, -8] }

// Zonas: se dibujan las tres siempre (contexto). La elegida en el selector va
// con el contorno más grueso y las demás atenuadas (tarea 6.5). No tienen
// relleno: el tooltip (nombre y área) aparece al pasar por el contorno.
export function CapaZonas({ datos, seleccion }: { datos: Zonas; seleccion: ZonaSeleccion }) {
  const estilo = (feature?: Feature<Geometry, ZonaProps>): PathOptions => {
    const codigo = feature?.properties.zona
    // className fija por zona: permite identificar cada contorno en el navegador.
    const base = { ...ESTILO_ZONA, className: `zona-${codigo}` }
    // Siempre se dan los tres valores: setStyle de Leaflet mezcla con el estilo
    // anterior, y una zona que deja de estar atenuada conservaría el punteado.
    const normal = { ...base, opacity: 1, dashArray: undefined }
    if (seleccion === 'TODAS') return normal
    return codigo === seleccion ? { ...normal, weight: 3.5 } : { ...base, opacity: 0.35, dashArray: '6 6' }
  }
  const alCrear = (feature: Feature<Geometry, ZonaProps>, capa: Layer) => {
    const { nombre, area_m2 } = feature.properties
    capa.bindTooltip(contenidoTooltip(nombre, `Área del predio: ${metrosCuadrados(area_m2)}`), TOOLTIP_TRAZO)
  }
  return (
    <Pane name="zonas" style={{ zIndex: Z_INDEX.zonas }}>
      <GeoJSON data={datos} style={estilo} onEachFeature={alCrear} attribution={ATRIBUCION_OSM_DATOS} />
    </Pane>
  )
}

// Leaflet tipa el parámetro con Geometry genérica; los atributos sí se tipan.
function estiloSendero(feature?: Feature<Geometry, SenderoProps>) {
  return ESTILO_SENDERO[feature?.properties.tipo ?? 'peatonal']
}

function tooltipSendero(feature: Feature<Geometry, SenderoProps>, capa: Layer) {
  const { tipo, nombre, longitud_m } = feature.properties
  const titulo = tipo === 'peatonal' ? 'Sendero peatonal' : 'Vía vehicular interna'
  const lineas = [`Longitud: ${metros(longitud_m)}`, ...(nombre ? [nombre] : [])]
  capa.bindTooltip(contenidoTooltip(titulo, ...lineas), TOOLTIP_TRAZO)
}

export function CapaSenderos({ datos, filtro }: { datos: Senderos; filtro: string }) {
  return (
    <Pane name="senderos" style={{ zIndex: Z_INDEX.senderos }}>
      <GeoJSON key={filtro} data={datos} style={estiloSendero} onEachFeature={tooltipSendero} attribution={ATRIBUCION_OSM_DATOS} />
    </Pane>
  )
}

// Lo que la capa de superficies necesita de cada establecimiento (unión por
// `codigo`): la superficie no trae la categoría ni el nombre.
export interface InfoEstablecimiento {
  categoria: CategoriaCodigo
  nombre: string | null
}

interface CapaSuperficiesProps {
  datos: Superficies
  establecimientos: ReadonlyMap<string, InfoEstablecimiento>
  elegido: string | null
  onElegir: (codigo: string) => void
  filtro: string
}

export function CapaSuperficies({ datos, establecimientos, elegido, onElegir, filtro }: CapaSuperficiesProps) {
  const estilo = (feature?: Feature<Geometry, SuperficieProps>): PathOptions => {
    const codigo = feature?.properties.codigo ?? ''
    const categoria = establecimientos.get(codigo)?.categoria
    // Sin categoría conocida (aún cargando o código sin establecimiento): gris neutro.
    if (!categoria) return { color: '#78716c', weight: 1.5, fillOpacity: 0.15 }
    const estilo = estiloSuperficie(categoria, contornoDe(feature?.properties.criterio ?? ''))
    return codigo === elegido ? { ...estilo, weight: GROSOR_SUPERFICIE_ELEGIDA } : estilo
  }
  const alCrear = (feature: Feature<Geometry, SuperficieProps>, capa: Layer) => {
    const { codigo, area_m2, criterio, confianza } = feature.properties
    const nombre = establecimientos.get(codigo)?.nombre ?? SIN_NOMBRE
    const contorno = contornoDe(criterio) === 'visible' ? 'Contorno visible' : 'Contorno estimado'
    capa.bindTooltip(
      contenidoTooltip(`${nombre} (${codigo})`, `Superficie: ${metrosCuadrados(area_m2)}`, `${contorno} (confianza ${confianza})`),
      TOOLTIP_TRAZO,
    )
    capa.on('click', () => onElegir(codigo))
  }
  return (
    <Pane name="superficies" style={{ zIndex: Z_INDEX.superficies }}>
      {/* key: se recrea al cambiar la zona, al llegar los establecimientos (el
          estilo y el tooltip dependen de ellos) o al cambiar el elegido. */}
      <GeoJSON
        key={`${filtro}-${establecimientos.size}-${elegido}`}
        data={datos}
        style={estilo}
        onEachFeature={alCrear}
        attribution={ATRIBUCION_SUPERFICIES}
      />
    </Pane>
  )
}

// Marcador: el mismo círculo de la leyenda (color de la categoría, borde
// blanco, ícono oscuro), como HTML para L.divIcon. El elegido es más grande y
// lleva un anillo del color de la marca. Las clases de Tailwind se detectan en
// este archivo al compilar.
function iconoEstablecimiento(categoria: CategoriaCodigo, elegido: boolean) {
  const { color } = estiloDeCategoria(categoria)
  const px = elegido ? MARCADOR_PX.elegido : MARCADOR_PX.normal
  const clases = elegido ? 'size-10 ring-4 ring-emerald-800' : 'size-8 ring-2 ring-white'
  return divIcon({
    className: '', // sin el recuadro blanco por defecto de Leaflet
    iconSize: [px, px],
    iconAnchor: [px / 2, px / 2],
    tooltipAnchor: [0, -px / 2],
    html: `<span class="flex ${clases} items-center justify-center rounded-full text-stone-900 shadow" style="background-color:${color}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="size-4.5" aria-hidden="true"><path d="${TRAZOS_ICONO[categoria]}"/></svg>
    </span>`,
  })
}

interface CapaEstablecimientosProps {
  datos: Establecimientos
  elegido: string | null
  onElegir: (codigo: string) => void
  filtro: string
}

export function CapaEstablecimientos({ datos, elegido, onElegir, filtro }: CapaEstablecimientosProps) {
  const crearMarcador = (feature: Feature<Point, EstablecimientoProps>, latlng: LatLng) => {
    const { categoria, nombre, codigo } = feature.properties
    const esElegido = codigo === elegido
    const categoriaNombre = estiloDeCategoria(categoria).nombre
    const etiqueta = `${nombre ?? SIN_NOMBRE} · ${categoriaNombre} (${codigo})`
    return marker(latlng, {
      icon: iconoEstablecimiento(categoria, esElegido),
      // El elegido se dibuja por encima de los demás marcadores.
      zIndexOffset: esElegido ? 1000 : 0,
      // keyboard (por defecto): Leaflet le da tabindex="0" y role="button", así
      // que se alcanza con Tab, y abre el tooltip al recibir el foco.
    })
      .bindTooltip(contenidoTooltip(nombre ?? SIN_NOMBRE, `${categoriaNombre} · ${codigo}`), { direction: 'top' })
      .on('click', () => onElegir(codigo))
      // Leaflet no convierte Enter en clic (solo lo hace en los popups): como en
      // cualquier botón, Enter y la barra espaciadora abren la ficha.
      .on('keydown', (evento) => {
        const tecla = (evento as LeafletKeyboardEvent).originalEvent
        if (tecla.key !== 'Enter' && tecla.key !== ' ') return
        tecla.preventDefault() // la barra espaciadora no desplaza la página
        onElegir(codigo)
      })
      .on('add', (evento) => {
        // Nombre accesible para lectores de pantalla. Antes era `title` (tarea
        // 6.2); con el tooltip, el navegador mostraría además su globo nativo.
        // setAttribute no interpreta HTML: no hay riesgo de inyección.
        const elemento = (evento.target as ReturnType<typeof marker>).getElement()
        elemento?.setAttribute('aria-label', etiqueta)
        if (esElegido) elemento?.setAttribute('aria-current', 'true')
      })
  }
  return <GeoJSON key={`${filtro}-${elegido}`} data={datos} pointToLayer={crearMarcador} />
}
