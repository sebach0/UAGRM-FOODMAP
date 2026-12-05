import type { ReactNode } from 'react'
import { CategoryMarker } from '../map/CategoryIcon'
import { ZONAS } from '../map/mapConfig'
import { contornoDe, estiloDeCategoria } from '../map/symbology'
import { distancia, fechaCorta, metrosCuadrados } from '../../lib/formato'
import { type Ruta, textoRuta } from '../analisis/useRuta'
import type { EstadoDistancias } from '../ubicacion/useDistancias'
import type { EstadoUbicacion } from '../ubicacion/useUbicacion'
import { type FichaProps, type Fotografia, useFicha } from './ficha'
import { BOTON_SECUNDARIO } from './analisisComun'
import { agruparHorarios } from './horarios'

// Pestaña "Ficha" (diseño de la tarea 6.1). Desde la tarea 6.3 los datos vienen
// de GET /api/establecimientos/{codigo}/. La 6.7 completa la ficha: fotografía,
// horarios agrupados, superficie según el criterio de trazado, detalles del
// relevamiento y notas de campo. Un dato vacío no se muestra o se dice que falta:
// nunca se rellena con un valor supuesto (política de datos, ADR-42).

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

const COBERTURAS: Record<Exclude<FichaProps['cobertura'], ''>, string> = {
  techado: 'Techado',
  'parcialmente techado': 'Parcialmente techado',
  abierto: 'Abierto',
}

// Primero la fachada (la foto que identifica el local); si no hay, la primera.
function fotoPrincipal(fotos: readonly Fotografia[]): Fotografia | undefined {
  return fotos.find((f) => f.tipo === 'fachada') ?? fotos[0]
}

// Atributos del relevamiento que tienen valor; los vacíos se omiten.
function detalles(e: FichaProps): [string, string][] {
  const filas: [string, string][] = []
  const oferta = e.tipo_oferta.split(';').map((t) => t.trim()).filter(Boolean)
  if (oferta.length) filas.push(['Oferta', oferta.join(', ')])
  if (e.cobertura) filas.push(['Cobertura', COBERTURAS[e.cobertura]])
  if (e.capacidad_personas !== null) filas.push(['Capacidad', `${e.capacidad_personas} personas`])
  if (e.atiende_vacaciones !== null) filas.push(['Atiende en vacaciones', e.atiende_vacaciones ? 'Sí' : 'No'])
  return filas
}

function Aviso({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return (
    <p role={error ? 'alert' : 'status'} className={`py-8 text-center text-sm ${error ? 'text-red-800' : 'text-stone-500'}`}>
      {children}
    </p>
  )
}

// Línea "Distancia" de la ficha (tarea 7.2). Sin ubicación ofrece activarla
// desde aquí, con el mismo pedido de permiso que el botón del mapa.
function Distancia({
  codigo,
  distancias,
  ubicacion,
  onUbicar,
}: {
  codigo: string
  distancias: EstadoDistancias
  ubicacion: EstadoUbicacion['estado']
  onUbicar: () => void
}) {
  let contenido: ReactNode
  if (distancias.estado === 'lista') {
    const metros = distancias.porCodigo.get(codigo)
    contenido =
      metros === undefined ? (
        <span className="text-stone-500">sin dato</span>
      ) : (
        <>
          <span className="font-medium text-stone-900 tabular-nums">{distancia(metros, distancias.aproximadas)}</span> en
          línea recta desde tu ubicación
        </>
      )
  } else if (distancias.estado === 'calculando') {
    contenido = <span className="text-stone-500">calculando…</span>
  } else if (distancias.estado === 'error') {
    contenido = <span className="text-red-800">no se pudo calcular ({distancias.mensaje})</span>
  } else if (ubicacion === 'buscando') {
    contenido = <span className="text-stone-500">buscando tu ubicación…</span>
  } else {
    contenido = (
      <button
        type="button"
        onClick={onUbicar}
        className="font-medium text-emerald-800 underline underline-offset-2 hover:text-emerald-900 tactil:min-h-11 focus-visible:outline-2 focus-visible:outline-emerald-700"
      >
        Activar mi ubicación
      </button>
    )
  }
  return <p className="text-sm text-stone-600">Distancia: {contenido}</p>
}

// "Cómo llegar" (ADR-67): traza en el mapa el camino por los senderos desde la
// ubicación del usuario hasta este local. Solo con la ubicación activa.
function ComoLlegar({ codigo, ruta: { ruta, trazar } }: { codigo: string; ruta: Ruta }) {
  const deEste = ruta.estado !== 'inicial' && ruta.codigo === codigo ? ruta : null
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <button
        type="button"
        onClick={() => trazar(codigo)}
        disabled={deEste?.estado === 'buscando'}
        className={BOTON_SECUNDARIO}
      >
        {deEste?.estado === 'buscando' ? 'Buscando el camino…' : 'Cómo llegar'}
      </button>
      <p role="status" className="text-sm text-stone-600">
        {deEste?.estado === 'lista' && (
          <>
            <span className="font-medium text-stone-900 tabular-nums">
              {distancia(textoRuta(deEste.ruta.properties).medida)}
            </span>{' '}
            {textoRuta(deEste.ruta.properties).detalle}. El camino está en el mapa.
          </>
        )}
        {deEste?.estado === 'error' && <span className="text-red-800">No se pudo trazar el camino: {deEste.mensaje}.</span>}
      </p>
    </div>
  )
}

