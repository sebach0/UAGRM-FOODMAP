import { useState } from 'react'
import { ZONAS, type ZonaCodigo } from '../map/mapConfig'

// Selector de zona (diseño de la tarea 6.1). En la maqueta solo cambia la
// opción marcada; centrar y filtrar el mapa es la tarea 6.5.

type Opcion = ZonaCodigo | 'TODAS'

const OPCIONES: { valor: Opcion; texto: string }[] = [
  { valor: 'TODAS', texto: 'Todas' },
  ...ZONAS.map((z) => ({ valor: z.codigo, texto: z.nombreCorto })),
]

export default function ZoneSelector() {
  const [zona, setZona] = useState<Opcion>('MOD')

  return (
    <fieldset className="flex rounded-lg bg-emerald-900/40 p-0.5">
      <legend className="sr-only">Zona universitaria</legend>
      {OPCIONES.map((o) => (
        <label
          key={o.valor}
          className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition sm:text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-white ${
            zona === o.valor ? 'bg-white text-emerald-900 shadow-sm' : 'text-emerald-50 hover:bg-emerald-800/60'
          }`}
        >
          <input
            type="radio"
            name="zona"
            value={o.valor}
            checked={zona === o.valor}
            onChange={() => setZona(o.valor)}
            className="sr-only"
          />
          {o.texto}
        </label>
      ))}
    </fieldset>
  )
}
