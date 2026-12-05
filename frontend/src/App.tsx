import { useState } from 'react'
import { useBusqueda } from './features/busqueda/useBusqueda'
import AppHeader from './features/layout/AppHeader'
import type { Establecimientos } from './features/map/layers/tipos'
import { useGeoJson } from './features/map/layers/useGeoJson'
import { CAPAS_URL, ZONA_INICIAL, type ZonaSeleccion } from './features/map/mapConfig'
import MapView from './features/map/MapView'
import type { Seleccion } from './features/map/seleccion'
import { CATEGORIAS, type CategoriaCodigo } from './features/map/symbology'
import { useMasCercano } from './features/analisis/useMasCercano'
import { useRadio } from './features/analisis/useRadio'
import { useRuta } from './features/analisis/useRuta'
import { useDistancias } from './features/ubicacion/useDistancias'
import { posicionDe, useUbicacion } from './features/ubicacion/useUbicacion'

const TODAS_LAS_CATEGORIAS = () => new Set(CATEGORIAS.map((c) => c.codigo))
import SidePanel from './features/panel/SidePanel'

// Estructura de la aplicación (diseño de la tarea 6.1, docs/planning/diseno_interfaz.md).
function App() {
  // Zona elegida en el encabezado; el mapa la usa para encuadrar y filtrar (tarea 6.5).
  const [zona, setZona] = useState<ZonaSeleccion>(ZONA_INICIAL)
  // Panel lateral visible en pantallas anchas (en móvil es la hoja inferior).
  const [panelVisible, setPanelVisible] = useState(true)
  // Establecimientos de la API (tarea 6.3): se piden una vez aquí porque los usan
  // el mapa (marcadores) y el panel (lista de Explorar).
  const establecimientos = useGeoJson<Establecimientos>(CAPAS_URL.establecimientos)
  // Búsqueda y filtros (tarea 6.6): los controles están en el panel y los
  // resultados se ven en la lista y en el mapa.
  const [texto, setTexto] = useState('')
  const [categorias, setCategorias] = useState<ReadonlySet<CategoriaCodigo>>(TODAS_LAS_CATEGORIAS)
  const busqueda = useBusqueda({ zona, texto, categorias }, establecimientos)
  const alternarCategoria = (codigo: CategoriaCodigo) =>
    setCategorias((anteriores) => {
      const nuevas = new Set(anteriores)
      if (nuevas.has(codigo)) nuevas.delete(codigo)
      else nuevas.add(codigo)
      return nuevas
    })
  const limpiarFiltros = () => {
    setTexto('')
    setCategorias(TODAS_LAS_CATEGORIAS())
  }

  // Establecimiento elegido, compartido por el mapa y el panel (tarea 6.4).
  const [seleccion, setSeleccion] = useState<Seleccion | null>(null)

  // Ubicación del usuario (tarea 7.1): la usan el mapa, Análisis y, desde la
  // 7.2, las distancias de la lista y la ficha. Se pide solo al tocar un botón.
  const ubicacion = useUbicacion()
  // Distancias a cada establecimiento (tarea 7.2): una petición por lectura.
  const posicion = posicionDe(ubicacion.ubicacion)
  const distancias = useDistancias(posicion)

  const elegir = (codigo: string, origen: Seleccion['origen']) => {
    // Las capas se filtran por zona: si el local es de otra, el selector cambia
    // a la suya para que su marcador esté en el mapa.
    const zonaDelLocal =
      establecimientos.estado === 'lista'
        ? establecimientos.datos.features.find((f) => f.properties.codigo === codigo)?.properties.zona
        : undefined
    const cambioZona = zonaDelLocal !== undefined && zona !== 'TODAS' && zona !== zonaDelLocal
    if (cambioZona) setZona(zonaDelLocal)
    // Elegir en el mapa con el panel oculto (escritorio) lo vuelve a mostrar: la
    // ficha está en el panel.
    if (origen === 'mapa') setPanelVisible(true)
    setSeleccion((anterior) => ({ codigo, origen, cambioZona, n: (anterior?.n ?? 0) + 1 }))
  }

  // Camino por los senderos hasta un local (ADR-67): lo piden el más cercano y
  // el botón "Cómo llegar" de la ficha.
  const ruta = useRuta(posicion)

  // Más cercano (tarea 7.3): el resultado pasa a ser el elegido, así queda
  // resaltado en el mapa, y se traza el camino hasta él.
  const masCercano = useMasCercano(posicion, (codigo) => {
    elegir(codigo, 'analisis')
    ruta.trazar(codigo)
  })

  // Búsqueda por radio (tarea 7.4). Con un radio de hasta 1 km y los predios a
  // ~10 km entre sí, los resultados son de una sola zona: si el selector está en
  // otra, cambia a la suya para que sus marcadores se vean.
  const radio = useRadio(posicion, (encontrados) => {
    const zonaResultados = encontrados[0]?.properties.zona
    if (zonaResultados && zona !== 'TODAS' && zona !== zonaResultados) setZona(zonaResultados)
  })

  return (
    <div className="flex h-svh flex-col">
      <AppHeader
        zona={zona}
        onCambioZona={setZona}
        panelVisible={panelVisible}
        onAlternarPanel={() => setPanelVisible((v) => !v)}
      />
      {/* relative: en móvil el panel se superpone al mapa desde abajo. */}
      <div className="relative flex min-h-0 flex-1">
        <SidePanel
          visibleEscritorio={panelVisible}
          busqueda={busqueda}
          filtros={{ zona, texto, categorias }}
          onTexto={setTexto}
          onAlternarCategoria={alternarCategoria}
          onLimpiarFiltros={limpiarFiltros}
          onTodasLasZonas={() => setZona('TODAS')}
          seleccion={seleccion}
          onElegir={(codigo) => elegir(codigo, 'lista')}
          ubicacion={ubicacion}
          distancias={distancias}
          masCercano={masCercano}
          radio={radio}
          ruta={ruta}
          establecimientos={establecimientos}
        />
        {/* Leaflet necesita una altura explícita: el mapa ocupa el resto del espacio. */}
        <main className="min-w-0 flex-1">
          <MapView
            zona={zona}
            establecimientosTodos={establecimientos}
            resultados={busqueda.resultados}
            relevadosEnZona={busqueda.relevadosEnZona}
            seleccion={seleccion}
            onElegir={(codigo) => elegir(codigo, 'mapa')}
            ubicacion={ubicacion}
            ruta={ruta.ruta}
            radio={radio.radio}
          />
        </main>
      </div>
    </div>
  )
}

export default App
