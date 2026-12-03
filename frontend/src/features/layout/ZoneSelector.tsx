import { ZONAS, type ZonaSeleccion } from '../map/mapConfig'

// Selector de zona (tarea 6.5): centra el mapa en el predio elegido y filtra
// sus capas. Son botones de radio: con teclado se cambia con las flechas.

const OPCIONES: { valor: ZonaSeleccion; texto: string; titulo: string }[] = [
  { valor: 'TODAS', texto: 'Todas', titulo: 'Los tres predios' },
  ...ZONAS.map((z) => ({ valor: z.codigo, texto: z.nombreCorto, titulo: z.nombre })),
]

interface ZoneSelectorProps {
  valor: ZonaSeleccion
  onCambio: (zona: ZonaSeleccion) => void
}

export default function ZoneSelector({ valor, onCambio }: ZoneSelectorProps) {
  return (
    <fieldset className="flex rounded-lg bg-emerald-900/40 p-0.5">
      <legend className="sr-only">Zona universitaria</legend>
      {OPCIONES.map((o) => (
        <label
          key={o.valor}
          title={o.titulo}
          className={`flex cursor-pointer items-center rounded-md px-2.5 py-1 text-xs font-medium transition tactil:min-h-11 sm:text-sm has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-white ${
            valor === o.valor ? 'bg-white text-emerald-900 shadow-sm' : 'text-emerald-50 hover:bg-emerald-800/60'
          }`}
        >
          <input
            type="radio"
            name="zona"
            value={o.valor}
            checked={valor === o.valor}
            onChange={() => onCambio(o.valor)}
            className="sr-only"
          />
          {o.texto}
        </label>
      ))}
    </fieldset>
  )
}
