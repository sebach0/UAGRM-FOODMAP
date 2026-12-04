# Diseño de la interfaz — UAGRM FoodMap (tarea 6.1)

**Fecha:** 2026-12-03 · **Estado:** aprobado por el autor (2026-12-03).

Este documento define cómo se ve y se organiza la aplicación web pública (módulos M01 a M05). La administración (M06) usa Django Admin (tarea 5.3) y no forma parte de este diseño.

La maqueta navegable está en el propio frontend (`npm run dev` → <http://localhost:5173>). Su contenido es **ficticio** (prefijo `[FICTICIO]`) y sus controles todavía no buscan, filtran ni calculan: cada parte indica la tarea que la implementa.

> **Casos de uso.** La tarea 1.3 menciona CU-01 a CU-12, pero la lista no quedó escrita en el repositorio. Este diseño se apoya en los módulos M01–M05 (`docs/ARCHITECTURE.md`) y en las tareas 6.2 a 7.5 del ROADMAP. Los casos de uso se redactaron después, en la tarea 8.1, a partir de lo construido: `docs/requirements/casos_de_uso.md`.

---

## 1. Usuario y objetivos

El usuario principal es un **visitante de la comunidad universitaria** (estudiante, docente o personal), casi siempre desde el celular y dentro del campus, que quiere:

1. ver dónde hay lugares de comida en el predio donde está;
2. encontrar uno por nombre o por tipo (comedor, cafetería…);
3. saber si está abierto, cuánto cuesta y cómo es (horarios, precios, foto);
4. saber cuál le queda más cerca o cuáles hay a cierta distancia.

Por eso el diseño es **primero móvil** y el mapa ocupa casi toda la pantalla.

## 2. Estructura de la pantalla

### Escritorio (≥ 768 px)

```
┌──────────────────────────────────────────────────────────────────────────┐
│ UAGRM FoodMap  Lugares de comida…   [Todas|Módulos|Campo|Vallecitos]  ●API  Datos ficticios │
├────────────────────┬─────────────────────────────────────────────────────┤
│ Explorar│Ficha│Análisis │ [+]                              ┌───────────────┐ │
│────────────────────│ [−]                              │ Leyenda y capas│ │
│ (aviso de maqueta) │ [◎] mi ubicación                 │ ☑ Establecim. │ │
│ [Buscar…        ]  │                                  │ ☑ Superficies │ │
│ Categorías:        │              MAPA                │ ☑ Senderos    │ │
│ (●Comedor)(●Cafe…) │                                  │ ☑ Zonas       │ │
│ 3 resultados       │                                  └───────────────┘ │
│ ● Nombre      — m  │                                                     │
│ ● Nombre      — m  │ ├── 200 m ──┤                  © OpenStreetMap      │
└────────────────────┴─────────────────────────────────────────────────────┘
   panel fijo de 384 px
```

### Móvil (< 768 px)

```
┌──────────────────────────┐        ┌──────────────────────────┐
│ UAGRM FoodMap  Datos fict.│        │ UAGRM FoodMap  Datos fict.│
│ [Todas|Módulos|Campo|Val.]│        │ [Todas|Módulos|Campo|Val.]│
├──────────────────────────┤        ├──────────────────────────┤
│[+]        [Leyenda ▾]    │        │[+]        [Leyenda ▾]    │
│[−]                       │        │         MAPA             │
│[◎]                       │        │ ├─200 m─┤                │
│          MAPA            │        ╞══════════════════════════╡
│                          │        │  ── Ocultar panel        │
│ ├─200 m─┤   © OSM        │        │ Explorar│Ficha│Análisis   │
╞══════════════════════════╡        │ [Buscar…]                │
│  ── Buscar lugares de comida │    │ ● Nombre            — m  │
└──────────────────────────┘        └──────────────────────────┘
   hoja plegada (56 px)                hoja abierta (60 % de alto)
```

- **Encabezado:** nombre, selector de zona y avisos. En móvil el selector baja a una segunda fila y el estado de la API se oculta (es información técnica); el aviso de **datos ficticios** se ve siempre (política de datos de `CLAUDE.md`).
- **Panel:** en escritorio es una columna fija a la izquierda, que se oculta con el botón del encabezado; en móvil, una hoja que se desliza desde abajo. Plegada solo muestra su barra, así el mapa ocupa casi toda la pantalla. Escape la cierra.

**Adaptación a móviles (tarea 6.8):**

- **Pantallas táctiles o angostas** (variante `tactil:` de Tailwind: `pointer: coarse` o < 768 px): los controles miden al menos 44 px (selector de zona, zoom, mi ubicación, leyenda y sus casillas, pestañas, categorías, buscador). Con mouse en escritorio conservan su tamaño.
- **Celular en horizontal** (≥ 768 px de ancho pero poco alto): usa la distribución de escritorio; la leyenda empieza plegada (pantallas de menos de 600 px de alto) y el panel se puede ocultar para que el mapa ocupe todo el ancho.
- **Encuadre:** mide en el momento lo que tapa el mapa (leyenda, zoom, hoja) y usa niveles de zoom intermedios (de a 0,25), así el predio se ve lo más grande posible.
- **Buscador:** letra de 16 px en móvil (con menos, Safari de iPhone amplía la página al tocarlo).
- **Zonas seguras:** `viewport-fit=cover` y márgenes `env(safe-area-inset-*)` en el encabezado y la hoja (muesca y barra de inicio del iPhone).
- No se implementa arrastrar la hoja con el dedo: se abre y se cierra tocando su barra (posible mejora).
- **Mapa:** zoom y "mi ubicación" arriba a la izquierda; leyenda arriba a la derecha (plegada en móvil); escala métrica abajo a la izquierda y atribución abajo a la derecha. En móvil, la escala y la atribución suben 56 px para no quedar bajo la hoja.
- **Vista inicial:** los límites de Módulos (`ZONAS[0]` en `mapConfig.ts`), donde están 11 de los 13 establecimientos. Vallecitos queda a ~10 km; con los tres predios a la vez, los establecimientos se verían demasiado pequeños.

## 3. Panel: pestañas y contenido

| Pestaña | Contenido | Tarea que lo implementa |
|---|---|---|
| **Explorar** | Buscador (nombre o referencia), filtros por categoría (botones que se activan y desactivan) y lista de resultados con marcador, nombre, categoría, zona y distancia. Al elegir uno se abre su ficha. | 6.6 (buscar y filtrar), 6.3 (datos), 7.2 (distancia) |
| **Ficha** | Marcador y nombre (o "Sin nombre visible"), categoría y código, foto de la fachada (o "Sin fotografía disponible"), referencia, zona y sector, distancia, horarios agrupados, precios referenciales con fecha de consulta, superficie en m² con su tipo de contorno y confianza, detalles con valor (oferta, cobertura, capacidad, atiende en vacaciones), notas del levantamiento (plegadas), estado de validación y fuente con la fecha del levantamiento. | 6.3, 6.7 |
| **Análisis** | Más cercano, búsqueda por radio (50 a 1000 m) y tabla de superficies por zona. Aviso: la ubicación se pide con permiso y las medidas se calculan en EPSG:32720. | 7.1 a 7.5 |

Reglas de contenido:

- **Dato desconocido**: se escribe en gris e itálica ("Horario sin datos.", "No se registraron precios."), nunca se inventa (política de datos).
- **Horarios**: se agrupan los días seguidos con el mismo horario ("Lunes a viernes · 11:30–14:30") para que la tabla sea corta; el modelo guarda una franja por día (tarea 5.1). Un día sin franjas corta el grupo y se resume en "Otros días: sin horario registrado." — nunca "Cerrado", porque no se sabe (tarea 6.7, `features/panel/horarios.ts`).
- **Precios**: siempre con la fecha de consulta y la nota "Pueden cambiar".
- **Más cercano** (tarea 7.3): selector de categoría ("Cualquier categoría" o una de las cuatro) y botón, desactivado sin ubicación. Busca en las tres zonas. El resultado se muestra en una tarjeta (ícono, nombre, categoría, zona, distancia y "Ver ficha"), queda elegido y en el mapa se dibuja una línea punteada desde la ubicación con la distancia en un tooltip permanente; el mapa encuadra los dos puntos. Elegir otro local o actualizar la ubicación quita la línea. Sin resultados: "No hay kioscos o snacks relevados.".
- **Búsqueda por radio** (tarea 7.4): deslizador de 50 a 1000 m (paso 50, 300 por defecto), selector de categoría y botón "Buscar dentro del radio", desactivado sin ubicación. Resultado: "7 resultados a menos de 300 m" (con " · Cafetería" si se filtró) y la lista ordenada por distancia (ícono, nombre, categoría, código y distancia); tocar una fila abre su ficha. Sin resultados: "Ningún establecimiento a menos de 50 m.". En el mapa, círculo punteado verde con la etiqueta "Radio de 300 m" y encuadre del círculo. "Quitar" borra el círculo y la lista; actualizar la ubicación también. Notas: "3 están ocultos en el mapa por los filtros de Explorar." y, con precisión baja, "el radio es aproximado" (las distancias llevan "≈").
- **Distancias** (tarea 7.2): las calcula PostGIS en EPSG:32720, en línea recta (no por los senderos). Metros enteros hasta 1 km ("155 m") y kilómetros con un decimal desde ahí ("9,9 km"); con una ubicación de precisión baja, "≈" delante. Con la ubicación activa la lista se ordena por distancia y el contador lo dice ("· por distancia"); sin ubicación la lista no muestra la columna y la ficha ofrece "Activar mi ubicación".
- **Tabla de superficies** (tarea 7.5): columnas Zona (con "11 de 11 con superficie" debajo), Predio (m², con hectáreas debajo), Ocupada (m²) y % del predio, más una fila Total; la zona del selector se resalta. Sin establecimientos: "Sin establecimientos relevados" y "—", nunca "0 m²". Tocar una zona despliega sus establecimientos ordenados por área (ícono, nombre, código, m² y "estimado" si corresponde) y una nota con los contornos estimados; tocar uno abre su ficha. Notas de método: áreas de PostGIS en EPSG:32720 y suma sin recortar con el límite del predio.
- **Superficie**: el área va acompañada de cómo se obtuvo ("contorno visible en la imagen" o "estimado") para no dar una precisión que no tiene (ADR-36). Visible o estimado sale del **criterio** de trazado, no de la confianza: MOD-008 y MOD-009 son estimados con confianza alta (tarea 6.7).
- **Detalles**: solo se listan los atributos con valor; un campo vacío del levantamiento no se muestra.
- **Fotografía**: se muestra la de la fachada (si no hay, la primera), con texto alternativo "Fachada de …"; al tocarla se abre completa en otra pestaña.

## 4. Simbología del mapa

Definida en `frontend/src/features/map/symbology.ts`, que usan la leyenda y las capas reales (desde la 6.2). El establecimiento elegido (6.4) se dibuja con un marcador de 40 px en vez de 32 y un anillo `emerald-800`; su superficie, con borde de 4 px.

### Establecimientos (puntos)

| Categoría | Color | Ícono |
|---|---|---|
| Comedor universitario | `#D55E00` (bermellón) | tenedor y cuchillo |
| Cafetería | `#0072B2` (azul) | taza |
| Restaurante o pensión | `#CC79A7` (rosa violáceo) | campana de plato |
| Kiosco o snack | `#E69F00` (naranja) | toldo de local |

- Colores de la paleta **Okabe-Ito**, diseñada para distinguirse con daltonismo. Se comprobaron con un validador de paletas (comparando **todos** los pares, porque en el mapa cualquier categoría puede quedar junto a otra):
  - separación con daltonismo simulado: mínimo ΔE 9,6 (protanopia, rosa ↔ azul) y 8,5 (tritanopia); objetivo ≥ 8: **cumple**;
  - separación con visión normal: mínimo ΔE 15,6 (naranja ↔ bermellón); mínimo 15: **cumple**;
  - contraste con fondo blanco: el naranja queda en 2,25:1 (< 3:1), **aviso**.
- Por ese aviso, **el color nunca es la única pista**: cada marcador lleva un ícono distinto, un borde blanco de 2 px (lo separa del mapa base y de otros marcadores) y la categoría aparece escrita en la leyenda, la lista y la ficha.
- El ícono es oscuro (`stone-900`) porque contrasta con los cuatro colores; el blanco no se leería sobre el naranja ni el rosa.
- Orden y color fijos: un filtro nunca cambia el color de una categoría.

### Superficies, senderos y zonas

| Capa | Estilo | Motivo |
|---|---|---|
| Superficie (contorno visible) | Relleno del color de su categoría al 25 %, borde continuo de 2 px | Se asocia al punto por color sin tapar el mapa base. |
| Superficie (contorno estimado) | Igual, con borde punteado | Muestra con honestidad que el contorno es estimado: criterio "estimado según conocimiento del lugar", sea cual sea la confianza (ADR-36; corregido en la 6.7, antes se deducía de la confianza). |
| Sendero peatonal | Línea gris oscura de 2 px | — |
| Sendero vehicular interno | Línea gris más oscura de 4,5 px, 70 % de opacidad | El **ancho** distingue el tipo, así se mantiene en escala de grises o impreso. |
| Zona universitaria | Solo contorno verde (`#065f46`, el de la marca), 2,5 px, sin relleno | No tapa el mapa base ni los establecimientos. |

La leyenda también es el **control de capas**: cada grupo tiene su casilla para mostrarlo u ocultarlo y la cantidad de elementos (tarea 6.2).

**Reparto entre tareas** (decidido en la 6.2): la **6.2** dibuja las 4 capas con esta simbología a partir de una copia local de `gis/geojson/` y conecta la leyenda; la **6.4**, después de la API (6.3), agrega la interacción: tooltip, clic en un marcador que abre la ficha y resaltado del elegido. Se usa una sola caja en vez de la leyenda y el control de capas de Leaflet por separado, para ocupar menos espacio en móvil.

**Búsqueda y filtros (tarea 6.6):** el texto busca en el nombre y la referencia sin distinguir tildes ni mayúsculas; los botones de categoría se combinan con O; texto, categorías y la zona del encabezado se combinan con Y. La API filtra (`/api/establecimientos/?zona=&categoria=&q=`), con una pausa de 300 ms al escribir. El contador "N resultados" se anuncia (`role="status"`). Sin resultados: "Ningún establecimiento coincide…" con **Limpiar filtros** y **Buscar en todas las zonas**; sin categorías activas: "Activa al menos una categoría". Los marcadores y superficies del mapa muestran solo los resultados.

**Interacción del mapa (tarea 6.4):**

| Capa | Tooltip (cursor, foco o toque) | Clic o toque |
|---|---|---|
| Establecimientos | Nombre (o "Sin nombre visible") · categoría · código | Abre la Ficha y lo resalta |
| Superficies | Nombre y código · superficie en m² · contorno visible o estimado (confianza) | Abre la Ficha de su establecimiento |
| Senderos | Sendero peatonal o vía vehicular interna · longitud en m · nombre si lo tiene | — |
| Zonas | Nombre · área del predio en m² (al pasar por el contorno) | — |

- Elegir en el mapa abre el panel en la Ficha (en móvil, abre la hoja; en escritorio, muestra el panel si estaba oculto). Elegir en la lista marca la fila (`aria-current`) y desplaza el mapa lo justo para mostrar el local (`panInside`, sin cambiar el zoom, sin quedar bajo la leyenda ni la hoja). Si el local es de otra zona, el selector cambia a la suya.
- Teclado: los marcadores se alcanzan con Tab, muestran su tooltip al recibir el foco y Enter o la barra espaciadora abren la ficha. Su nombre accesible es `aria-label` (antes `title`, que mostraba un segundo globo junto al tooltip).
- Los textos de los tooltips se arman con nodos de texto, no con HTML.

## 5. Controles del mapa

| Control | Ubicación | Tarea |
|---|---|---|
| Zoom | Arriba a la izquierda (el de Leaflet) | ya existe |
| Mi ubicación | Debajo del zoom, mismo aspecto. Pide la ubicación (el navegador pregunta el permiso); late mientras busca y el centro se rellena en verde cuando está activa; tocarlo de nuevo la actualiza. El mapa se acerca al punto y su círculo de precisión | 7.1 |
| Leyenda y capas | Arriba a la derecha; abierta en escritorio, plegada en móvil | 6.1 (leyenda), 6.2 (capas) |
| Escala métrica | Abajo a la izquierda, sin unidades imperiales | 6.1 |
| Atribución | Abajo a la derecha. OSM siempre; Esri cuando se muestran las superficies (ADR-36) | 6.1, 6.4 |
| Selector de zona | Encabezado: Todas · Módulos · Campo · Vallecitos. Centra el mapa en el predio y filtra sus capas; la zona elegida se resalta y las otras se atenúan. Si la zona no tiene establecimientos, lo avisa | 6.5 (mapa), 6.6 (lista del panel) |

## 6. Estados de la interfaz

| Situación | Qué se muestra |
|---|---|
| Cargando datos | Texto "Cargando…" en la lista; el mapa base se ve igual. |
| Error de la API | Mensaje en rojo sobre el mapa con lo que falló y sin datos inventados (como hoy con la capa de prueba). |
| Sin resultados | "No hay establecimientos con esos filtros" y botón para limpiarlos (6.6). |
| Ficha sin elegir | "Elige un establecimiento en la lista o en el mapa para ver su ficha." |
| Ubicación denegada o no disponible | Aviso sobre el mapa, que se puede cerrar, y el mismo mensaje en el bloque "Tu ubicación" de Análisis, con el botón "Intentar de nuevo". Casos: permiso denegado (cómo activarlo desde el ícono de configuración del sitio, a la izquierda de la dirección; en `localhost` y en las versiones recientes de Chrome no es un candado), conexión no segura (celular por HTTP en desarrollo), sin señal o tiempo agotado. No se muestran distancias (7.1). |
| Ubicación con precisión baja (> 100 m) | Tooltip del punto y Análisis avisan que las distancias serán aproximadas (p. ej. una computadora sin GPS). |

## 7. Estilo visual

- **Color de marca:** verde esmeralda (`emerald-700` en el encabezado, `emerald-800` en textos activos), el que ya tenía el proyecto. Textos en la escala `stone` (gris cálido).
- **Avisos:** ámbar (datos ficticios, maqueta); rojo solo para errores.
- **Tipografía:** la del sistema (sin fuentes externas); números con cifras de ancho fijo (`tabular-nums`) en horarios, precios y superficies.
- **Formato de números:** español de Bolivia (`es-BO`): `120,5 m²`, `Bs 10,00`.
- **Colores en código:** la paleta de categorías está en `symbology.ts` (no como variables de Tailwind) porque Leaflet necesita los valores en JavaScript para dibujar las capas.

## 8. Accesibilidad

- Contraste de textos ≥ 4,5:1: el gris más claro usado en textos es `stone-500` (4,8:1 sobre blanco) y el blanco sobre `emerald-700` da 5,5:1. Los botones desactivados usan un gris más claro (WCAG no exige contraste a los controles desactivados).
- Todo se usa con teclado: las pestañas siguen el patrón de WAI-ARIA (`tablist`, flechas izquierda y derecha), el selector de zona son botones de radio y los filtros indican su estado con `aria-pressed`.
- Contorno de foco visible en todos los controles.
- Íconos decorativos ocultos a los lectores de pantalla (`aria-hidden`); el texto lleva la información.
- La lista del panel es la **vista en texto** del mapa: todo lo que se ve en el mapa también se puede leer ahí.

## 9. Componentes

```
App
├── AppHeader                    features/layout/
│   ├── ZoneSelector
│   └── ApiStatus                features/health/ (tarea 2.9)
├── SidePanel                    features/panel/   (columna o hoja móvil)
│   ├── ExploreTab
│   ├── DetailTab
│   └── AnalysisTab
└── MapView                      features/map/
    ├── MapLegend  (usa CategoryMarker y symbology.ts)
    ├── LocateButton
    └── CapaUbicacion            features/map/layers/ (punto y círculo de precisión, 7.1)
```

La ubicación (`features/ubicacion/useUbicacion.ts`, tarea 7.1) se guarda en `App`, como la selección: la usan el mapa, Análisis y, desde la 7.2, las distancias.

Los datos ficticios de la maqueta (`features/panel/maqueta.ts`) se eliminaron en la tarea 6.3: desde entonces la lista de Explorar y la Ficha se cargan desde la API (`/api/establecimientos/` y `/api/establecimientos/{codigo}/`).

## 10. Fuera de este diseño

Pedidos, pagos, calificaciones, navegación giro a giro y cuentas de usuario (fuera de alcance, `CLAUDE.md` sección 8). Un indicador de "abierto ahora" sería útil, pero no está en el ROADMAP; en la 6.7 se dejó para la fase 7. Con días sin horario registrado no debe decir "cerrado" sin saberlo.
