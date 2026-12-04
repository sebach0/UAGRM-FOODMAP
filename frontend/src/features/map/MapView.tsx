import type { Feature, FeatureCollection } from 'geojson'
import { useMemo, useState } from 'react'
import { MapContainer, ScaleControl, TileLayer } from 'react-leaflet'
import './fixLeafletIcons'
import { CapaEstablecimientos, CapaSenderos, CapaSuperficies, CapaZonas, type InfoEstablecimiento } from './layers/Capas'
import AjusteTamano from './layers/AjusteTamano'
import CapaMasCercano from './layers/CapaMasCercano'
import CapaRadio from './layers/CapaRadio'
import CapaUbicacion from './layers/CapaUbicacion'
import EncuadreZona from './layers/EncuadreZona'
import EnfoqueSeleccion from './layers/EnfoqueSeleccion'
import { type CapaId, type Establecimientos, NOMBRE_CAPA, type Senderos, type Superficies, type Zonas } from './layers/tipos'
import { type EstadoCapa, useGeoJson } from './layers/useGeoJson'
import LocateButton from './LocateButton'
import MapLegend from './MapLegend'
import { CAPAS_URL, INITIAL_BOUNDS, OSM_ATTRIBUTION, OSM_MAX_ZOOM, OSM_TILE_URL, ZONAS, type ZonaSeleccion } from './mapConfig'
import type { Seleccion } from './seleccion'
import { posicionDe, type Ubicacion } from '../ubicacion/useUbicacion'
import type { EstadoMasCercano } from '../analisis/useMasCercano'
import type { EstadoRadio } from '../analisis/useRadio'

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

// Firma de lo que dibuja una capa: la zona y los códigos de sus elementos. Se usa
// como key (prop `filtro`) para recrear la capa cuando cambia lo que muestra.
// Corrige un defecto de la 6.6: con solo la zona en la key, al cambiar de zona la
// capa se recreaba al instante con los resultados de la zona anterior filtrados
// por la nueva (vacía) y, al llegar los resultados nuevos, la key ya no cambiaba:
// el mapa quedaba sin marcadores; lo mismo con el buscador y las categorías.
function firma(zona: string, capa: EstadoCapa<FeatureCollection>): string {
  if (capa.estado !== 'lista') return `${zona}:${capa.estado}`
  return `${zona}:${capa.datos.features.map((f) => String(f.properties?.codigo)).join(',')}`
}

interface MapViewProps {
  zona: ZonaSeleccion
  // Todos los establecimientos (tarea 6.3): nombre y categoría de cada superficie.
  establecimientosTodos: EstadoCapa<Establecimientos>
  // Resultados de la búsqueda y los filtros (tarea 6.6): los marcadores y las
  // superficies del mapa son los mismos que la lista del panel.
  resultados: EstadoCapa<Establecimientos>
  // Locales relevados en la zona, sin otros filtros (useBusqueda).
  relevadosEnZona: number | null
  // Establecimiento elegido y cómo elegir otro desde el mapa (tarea 6.4).
  seleccion: Seleccion | null
  onElegir: (codigo: string) => void
  // Ubicación del usuario (tarea 7.1), guardada en App.
  ubicacion: Ubicacion
  // Resultado del más cercano (tarea 7.3): línea hasta el local.
  masCercano: EstadoMasCercano
  // Búsqueda por radio (tarea 7.4): círculo alrededor de la ubicación.
  radio: EstadoRadio
}

