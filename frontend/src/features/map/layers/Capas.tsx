import type { Feature, Geometry, Point } from 'geojson'
import { divIcon, type LatLng, marker } from 'leaflet'
import { GeoJSON, Pane } from 'react-leaflet'
import { ESTILO_SENDERO, ESTILO_ZONA, estiloDeCategoria, estiloSuperficie, TRAZOS_ICONO } from '../symbology'
import type { CategoriaCodigo } from '../symbology'
import type { EstablecimientoProps, Establecimientos, SenderoProps, Senderos, SuperficieProps, Superficies, Zonas } from './tipos'

// Capas del mapa (tarea 6.2). La simbología está en symbology.ts (diseño de la
// tarea 6.1). La interacción (tooltip, clic que abre la ficha) es de la 6.4.
//
// Orden de dibujo: cada capa va en su propio "pane" (un contenedor de Leaflet
// con z-index fijo). Así, apagar y volver a prender una capa no la deja encima
// de las demás. Leaflet usa 400 para overlayPane y 600 para los marcadores.
const Z_INDEX = { zonas: 410, senderos: 420, superficies: 430 } as const

// Atribuciones por capa: Leaflet las agrega al control de atribución cuando la
// capa está en el mapa y las quita cuando se apaga.
const ATRIBUCION_SUPERFICIES = 'Superficies: trazadas sobre Esri World Imagery'
const ATRIBUCION_OSM_DATOS = 'Zonas y senderos: OSM (ODbL)'

export function CapaZonas({ datos }: { datos: Zonas }) {
  return (
    <Pane name="zonas" style={{ zIndex: Z_INDEX.zonas }}>
      <GeoJSON data={datos} style={ESTILO_ZONA} attribution={ATRIBUCION_OSM_DATOS} interactive={false} />
    </Pane>
  )
}

// Leaflet tipa el parámetro con Geometry genérica; los atributos sí se tipan.
function estiloSendero(feature?: Feature<Geometry, SenderoProps>) {
  return ESTILO_SENDERO[feature?.properties.tipo ?? 'peatonal']
}

export function CapaSenderos({ datos }: { datos: Senderos }) {
  return (
    <Pane name="senderos" style={{ zIndex: Z_INDEX.senderos }}>
      <GeoJSON data={datos} style={estiloSendero} attribution={ATRIBUCION_OSM_DATOS} interactive={false} />
    </Pane>
  )
}

interface CapaSuperficiesProps {
  datos: Superficies
  // Categoría de cada establecimiento por código: la capa de superficies no la
  // trae, se obtiene de la capa de establecimientos (unión por `codigo`).
  categorias: ReadonlyMap<string, CategoriaCodigo>
}

export function CapaSuperficies({ datos, categorias }: CapaSuperficiesProps) {
  const estilo = (feature?: Feature<Geometry, SuperficieProps>) => {
    const codigo = feature?.properties.codigo ?? ''
    const categoria = categorias.get(codigo)
    // Sin categoría conocida (aún cargando o código sin establecimiento): gris neutro.
    if (!categoria) return { color: '#78716c', weight: 1.5, fillOpacity: 0.15 }
    return estiloSuperficie(categoria, feature?.properties.confianza ?? 'media')
  }
  return (
    <Pane name="superficies" style={{ zIndex: Z_INDEX.superficies }}>
      {/* key: GeoJSON de react-leaflet no vuelve a calcular el estilo si solo
          cambian los datos de la función; al llegar las categorías se recrea. */}
      <GeoJSON
        key={categorias.size}
        data={datos}
        style={estilo}
        attribution={ATRIBUCION_SUPERFICIES}
        interactive={false}
      />
    </Pane>
  )
}

// Marcador: el mismo círculo de la leyenda (color de la categoría, borde
// blanco, ícono oscuro), como HTML para L.divIcon. Las clases de Tailwind se
// detectan en este archivo al compilar.
function iconoEstablecimiento(categoria: CategoriaCodigo) {
  const { color } = estiloDeCategoria(categoria)
  return divIcon({
    className: '', // sin el recuadro blanco por defecto de Leaflet
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    html: `<span class="flex size-8 items-center justify-center rounded-full text-stone-900 shadow ring-2 ring-white" style="background-color:${color}">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="size-4.5" aria-hidden="true"><path d="${TRAZOS_ICONO[categoria]}"/></svg>
    </span>`,
  })
}

function marcadorEstablecimiento(feature: Feature<Point, EstablecimientoProps>, latlng: LatLng) {
  const { categoria, nombre, codigo } = feature.properties
  // title: nombre accesible del marcador (lo leen los lectores de pantalla y
  // el navegador lo muestra al pasar el mouse). Leaflet lo asigna como
  // atributo, no como HTML, así que no hay riesgo de inyección.
  const titulo = `${nombre ?? 'Sin nombre visible'} · ${estiloDeCategoria(categoria).nombre} (${codigo})`
  return marker(latlng, { icon: iconoEstablecimiento(categoria), title: titulo, alt: titulo })
}

export function CapaEstablecimientos({ datos }: { datos: Establecimientos }) {
  return <GeoJSON data={datos} pointToLayer={marcadorEstablecimiento} />
}
