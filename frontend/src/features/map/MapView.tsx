import type { Feature, FeatureCollection } from 'geojson'
import { useMemo, useState } from 'react'
import { MapContainer, ScaleControl, TileLayer } from 'react-leaflet'
import './fixLeafletIcons'
import { CapaEstablecimientos, CapaSenderos, CapaSuperficies, CapaZonas } from './layers/Capas'
import AjusteTamano from './layers/AjusteTamano'
import EncuadreZona from './layers/EncuadreZona'
import { type CapaId, type Establecimientos, NOMBRE_CAPA, type Senderos, type Superficies, type Zonas } from './layers/tipos'
import { type EstadoCapa, useGeoJson } from './layers/useGeoJson'
import LocateButton from './LocateButton'
import MapLegend from './MapLegend'
import { CAPAS_URL, INITIAL_BOUNDS, OSM_ATTRIBUTION, OSM_MAX_ZOOM, OSM_TILE_URL, ZONAS, type ZonaSeleccion } from './mapConfig'
import type { CategoriaCodigo } from './symbology'

export type Visibilidad = Record<CapaId, boolean>

const TODAS_VISIBLES: Visibilidad = { establecimientos: true, superficies: true, senderos: true, zonas: true }

// Lo que muestra la leyenda junto al nombre de cada capa.
export type Conteo = number | 'cargando' | 'error'

function cantidad(capa: EstadoCapa<FeatureCollection>): Conteo {
  return capa.estado === 'lista' ? capa.datos.features.length : capa.estado
}

// Filtro por zona (tarea 6.5): deja solo los elementos que cumplen la condición.
// Si la capa todavía carga o falló, la devuelve igual.
function filtrarCapa<T extends FeatureCollection>(capa: EstadoCapa<T>, incluir: (f: Feature) => boolean): EstadoCapa<T> {
  if (capa.estado !== 'lista') return capa
  return { estado: 'lista', datos: { ...capa.datos, features: capa.datos.features.filter(incluir) } }
}

// La zona de una superficie es el prefijo de su código (MOD-001 → MOD): el
// formato del código lo garantizan el validador del levantamiento y el modelo
// Establecimiento (tarea 5.1).
const zonaDeCodigo = (codigo: unknown) => String(codigo).slice(0, 3)

interface MapViewProps {
  zona: ZonaSeleccion
  // Se cargan en App porque también los usa el panel (tarea 6.3).
  establecimientosTodos: EstadoCapa<Establecimientos>
}

export default function MapView({ zona, establecimientosTodos }: MapViewProps) {
  // Capas de la API (tarea 6.3): cada una se pide una vez, completa.
  const zonas = useGeoJson<Zonas>(CAPAS_URL.zonas)
  const senderosTodos = useGeoJson<Senderos>(CAPAS_URL.senderos)
  const superficiesTodas = useGeoJson<Superficies>(CAPAS_URL.superficies)

  // Capas filtradas por la zona elegida. Las zonas no se filtran: los tres
  // contornos dan contexto y la elegida se resalta (CapaZonas).
  const { senderos, superficies, establecimientos } = useMemo(() => {
    const todas = zona === 'TODAS'
    return {
      senderos: filtrarCapa(senderosTodos, (f) => todas || f.properties?.zona === zona),
      superficies: filtrarCapa(superficiesTodas, (f) => todas || zonaDeCodigo(f.properties?.codigo) === zona),
      establecimientos: filtrarCapa(establecimientosTodos, (f) => todas || f.properties?.zona === zona),
    }
  }, [zona, senderosTodos, superficiesTodas, establecimientosTodos])
  const [visibles, setVisibles] = useState<Visibilidad>(TODAS_VISIBLES)

  // Categoría de cada establecimiento por código, para colorear su superficie.
  const categorias = useMemo(() => {
    const mapa = new Map<string, CategoriaCodigo>()
    if (establecimientosTodos.estado === 'lista') {
      for (const f of establecimientosTodos.datos.features) mapa.set(f.properties.codigo, f.properties.categoria)
    }
    return mapa
  }, [establecimientosTodos])

  const estados = { establecimientos, superficies, senderos, zonas }
  const conteos = {
    establecimientos: cantidad(establecimientos),
    superficies: cantidad(superficies),
    senderos: cantidad(senderos),
    zonas: cantidad(zonas),
  }
  const errores = (Object.keys(estados) as CapaId[]).flatMap((id) => {
    const capa = estados[id]
    return capa.estado === 'error' ? [`${NOMBRE_CAPA[id]} (${capa.mensaje})`] : []
  })

  const alternar = (id: CapaId) => setVisibles((v) => ({ ...v, [id]: !v[id] }))

  // Zona sin establecimientos relevados (hoy, el Campo Universitario): se
  // avisa para que el mapa vacío no parezca un error.
  const sinEstablecimientos =
    zona !== 'TODAS' && visibles.establecimientos && conteos.establecimientos === 0
      ? ZONAS.find((z) => z.codigo === zona)?.nombre
      : null

  return (
    <div className="relative h-full w-full">
      {/* zoomSnap 0,25: el encuadre puede usar niveles de zoom intermedios. Con
          niveles enteros, si el predio no entra en uno, Leaflet baja uno entero
          y el predio se ve a la mitad (en celulares en horizontal ocupaba el 4 %
          del mapa, tarea 6.8). Los botones de zoom siguen saltando de a 1. */}
      <MapContainer bounds={INITIAL_BOUNDS} zoomSnap={0.25} className="h-full w-full">
        <TileLayer url={OSM_TILE_URL} attribution={OSM_ATTRIBUTION} maxZoom={OSM_MAX_ZOOM} />
        {/* Escala métrica: en un SIG, el mapa debe indicar su escala. */}
        <ScaleControl position="bottomleft" imperial={false} />
        <AjusteTamano />
        <EncuadreZona zona={zona} />
        {/* filtro={zona}: al cambiar de zona cada capa se redibuja con los datos filtrados. */}
        {visibles.zonas && zonas.estado === 'lista' && <CapaZonas datos={zonas.datos} seleccion={zona} />}
        {visibles.senderos && senderos.estado === 'lista' && <CapaSenderos datos={senderos.datos} filtro={zona} />}
        {visibles.superficies && superficies.estado === 'lista' && (
          <CapaSuperficies datos={superficies.datos} categorias={categorias} filtro={zona} />
        )}
        {visibles.establecimientos && establecimientos.estado === 'lista' && (
          <CapaEstablecimientos datos={establecimientos.datos} filtro={zona} />
        )}
      </MapContainer>
      <MapLegend visibles={visibles} conteos={conteos} onAlternar={alternar} />
      <LocateButton />
      {/* Avisos sobre el mapa: en móvil, por encima de la escala y la atribución. */}
      <div className="pointer-events-none absolute bottom-38 left-1/2 z-[1000] flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 flex-col items-center gap-2 md:bottom-8">
        {errores.length > 0 && (
          <div role="alert" className="rounded bg-red-100 px-4 py-2 text-sm text-red-800 shadow">
            No se pudo cargar: {errores.join('; ')}.
          </div>
        )}
        <div role="status" aria-live="polite">
          {sinEstablecimientos && (
            <p className="rounded bg-white/95 px-4 py-2 text-sm text-stone-700 shadow">
              No hay establecimientos relevados en {sinEstablecimientos}.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
