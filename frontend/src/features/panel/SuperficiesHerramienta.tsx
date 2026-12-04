import { useState } from 'react'
import { hectareas, metrosCuadrados, numero, porcentaje } from '../../lib/formato'
import { type SuperficiesZona, useSuperficiesDeZona, useSuperficiesPorZona } from '../analisis/useSuperficies'
import { CategoryMarker } from '../map/CategoryIcon'
import type { Establecimientos } from '../map/layers/tipos'
import type { EstadoCapa } from '../map/layers/useGeoJson'
import { type ZonaCodigo, type ZonaSeleccion, ZONAS } from '../map/mapConfig'
import { contornoDe } from '../map/symbology'
import { Herramienta } from './Herramienta'

// Herramienta "Superficies" (tarea 7.5, ADR-62): área de cada predio y superficie
// que ocupan sus establecimientos, calculadas por PostGIS en EPSG:32720. Al tocar
// una zona se despliegan sus establecimientos ordenados por área.

const nombreCorto = (zona: ZonaCodigo) => ZONAS.find((z) => z.codigo === zona)?.nombreCorto ?? zona

interface SuperficiesHerramientaProps {
  // Zona del selector del encabezado: su fila se resalta.
  zonaSeleccionada: ZonaSeleccion
  // Todos los establecimientos (los carga App): nombre y categoría del detalle.
  establecimientos: EstadoCapa<Establecimientos>
  onElegir: (codigo: string) => void
}

export default function SuperficiesHerramienta({ zonaSeleccionada, establecimientos, onElegir }: SuperficiesHerramientaProps) {
  const tabla = useSuperficiesPorZona()
  const [desplegada, setDesplegada] = useState<ZonaCodigo | null>(null)

  return (
    <Herramienta titulo="Superficies" tarea="7.5">
      <p className="text-sm text-stone-600">Área de cada predio y superficie que ocupan sus establecimientos.</p>
      {tabla.estado === 'cargando' && <p className="text-sm text-stone-500">Calculando superficies…</p>}
      {tabla.estado === 'error' && <p className="text-sm text-red-800">No se pudieron obtener las superficies: {tabla.mensaje}.</p>}
      {tabla.estado === 'lista' && (
        <>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-stone-500">
                <th scope="col" className="pb-1 text-left font-medium">Zona</th>
                {/* La unidad va en el encabezado: las cifras caben sin partirse. */}
                <th scope="col" className="pb-1 pl-3 text-right font-medium">Predio (m²)</th>
                <th scope="col" className="pb-1 pl-3 text-right font-medium">Ocupada (m²)</th>
                <th scope="col" className="pb-1 pr-1 pl-3 text-right font-medium">%</th>
              </tr>
            </thead>
            <tbody>
              {tabla.datos.map((fila) => (
                <FilaZona
                  key={fila.zona}
                  fila={fila}
                  resaltada={fila.zona === zonaSeleccionada}
                  abierta={fila.zona === desplegada}
                  onAlternar={() => setDesplegada((actual) => (actual === fila.zona ? null : fila.zona))}
                  establecimientos={establecimientos}
                  onElegir={onElegir}
                />
              ))}
            </tbody>
            <FilaTotal filas={tabla.datos} />
          </table>
          <div className="space-y-1 text-xs text-stone-500">
            <p>Áreas calculadas por PostGIS en UTM 20S (EPSG:32720).</p>
            <p>
              "Ocupada" suma los contornos de los establecimientos de cada zona, sin recortarlos con el límite del
              predio.
            </p>
          </div>
        </>
      )}
    </Herramienta>
  )
}

interface FilaZonaProps {
  fila: SuperficiesZona
  resaltada: boolean
  abierta: boolean
  onAlternar: () => void
  establecimientos: EstadoCapa<Establecimientos>
  onElegir: (codigo: string) => void
}

function FilaZona({ fila, resaltada, abierta, onAlternar, establecimientos, onElegir }: FilaZonaProps) {
  const vacia = fila.establecimientos === 0
  const idDetalle = `superficies-${fila.zona}`
  return (
    <>
      <tr className={`border-t border-stone-100 align-top ${resaltada ? 'bg-emerald-50' : ''}`}>
        <th scope="row" className="py-1.5 pl-1 text-left font-normal">
          {vacia ? (
            <span className="text-stone-800">{nombreCorto(fila.zona)}</span>
          ) : (
            // Despliega los establecimientos de la zona ordenados por área.
            <button
              type="button"
              onClick={onAlternar}
              aria-expanded={abierta}
              aria-controls={idDetalle}
              className="flex items-center gap-1 rounded text-left font-medium text-emerald-800 hover:underline tactil:min-h-11 focus-visible:outline-2 focus-visible:outline-emerald-700"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 20 20"
                className={`size-4 shrink-0 fill-current transition-transform motion-reduce:transition-none ${abierta ? 'rotate-90' : ''}`}
              >
                <path d="M7.2 4.8a1 1 0 0 1 1.4 0l4.5 4.5a1 1 0 0 1 0 1.4l-4.5 4.5a1 1 0 0 1-1.4-1.4L11 10 7.2 6.2a1 1 0 0 1 0-1.4Z" />
              </svg>
              {nombreCorto(fila.zona)}
            </button>
          )}
          <span className="block text-xs text-stone-500">
            {vacia ? 'Sin establecimientos relevados' : `${fila.con_superficie} de ${fila.establecimientos} con superficie`}
          </span>
        </th>
        <td className="py-1.5 pl-3 text-right whitespace-nowrap tabular-nums text-stone-800">
          {numero(fila.area_predio_m2)}
          <span className="block text-xs text-stone-500">{hectareas(fila.area_predio_m2)}</span>
        </td>
        {/* Sin establecimientos no hay superficie que medir: se dice, no se pone "0 m²". */}
        <td className="py-1.5 pl-3 text-right whitespace-nowrap tabular-nums text-stone-800">
          {vacia ? '—' : numero(fila.superficie_establecimientos_m2)}
        </td>
        <td className="py-1.5 pr-1 pl-3 text-right whitespace-nowrap tabular-nums text-stone-800">
          {vacia ? '—' : porcentaje(fila.superficie_establecimientos_m2, fila.area_predio_m2)}
        </td>
      </tr>
      {abierta && (
        <tr id={idDetalle}>
          <td colSpan={4} className="pb-2">
            <DetalleZona zona={fila.zona} establecimientos={establecimientos} onElegir={onElegir} />
          </td>
        </tr>
      )}
    </>
  )
}

