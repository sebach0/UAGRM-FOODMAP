# Casos de uso — UAGRM FoodMap

**Tarea:** 8.1 · **Fecha:** 2026-12-04.

> **Origen.** La tarea 1.3 nombró los casos de uso CU-01 a CU-12, pero su lista no quedó escrita en el repositorio. Este documento los redacta en la tarea 8.1 a partir de los módulos M01–M06 (`docs/ARCHITECTURE.md`) y de las funciones construidas en las fases 5 a 7, para que las pruebas funcionales (`docs/tests/pruebas_funcionales.md`) tengan una base escrita. No son una copia de la lista original.

## 1. Actores

| Actor | Descripción |
|---|---|
| Visitante | Cualquier persona de la comunidad universitaria (estudiante, docente, personal) o externa que consulta el SIG desde un navegador, en computadora o celular. No necesita cuenta. |
| Administrador | Persona autorizada que mantiene los datos en Django Admin. Necesita una cuenta de administrador. |

## 2. Resumen

| CU | Nombre | Actor | Módulo | Tareas que lo implementan |
|---|---|---|---|---|
| CU-01 | Explorar el mapa y sus capas | Visitante | M01 | 6.2, 6.4 |
| CU-02 | Cambiar de zona universitaria | Visitante | M03 | 6.5 |
| CU-03 | Buscar un establecimiento | Visitante | M04 | 6.6 |
| CU-04 | Filtrar por categoría | Visitante | M04 | 6.6 |
| CU-05 | Seleccionar un establecimiento | Visitante | M01, M02 | 6.4 |
| CU-06 | Consultar la ficha de un establecimiento | Visitante | M02 | 6.3, 6.7 |
| CU-07 | Obtener mi ubicación | Visitante | M05 | 7.1 |
| CU-08 | Ver distancias y ordenar por cercanía | Visitante | M05 | 7.2 |
| CU-09 | Encontrar el establecimiento más cercano | Visitante | M05 | 7.3 |
| CU-10 | Buscar establecimientos dentro de un radio | Visitante | M05 | 7.4 |
| CU-11 | Consultar la tabla de superficies | Visitante | M05 | 7.5 |
| CU-12 | Administrar la información | Administrador | M06 | 5.3, 5.4 |

Requisito transversal: todos los casos del visitante funcionan en computadora (panel lateral) y en celular (hoja inferior que se despliega sobre el mapa).

## 3. Casos de uso del visitante

### CU-01 — Explorar el mapa y sus capas

- **Precondición:** la API está disponible.
- **Flujo principal:**
  1. El visitante abre la aplicación.
  2. El sistema muestra el mapa base de OpenStreetMap encuadrado en la zona inicial (Módulos) con cuatro capas: establecimientos (marcadores por categoría), superficies (contornos), senderos y límites de los predios.
  3. El sistema muestra la leyenda con la simbología y la cantidad de elementos de cada capa.
  4. El visitante activa o desactiva capas desde la leyenda; el mapa las muestra u oculta.
  5. El visitante pasa el cursor (o toca) un predio, un sendero o una superficie; el sistema muestra un tooltip con su nombre y su medida calculada por PostGIS (área o longitud).
  6. El visitante acerca, aleja y desplaza el mapa; la escala gráfica se actualiza.
- **Flujos alternos:**
  - A1. La API no responde: el encabezado indica que no hay conexión y el mapa avisa qué capas no se pudieron cargar; el mapa base sigue visible.
- **Postcondición:** el visitante ve los lugares de comida sobre el mapa con su simbología.

### CU-02 — Cambiar de zona universitaria

- **Precondición:** CU-01.
- **Flujo principal:**
  1. El visitante elige una zona en el selector del encabezado (Todas, Módulos, Campo o Vallecitos).
  2. El sistema encuadra el mapa en el predio elegido.
  3. El sistema muestra en el mapa y en la lista de Explorar solo los establecimientos, superficies y senderos de esa zona, y actualiza las cantidades de la leyenda.
- **Flujos alternos:**
  - A1. La zona no tiene establecimientos relevados (Campo): la lista dice "No hay establecimientos relevados en Campo Universitario." y ofrece buscar en todas las zonas.
- **Postcondición:** el mapa y la lista corresponden a la zona elegida.

### CU-03 — Buscar un establecimiento

