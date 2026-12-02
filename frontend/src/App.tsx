import ApiStatus from './features/health/ApiStatus'
import MapView from './features/map/MapView'

function App() {
  return (
    <div className="flex h-svh flex-col">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 bg-emerald-700 px-4 py-2 text-white">
        <h1 className="text-lg font-bold">UAGRM FoodMap</h1>
        <div className="flex flex-wrap items-center gap-2">
          <ApiStatus />
          <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-medium text-amber-800">
            Datos de prueba ficticios
          </span>
        </div>
      </header>
      {/* Leaflet necesita una altura explícita: flex-1 ocupa el resto de la pantalla. */}
      <main className="flex-1">
        <MapView />
      </main>
    </div>
  )
}

export default App
