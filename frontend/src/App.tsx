import { useState } from 'react'
import AppHeader from './features/layout/AppHeader'
import type { Establecimientos } from './features/map/layers/tipos'
import { useGeoJson } from './features/map/layers/useGeoJson'
import { CAPAS_URL, ZONA_INICIAL, type ZonaSeleccion } from './features/map/mapConfig'
import MapView from './features/map/MapView'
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
        <SidePanel visibleEscritorio={panelVisible} establecimientos={establecimientos} />
        {/* Leaflet necesita una altura explícita: el mapa ocupa el resto del espacio. */}
        <main className="min-w-0 flex-1">
          <MapView zona={zona} establecimientosTodos={establecimientos} />
        </main>
      </div>
    </div>
  )
}

export default App