- **Precondición:** CU-01.
- **Flujo principal:**
  1. El visitante escribe parte del nombre o de la referencia de ubicación en el buscador de Explorar.
  2. El sistema consulta la API con el texto y la zona elegida.
  3. El sistema muestra en la lista y en el mapa solo los establecimientos que coinciden, con su cantidad.
- **Flujos alternos:**
  - A1. Ningún establecimiento coincide: la lista dice "Ningún establecimiento coincide con la búsqueda y los filtros." y ofrece limpiar los filtros.
  - A2. Coinciden establecimientos de otra zona: el visitante usa "Buscar en todas las zonas".
- **Postcondición:** la lista y el mapa muestran los mismos establecimientos.

### CU-04 — Filtrar por categoría

- **Precondición:** CU-01.
- **Flujo principal:**
  1. El visitante activa o desactiva categorías (comedor universitario, cafetería, restaurante o pensión, kiosco o snack) en Explorar.
  2. El sistema muestra en la lista y en el mapa solo los establecimientos de las categorías activas; el filtro se combina con la zona y el texto de búsqueda.
  3. El visitante usa "Limpiar filtros" para volver a ver todos.
- **Flujos alternos:**
  - A1. Ninguno cumple los filtros: igual que CU-03 A1.
- **Postcondición:** la lista y el mapa muestran los mismos establecimientos.

### CU-05 — Seleccionar un establecimiento

- **Precondición:** CU-01.
- **Flujo principal:**
  1. El visitante toca un marcador o una superficie en el mapa, o una fila de la lista de Explorar.
  2. El sistema resalta el marcador elegido, centra el mapa en él si no está a la vista y abre la pestaña Ficha (en celular, despliega la hoja).
- **Flujos alternos:**
  - A1. El establecimiento está en otra zona que la elegida: el selector cambia a su zona.
- **Postcondición:** hay un establecimiento elegido y su ficha está abierta.

### CU-06 — Consultar la ficha de un establecimiento

- **Precondición:** CU-05.
- **Flujo principal:**
  1. El sistema muestra la ficha: nombre, categoría, zona y código; fotografía de la fachada; ubicación (sector y referencia); horarios agrupados por días; precios referenciales con su fecha de consulta; superficie en m² con cómo se obtuvo el contorno (visible o estimado); detalles y observaciones del levantamiento.
  2. El visitante toca la fotografía para verla completa.
  3. Si hay ubicación activa (CU-07), la ficha muestra la distancia en línea recta.
- **Flujos alternos:**
  - A1. Un dato no se registró (nombre, horario, precios, fotografía): la ficha lo dice en gris ("Sin nombre visible", "Sin fotografía disponible", "Horario sin datos.", "No se registraron precios."), nunca lo inventa.
  - A2. La API falla: la ficha muestra "No se pudo cargar la ficha de … ".
- **Postcondición:** el visitante conoce la información relevada del establecimiento.

### CU-07 — Obtener mi ubicación

- **Precondición:** el navegador está en una conexión segura (HTTPS o `localhost`).
- **Flujo principal:**
  1. El visitante toca "Mostrar mi ubicación" en el mapa o "Activar mi ubicación" en Análisis.
  2. El navegador pide permiso; el visitante lo concede.
  3. El sistema muestra su posición con un punto y un círculo de precisión, y en Análisis el estado "Activa" con la precisión y la hora de la lectura.
  4. El visitante puede actualizar la ubicación (una lectura nueva por pedido).
- **Flujos alternos:**
  - A1. Permiso denegado: aviso "Permiso de ubicación denegado. Puedes activarlo desde el ícono a la izquierda de la dirección (configuración del sitio)."
  - A2. Conexión no segura (HTTP en la red local): aviso de que se necesita HTTPS.
  - A3. Precisión baja (más de 100 m): aviso, y las distancias se muestran con "≈".
  - A4. Sin señal o tiempo agotado: "No se pudo obtener tu ubicación. Intenta de nuevo." y el botón "Intentar de nuevo".
- **Postcondición:** el sistema conoce la posición del visitante, solo en su navegador y solo mientras dure la visita.

### CU-08 — Ver distancias y ordenar por cercanía

- **Precondición:** CU-07.
- **Flujo principal:**
  1. El sistema pide a la API las distancias desde la posición del visitante (PostGIS, ST_Distance en EPSG:32720).
  2. La lista de Explorar muestra la distancia de cada establecimiento y se ordena del más cercano al más lejano; la ficha muestra la distancia del elegido.