interface DetailTabProps {
  codigo: string | null
  // Distancias y ubicación del usuario (tareas 7.1 y 7.2), guardadas en App.
  distancias: EstadoDistancias
  ubicacion: EstadoUbicacion['estado']
  onUbicar: () => void
  // Camino hasta el local (ADR-67), guardado en App.
  ruta: Ruta
}

export default function DetailTab({ codigo, distancias, ubicacion, onUbicar, ruta }: DetailTabProps) {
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
  const foto = fotoPrincipal(e.fotografias)
  const nombre = e.nombre ?? 'establecimiento sin nombre visible'
  const horarios = agruparHorarios(e.horarios)
  const filasDetalle = detalles(e)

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

      {/* Fotografía (tarea 3.5): Django la sirve en /media/, que pasa por el proxy
          de Vite. El enlace abre la imagen completa en otra pestaña. */}
      {foto ? (
        <figure className="space-y-1">
          <a
            href={foto.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-lg focus-visible:outline-2 focus-visible:outline-emerald-700"
          >
            <img
              src={foto.url}
              alt={`${foto.tipo === 'fachada' ? 'Fachada' : 'Fotografía'} de ${nombre}`}
              loading="lazy"
              className="aspect-video w-full rounded-lg bg-stone-100 object-cover"
            />
          </a>
          <figcaption className="text-xs text-stone-500">
            {foto.descripcion || 'Fotografía del levantamiento'}
            {foto.fecha && ` · ${fechaCorta(foto.fecha)}`}
          </figcaption>
        </figure>
      ) : (
        <div className="flex aspect-video items-center justify-center rounded-lg border border-dashed border-stone-300 bg-stone-50 text-sm text-stone-500">
          Sin fotografía disponible
        </div>
      )}

      <Seccion titulo="Ubicación">
        {e.referencia_ubicacion ? (
          <p className="text-sm text-stone-800">{e.referencia_ubicacion}</p>
        ) : (
          <SinDato>Sin referencia de ubicación.</SinDato>
        )}
        <p className="text-sm text-stone-600">
          {zona?.nombre} · sector {e.sector}
        </p>
        <Distancia codigo={e.codigo} distancias={distancias} ubicacion={ubicacion} onUbicar={onUbicar} />
        {ubicacion === 'activa' && <ComoLlegar codigo={e.codigo} ruta={ruta} />}
      </Seccion>

      <Seccion titulo="Horarios">
        {horarios.grupos.length ? (
          <table className="w-full text-sm">
            <tbody>
              {/* Una fila por grupo de días seguidos con las mismas franjas (horarios.ts). */}
              {horarios.grupos.map((g) => (
                <tr key={g.dias} className="border-b border-stone-100 last:border-0">
                  <th scope="row" className="py-1 pr-2 text-left font-normal text-stone-600">
                    {g.dias}
                  </th>
                  <td className="py-1 text-right text-stone-900 tabular-nums">{g.horas}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <SinDato>Horario sin datos.</SinDato>
        )}
        {/* Días sin filas: no se sabe si cierra, así que no se escribe "Cerrado". */}
        {horarios.grupos.length > 0 && horarios.faltanDias && (
          <p className="text-xs text-stone-500">Otros días: sin horario registrado.</p>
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
            <li className="mt-1 text-xs text-stone-500">
              Consultado el {fechaCorta(e.precios[0].fecha_consulta)}. Pueden cambiar.
            </li>
          </ul>
        ) : (
          <SinDato>No se registraron precios.</SinDato>
        )}
      </Seccion>

      <Seccion titulo="Superficie">
        {e.superficie_m2 !== null ? (
          <p className="text-sm text-stone-800">
            <span className="font-medium tabular-nums">{metrosCuadrados(e.superficie_m2)}</span>
            {/* El tipo de contorno sale del criterio de trazado, no de la confianza:
                MOD-008 y MOD-009 tienen contorno estimado con confianza alta (ADR-36). */}
            <span className="text-stone-500">
              {' '}· contorno{' '}
              {contornoDe(e.superficie_criterio) === 'visible' ? 'visible en la imagen' : 'estimado según conocimiento del lugar'}
              {e.superficie_confianza && ` · confianza ${e.superficie_confianza}`}
            </span>
          </p>
        ) : (
          <SinDato>Superficie sin digitalizar.</SinDato>
        )}
      </Seccion>

      {filasDetalle.length > 0 && (
        <Seccion titulo="Detalles">
          <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
            {filasDetalle.map(([termino, valor]) => (
              <div key={termino} className="contents">
                <dt className="text-stone-600">{termino}</dt>
                <dd className="text-right text-stone-900">{valor}</dd>
              </div>
            ))}
          </dl>
        </Seccion>
      )}

      {/* Notas de campo: texto largo del levantamiento, cerrado por defecto. */}
      {e.observaciones && (
        <details className="group rounded-lg border border-stone-200 px-3 py-2 text-sm">
          <summary className="cursor-pointer font-medium text-stone-700 tactil:min-h-11 focus-visible:outline-2 focus-visible:outline-emerald-700">
            Notas del levantamiento
          </summary>
          <p className="mt-2 whitespace-pre-line text-stone-700">{e.observaciones}</p>
        </details>
      )}

      <footer className="flex flex-wrap items-center gap-2 border-t border-stone-200 pt-3 text-xs text-stone-500">
        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${estado.clases}`}>
          <span aria-hidden="true">{estado.icono}</span>
          {estado.texto}
        </span>
        <span>
          Fuente: levantamiento en campo{e.fecha_levantamiento && ` del ${fechaCorta(e.fecha_levantamiento)}`}
        </span>
      </footer>
    </article>
  )
}
