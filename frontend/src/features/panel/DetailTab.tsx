import type { ReactNode } from 'react'
import { CategoryMarker } from '../map/CategoryIcon'
import { ZONAS } from '../map/mapConfig'
import { estiloDeCategoria } from '../map/symbology'
import { useFicha } from './ficha'

// Pestaña "Ficha" (diseño de la tarea 6.1). Desde la tarea 6.3 los datos vienen
// de GET /api/establecimientos/{codigo}/; la 6.7 agrega las fotos, agrupa los
// horarios y suma los demás atributos.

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

function Aviso({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return (
    <p role={error ? 'alert' : 'status'} className={`py-8 text-center text-sm ${error ? 'text-red-800' : 'text-stone-500'}`}>
      {children}
    </p>
  )
}

interface DetailTabProps {
  codigo: string | null
}

export default function DetailTab({ codigo }: DetailTabProps) {
  const carga = useFicha(codigo)

  if (carga.estado === 'vacia') {
    return <Aviso>Elige un establecimiento en la lista o en el mapa para ver su ficha.</Aviso>
  }
  if (carga.estado === 'cargando') return <Aviso>Cargando la ficha de {codigo}…</Aviso>
  if (carga.estado === 'error') {
    return <Aviso error>No se pudo cargar la ficha de {codigo}: {carga.mensaje}.</Aviso>
  }

  const e = carga.ficha.properties
  const categoria = estiloDeCategoria(e.categoria)
  const zona = ZONAS.find((z) => z.codigo === e.zona)
  const estado = ESTADOS[e.estado_validacion]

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
        {e.referencia_ubicacion ? (
          <p className="text-sm text-stone-800">{e.referencia_ubicacion}</p>
        ) : (
          <SinDato>Sin referencia de ubicación.</SinDato>
        )}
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
              {/* Una fila por franja, en el orden de la API (lunes → domingo). */}
              {e.horarios.map((h) => (
                <tr key={`${h.dia}-${h.hora_apertura}`} className="border-b border-stone-100 last:border-0">
                  <th scope="row" className="py-1 pr-2 text-left font-normal text-stone-600 first-letter:uppercase">
                    {h.dia_nombre}
                  </th>
                  <td className="py-1 text-right text-stone-900 tabular-nums">
                    {h.hora_apertura}–{h.hora_cierre}
                  </td>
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
                <span className="text-stone-900 tabular-nums">Bs {formatoBs.format(p.precio_bs)}</span>
              </li>
            ))}
            <li className="mt-1 text-xs text-stone-500">Consultado el {e.precios[0].fecha_consulta}. Pueden cambiar.</li>
          </ul>
        ) : (
          <SinDato>No se registraron precios.</SinDato>
        )}
      </Seccion>

      <Seccion titulo="Superficie">
        {e.superficie_m2 !== null ? (
          <p className="text-sm text-stone-800">
            <span className="font-medium tabular-nums">{formatoM2.format(e.superficie_m2)} m²</span>
            <span className="text-stone-500">
              {' '}· contorno {e.superficie_confianza === 'alta' ? 'visible en la imagen' : 'estimado'} (confianza{' '}
              {e.superficie_confianza})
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