- **Flujos alternos:**
  - A1. Precisión baja: las distancias llevan "≈" (CU-07 A3).
- **Postcondición:** el visitante sabe a qué distancia en línea recta está cada lugar.

### CU-09 — Encontrar el establecimiento más cercano

- **Precondición:** CU-07.
- **Flujo principal:**
  1. En Análisis, el visitante elige una categoría (o "Cualquier categoría") y toca "Buscar el más cercano".
  2. El sistema consulta la API (PostGIS ordena por distancia en EPSG:32720) en las tres zonas.
  3. El sistema muestra el resultado (nombre, categoría, zona y distancia), lo deja elegido, dibuja una línea desde la ubicación con la distancia y encuadra los dos puntos; si está en otra zona, el selector cambia a la suya.
  4. El visitante puede abrir su ficha con "Ver ficha".
- **Flujos alternos:**
  - A1. No hay establecimientos de esa categoría: "No hay kioscos o snacks relevados."
  - A2. Sin ubicación: el botón está desactivado con la nota "Activa tu ubicación arriba para usar esta herramienta."
- **Postcondición:** el más cercano está elegido y resaltado en el mapa.

### CU-10 — Buscar establecimientos dentro de un radio

- **Precondición:** CU-07.
- **Flujo principal:**
  1. En Análisis, el visitante elige un radio (50 a 1000 m) y, si quiere, una categoría, y toca "Buscar dentro del radio".
  2. El sistema consulta la API (PostGIS, ST_DWithin en EPSG:32720).
  3. El sistema dibuja el círculo del radio en el mapa, lo encuadra y lista los resultados ordenados por distancia ("7 resultados a menos de 300 m").
  4. El visitante toca un resultado para abrir su ficha, o "Quitar" para borrar el círculo y la lista.
- **Flujos alternos:**
  - A1. Ninguno dentro del radio: "Ningún establecimiento a menos de 50 m."
  - A2. Algunos resultados están ocultos por los filtros de Explorar: nota con la cantidad.
  - A3. Sin ubicación: como CU-09 A2.
- **Postcondición:** el visitante ve qué lugares de comida tiene a menos de la distancia elegida.

### CU-11 — Consultar la tabla de superficies

- **Precondición:** la API está disponible (no necesita ubicación).
- **Flujo principal:**
  1. En Análisis, el sistema muestra por zona el área del predio (m² y ha), la superficie que ocupan sus establecimientos y el porcentaje del predio, con una fila Total (PostGIS, ST_Area en EPSG:32720); la zona del selector aparece resaltada.
  2. El visitante toca una zona; el sistema despliega sus establecimientos ordenados por área, marcando los contornos estimados.
  3. El visitante toca un establecimiento para abrir su ficha.
- **Flujos alternos:**
  - A1. Zona sin establecimientos (Campo): "Sin establecimientos relevados" en lugar de "0 m²"; no se despliega.
  - A2. La API falla: "No se pudieron obtener las superficies: …".
- **Postcondición:** el visitante conoce cuánto espacio ocupan los lugares de comida en cada predio.

## 4. Caso de uso del administrador

### CU-12 — Administrar la información

- **Precondición:** el administrador tiene una cuenta de administrador (`createsuperuser`).
- **Flujo principal:**
  1. El administrador inicia sesión en `/admin/`.
  2. Consulta los establecimientos con filtros (zona, categoría, sector, estado de validación) y búsqueda (código, nombre, referencia).
  3. Abre un establecimiento y edita sus atributos, su ubicación en el mapa del formulario, y sus horarios, precios, fotografías y ambientes en el mismo formulario.
  4. Guarda; el sistema valida las reglas y la información actualizada aparece en el SIG web.
  5. Del mismo modo consulta zonas, senderos y categorías; las medidas (área, longitud) son de solo lectura porque las calcula PostGIS.
- **Flujos alternos:**
  - A1. Credenciales incorrectas: Django Admin no permite el ingreso.
  - A2. Datos inválidos: el formulario no se guarda y explica el error, por ejemplo "El código debe empezar por MOD-, la zona elegida.", "La ubicación queda fuera de la zona MOD.", un horario que cierra antes de abrir o un precio no positivo.
- **Postcondición:** los datos quedan actualizados y validados en PostGIS.
