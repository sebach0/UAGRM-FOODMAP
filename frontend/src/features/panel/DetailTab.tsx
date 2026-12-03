import type { ReactNode } from 'react'
import { CategoryMarker } from '../map/CategoryIcon'
import { ZONAS } from '../map/mapConfig'
import { estiloDeCategoria } from '../map/symbology'
import type { EstablecimientoMaqueta } from './maqueta'

// Pestaña "Ficha" (diseño de la tarea 6.1; contenido real en la tarea 6.7).

const formatoM2 = new Intl.NumberFormat('es-BO', { maximumFractionDigits: 1 })
const formatoBs = new Intl.NumberFormat('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 })

const ESTADOS = {
  validado: { texto: 'Validado', clases: 'bg-emerald-100 text-emerald-800', icono: '✓' },
  pendiente: { texto: 'Pendiente de validar', clases: 'bg-stone-100 text-stone-700', icono: '…' },
  con_dudas: { texto: 'Con dudas', clases: 'bg-amber-100 text-amber-900', icono: '?' },
} as const

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-1.5">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-500">{titulo}</h3>
      {children}
    </section>
  )
}

function SinDato({ children }: { children: ReactNode }) {
  return <p className="text-sm text-stone-500 italic">{children}</p>
}

interface DetailTabProps {
  establecimiento: EstablecimientoMaqueta | null
}

export default function DetailTab({ establecimiento: e }: DetailTabProps) {
  if (!e) {
    return (
      <p className="py-8 text-center text-sm text-stone-500">
        Elige un establecimiento en la lista o en el mapa para ver su ficha.
      </p>
    )
  }

  const categoria = estiloDeCategoria(e.categoria)
  const zona = ZONAS.find((z) => z.codigo === e.zona)
  const estado = ESTADOS[e.estado]

  return (
    <article className="space-y-5">
      <header className="flex items-start gap-3">
        <CategoryMarker codigo={e.categoria} />
        <div className="min-w-0">
          <h2 className="text-lg leading-tight font-semibold text-stone-900">
            {e.nombre ?? <em className="font-normal text-stone-500">Sin nombre visible</em>}
          </h2>
          <p className="text-sm text-stone-600">
            {categoria.nombre} · {e.codigo}
          </p>
        </div>
      </header>

      {/* Fotografías: se muestran desde la tarea 6.7, cuando estén en gis/raw/fotos (tarea 3.5). */}
      <div className="flex aspect-video items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-50 text-sm text-stone-500">
        Fotografía de la fachada
      </div>

      <Seccion titulo="Ubicación">
        <p className="text-sm text-stone-800">{e.referencia}</p>
        <p className="text-sm text-stone-600">
          {zona?.nombre} · sector {e.sector}
        </p>
        <p className="text-sm text-stone-600" title="Distancia desde tu ubicación (tarea 7.2)">
          Distancia: <span className="text-stone-500">activa tu ubicación</span>
        </p>
      </Seccion>

      <Seccion titulo="Horarios">
        {e.horarios.length ? (
          <table className="w-full text-sm">
            <tbody>
              {e.horarios.map((h) => (
                <tr key={h.dias} className="border-b border-stone-100 last:border-0">
                  <th scope="row" className="py-1 pr-2 text-left font-normal text-stone-600">{h.dias}</th>
                  <td className="py-1 text-right text-stone-900 tabular-nums">{h.horas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <SinDato>Horario sin datos.</SinDato>
        )}
      </Seccion>

      <Seccion titulo="Precios referenciales">
        {e.precios.length ? (
          <ul className="text-sm">
            {e.precios.map((p) => (
              <li key={p.producto} className="flex justify-between gap-2">
                <span className="text-stone-800">{p.producto}</span>
                <span className="text-stone-900 tabular-nums">Bs {formatoBs.format(p.precioBs)}</span>
              </li>
            ))}
            <li className="mt-1 text-xs text-stone-500">Consultado el {e.precios[0].fecha}. Pueden cambiar.</li>
          </ul>
        ) : (
          <SinDato>No se registraron precios.</SinDato>
        )}
      </Seccion>

      <Seccion titulo="Superficie">
        {e.superficieM2 !== null ? (
          <p className="text-sm text-stone-800">
            <span className="font-medium tabular-nums">{formatoM2.format(e.superficieM2)} m²</span>
            <span className="text-stone-500">
              {' '}· contorno {e.confianza === 'alta' ? 'visible en la imagen' : 'estimado'} (confianza {e.confianza})
            </span>
          </p>
        ) : (
          <SinDato>Superficie sin digitalizar.</SinDato>
        )}
      </Seccion>

      <footer className="flex flex-wrap items-center gap-2 border-t border-stone-200 pt-3 text-xs text-stone-500">
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${estado.clases}`}>
          <span aria-hidden="true">{estado.icono}</span>
          {estado.texto}
        </span>
        <span>Fuente: levantamiento en campo</span>
      </footer>
    </article>
  )
}