function FilaTotal({ filas }: { filas: SuperficiesZona[] }) {
  const predio = filas.reduce((suma, f) => suma + f.area_predio_m2, 0)
  const ocupada = filas.reduce((suma, f) => suma + f.superficie_establecimientos_m2, 0)
  const total = filas.reduce((suma, f) => suma + f.establecimientos, 0)
  const conSuperficie = filas.reduce((suma, f) => suma + f.con_superficie, 0)
  return (
    <tfoot>
      <tr className="border-t border-stone-300 align-top font-medium text-stone-900">
        <th scope="row" className="py-1.5 pl-1 text-left">
          Total
          <span className="block text-xs font-normal text-stone-500">
            {conSuperficie} de {total} con superficie
          </span>
        </th>
        <td className="py-1.5 pl-3 text-right whitespace-nowrap tabular-nums">
          {numero(predio)}
          <span className="block text-xs font-normal text-stone-500">{hectareas(predio)}</span>
        </td>
        <td className="py-1.5 pl-3 text-right whitespace-nowrap tabular-nums">{numero(ocupada)}</td>
        <td className="py-1.5 pr-1 pl-3 text-right whitespace-nowrap tabular-nums">{porcentaje(ocupada, predio)}</td>
      </tr>
    </tfoot>
  )
}

// Establecimientos de una zona ordenados por área (los que no tienen superficie,
// al final). Tocar uno abre su ficha.
function DetalleZona({
  zona,
  establecimientos,
  onElegir,
}: {
  zona: ZonaCodigo
  establecimientos: EstadoCapa<Establecimientos>
  onElegir: (codigo: string) => void
}) {
  const superficies = useSuperficiesDeZona(zona)
  if (superficies?.estado === 'error' || establecimientos.estado === 'error') {
    const mensaje = superficies?.estado === 'error' ? superficies.mensaje : establecimientos.estado === 'error' ? establecimientos.mensaje : ''
    return <p className="text-sm text-red-800">No se pudo obtener el detalle: {mensaje}.</p>
  }
  if (superficies?.estado !== 'lista' || establecimientos.estado !== 'lista') {
    return <p className="text-sm text-stone-500">Cargando…</p>
  }

  const porCodigo = new Map(superficies.datos.features.map((f) => [f.properties.codigo, f.properties]))
  const filas = establecimientos.datos.features
    .filter((f) => f.properties.zona === zona)
    .map(({ properties: e }) => ({ ...e, superficie: porCodigo.get(e.codigo) ?? null }))
    .sort((a, b) => (b.superficie?.area_m2 ?? -1) - (a.superficie?.area_m2 ?? -1))
  const estimadas = filas.filter((f) => f.superficie && contornoDe(f.superficie.criterio) === 'estimado').length

  return (
    <div className="space-y-1">
      <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200">
        {filas.map((e) => (
          <li key={e.codigo}>
            <button
              type="button"
              onClick={() => onElegir(e.codigo)}
              className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-stone-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-700"
            >
              <CategoryMarker codigo={e.categoria} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-stone-900">
                  {e.nombre ?? <em className="text-stone-500">Sin nombre visible</em>}
                </span>
                <span className="block truncate text-xs text-stone-500">{e.codigo}</span>
              </span>
              <span className="shrink-0 text-right text-xs tabular-nums text-stone-700">
                {e.superficie ? metrosCuadrados(e.superficie.area_m2) : <em className="text-stone-500">sin superficie</em>}
                {e.superficie && contornoDe(e.superficie.criterio) === 'estimado' && (
                  <span className="block text-stone-500">estimado</span>
                )}
              </span>
            </button>
          </li>
        ))}
      </ul>
      {estimadas > 0 && (
        <p className="text-xs text-stone-500">
          {estimadas === 1 ? '1 contorno estimado' : `${estimadas} contornos estimados`} según conocimiento del lugar
          (borde punteado en el mapa); los demás siguen el contorno visible en la imagen.
        </p>
      )}
    </div>
  )
}
