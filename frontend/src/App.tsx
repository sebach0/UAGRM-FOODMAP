import { useState } from 'react'
import AppHeader from './features/layout/AppHeader'
import type { Establecimientos } from './features/map/layers/tipos'
import { useGeoJson } from './features/map/layers/useGeoJson'
import { CAPAS_URL, ZONA_INICIAL, type ZonaSeleccion } from './features/map/mapConfig'
import MapView from './features/map/MapView'
import type { Seleccion } from './features/map/seleccion'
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
  // Establecimiento elegido, compartido por el mapa y el panel (tarea 6.4).
  const [seleccion, setSeleccion] = useState<Seleccion | null>(null)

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
          establecimientos={establecimientos}
          seleccion={seleccion}
          onElegir={(codigo) => elegir(codigo, 'lista')}
        />
        {/* Leaflet necesita una altura explícita: el mapa ocupa el resto del espacio. */}
        <main className="min-w-0 flex-1">
          <MapView
            zona={zona}
            establecimientosTodos={establecimientos}
            seleccion={seleccion}
            onElegir={(codigo) => elegir(codigo, 'mapa')}
          />
        </main>
      </div>
    </div>
  )
}

export default App
