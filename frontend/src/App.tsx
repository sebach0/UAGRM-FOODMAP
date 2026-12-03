import AppHeader from './features/layout/AppHeader'
import MapView from './features/map/MapView'
import SidePanel from './features/panel/SidePanel'

// Estructura de la aplicación (diseño de la tarea 6.1, docs/planning/diseno_interfaz.md).
function App() {
  return (
    <div className="flex h-svh flex-col">
      <AppHeader />
      {/* relative: en móvil el panel se superpone al mapa desde abajo. */}
      <div className="relative flex min-h-0 flex-1">
        <SidePanel />
        {/* Leaflet necesita una altura explícita: el mapa ocupa el resto del espacio. */}
        <main className="min-w-0 flex-1">
          <MapView />
        </main>
      </div>
    </div>
  )
}

export default App
