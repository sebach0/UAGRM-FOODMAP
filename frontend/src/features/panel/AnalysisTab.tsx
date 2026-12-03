import type { ReactNode } from 'react'

// Pestaña "Análisis" (diseño de la tarea 6.1). Cada herramienta se implementa
// en la fase 7; los cálculos los hace el backend en EPSG:32720 (tarea 5.7).

function Herramienta({ titulo, tarea, children }: { titulo: string; tarea: string; children: ReactNode }) {
  return (
    <section className="space-y-2 rounded-lg border border-stone-200 p-3">
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="text-sm font-semibold text-stone-900">{titulo}</h3>
        <span className="text-xs text-stone-500">tarea {tarea}</span>
      </div>
      {children}
    </section>
  )
}

const BOTON =
  'w-full rounded-lg bg-emerald-700 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:bg-stone-300 disabled:text-stone-600'

export default function AnalysisTab() {
  return (
    <div className="space-y-3">
      <p className="text-sm text-stone-600">
        Las herramientas que usan tu ubicación piden permiso antes de obtenerla. Las distancias y superficies se
        calculan en metros (UTM 20S, EPSG:32720).
      </p>

      <Herramienta titulo="Establecimiento más cercano" tarea="7.3">
        <p className="text-sm text-stone-600">Encuentra el lugar de comida más cercano a ti y lo resalta en el mapa.</p>
        <button type="button" disabled className={BOTON}>Buscar el más cercano</button>
      </Herramienta>

      <Herramienta titulo="Búsqueda por radio" tarea="7.4">
        <label htmlFor="radio" className="flex justify-between text-sm text-stone-600">
          Radio de búsqueda <output htmlFor="radio" className="font-medium text-stone-900 tabular-nums">300 m</output>
        </label>
        <input id="radio" type="range" min={50} max={1000} step={50} defaultValue={300} disabled className="w-full accent-emerald-700" />
        <button type="button" disabled className={BOTON}>Buscar dentro del radio</button>
      </Herramienta>

      <Herramienta titulo="Superficies" tarea="7.5">
        <p className="text-sm text-stone-600">Área de cada predio y de los establecimientos, en m².</p>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs text-stone-500">
              <th scope="col" className="pb-1 text-left font-medium">Zona</th>
              <th scope="col" className="pb-1 text-right font-medium">Predio</th>
              <th scope="col" className="pb-1 text-right font-medium">Establecimientos</th>
            </tr>
          </thead>
          <tbody className="text-stone-500">
            {['Módulos', 'Campo', 'Vallecitos'].map((z) => (
              <tr key={z} className="border-t border-stone-100">
                <td className="py-1 text-stone-800">{z}</td>
                <td className="py-1 text-right">— m²</td>
                <td className="py-1 text-right">— m²</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Herramienta>
    </div>
  )
}