export default function MapView({
  zona,
  establecimientosTodos,
  resultados,
  relevadosEnZona,
  seleccion,
  onElegir,
  ubicacion,
  masCercano,
  radio,
}: MapViewProps) {
  // Capas de la API (tarea 6.3): cada una se pide una vez, completa.
  const zonas = useGeoJson<Zonas>(CAPAS_URL.zonas)
  const senderosTodos = useGeoJson<Senderos>(CAPAS_URL.senderos)
  const superficiesTodas = useGeoJson<Superficies>(CAPAS_URL.superficies)

  // Capas filtradas por la zona elegida. Las zonas no se filtran: los tres
  // contornos dan contexto y la elegida se resalta (CapaZonas).
  // Establecimientos y superficies siguen además la búsqueda (tarea 6.6). Los
  // resultados ya vienen filtrados por zona desde la API; se vuelve a filtrar
  // aquí para que, mientras llega la respuesta de una zona nueva, no se vean los
  // de la anterior.
  const { senderos, superficies, establecimientos } = useMemo(() => {
    const todas = zona === 'TODAS'
    const codigos = resultados.estado === 'lista' ? new Set(resultados.datos.features.map((f) => f.properties.codigo)) : null
    return {
      senderos: filtrarCapa(senderosTodos, (f) => todas || f.properties?.zona === zona),
      superficies: filtrarCapa(
        superficiesTodas,
        (f) => (todas || zonaDeCodigo(f.properties?.codigo) === zona) && (!codigos || codigos.has(f.properties?.codigo)),
      ),
      establecimientos: filtrarCapa(resultados, (f) => todas || f.properties?.zona === zona),
    }
  }, [zona, senderosTodos, superficiesTodas, resultados])
  const [visibles, setVisibles] = useState<Visibilidad>(TODAS_VISIBLES)

  // Categoría y nombre de cada establecimiento por código, para el color y el
  // tooltip de su superficie.
  const infoEstablecimientos = useMemo(() => {
    const mapa = new Map<string, InfoEstablecimiento>()
    if (establecimientosTodos.estado === 'lista') {
      for (const { properties: p } of establecimientosTodos.datos.features) {
        mapa.set(p.codigo, { categoria: p.categoria, nombre: p.nombre })
      }
    }
    return mapa
  }, [establecimientosTodos])
  const elegido = seleccion?.codigo ?? null
  const posicion = posicionDe(ubicacion.ubicacion)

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

  // Mapa sin marcadores: se avisa para que no parezca un error. Si la zona no
  // tiene locales relevados (hoy, el Campo Universitario) se dice eso; si los
  // tiene pero la búsqueda no deja ninguno, se dice eso otro (tarea 6.6).
  const avisoSinMarcadores =
    !visibles.establecimientos || conteos.establecimientos !== 0 || relevadosEnZona === null
      ? null
      : relevadosEnZona === 0
        ? `No hay establecimientos relevados en ${ZONAS.find((z) => z.codigo === zona)?.nombre}.`
        : 'Ningún establecimiento coincide con la búsqueda y los filtros.'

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
        <EnfoqueSeleccion
          seleccion={seleccion}
          establecimientos={establecimientos.estado === 'lista' ? establecimientos.datos : null}
        />
        {/* filtro: al cambiar lo que muestra (zona, búsqueda, filtros) cada capa se
            redibuja. Los senderos solo dependen de la zona; marcadores y superficies,
            de los resultados, que llegan después (firma). */}
        {visibles.zonas && zonas.estado === 'lista' && <CapaZonas datos={zonas.datos} seleccion={zona} />}
        {visibles.senderos && senderos.estado === 'lista' && <CapaSenderos datos={senderos.datos} filtro={zona} />}
        {visibles.superficies && superficies.estado === 'lista' && (
          <CapaSuperficies
            datos={superficies.datos}
            establecimientos={infoEstablecimientos}
            elegido={elegido}
            onElegir={onElegir}
            filtro={firma(zona, superficies)}
          />
        )}
        {visibles.establecimientos && establecimientos.estado === 'lista' && (
          <CapaEstablecimientos
            datos={establecimientos.datos}
            elegido={elegido}
            onElegir={onElegir}
            filtro={firma(zona, establecimientos)}
          />
        )}
        {/* La ubicación no es una capa de datos: no está en la leyenda ni se filtra por zona. */}
        {posicion && <CapaUbicacion posicion={posicion} />}
        {/* Círculo de la búsqueda por radio; key: cada búsqueda vuelve a encuadrar. */}
        {radio.estado === 'lista' && <CapaRadio key={radio.id} desde={radio.desde} radio={radio.radio} />}
        {/* Línea del más cercano: solo mientras el resultado siga elegido (elegir
            otro local o una ubicación nueva la quitan). key: cada búsqueda
            vuelve a encuadrar, aunque el resultado sea el mismo. */}
        {masCercano.estado === 'encontrado' && masCercano.establecimiento.properties.codigo === elegido && (
          <CapaMasCercano key={masCercano.id} desde={masCercano.desde} establecimiento={masCercano.establecimiento} />
        )}
      </MapContainer>
      <MapLegend visibles={visibles} conteos={conteos} onAlternar={alternar} />
      <LocateButton estado={ubicacion.ubicacion.estado} onUbicar={ubicacion.ubicar} />
      {/* Avisos sobre el mapa: en móvil, por encima de la escala y la atribución. */}
      <div className="pointer-events-none absolute bottom-38 left-1/2 z-[1000] flex w-max max-w-[calc(100%-1rem)] -translate-x-1/2 flex-col items-center gap-2 md:bottom-8">
        {errores.length > 0 && (
          <div role="alert" className="rounded bg-red-100 px-4 py-2 text-sm text-red-800 shadow">
            No se pudo cargar: {errores.join('; ')}.
          </div>
        )}
        {/* Error de ubicación (tarea 7.1): se puede cerrar; Análisis también lo muestra. */}
        {ubicacion.ubicacion.estado === 'error' && (
          <div role="alert" className="pointer-events-auto flex items-start gap-2 rounded bg-white/95 py-2 pr-2 pl-4 text-sm text-stone-800 shadow">
            <span>{ubicacion.ubicacion.mensaje}</span>
            <button
              type="button"
              onClick={ubicacion.descartarError}
              aria-label="Cerrar aviso de ubicación"
              className="-my-1 shrink-0 rounded px-1.5 text-lg leading-none text-stone-500 hover:bg-stone-100 hover:text-stone-800 tactil:min-h-11 tactil:min-w-11 focus-visible:outline-2 focus-visible:outline-emerald-700"
            >
              ×
            </button>
          </div>
        )}
        <div role="status" aria-live="polite">
          {avisoSinMarcadores && (
            <p className="rounded bg-white/95 px-4 py-2 text-sm text-stone-700 shadow">{avisoSinMarcadores}</p>
          )}
        </div>
      </div>
    </div>
  )
}
