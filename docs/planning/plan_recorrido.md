# Plan de recorrido en campo

**Tareas:** 3.3 (identificar establecimientos), 3.4 (coordenadas y atributos) y 3.5 (fotografías), en una sola salida por predio · **Uso:** junto con la [ficha de levantamiento](ficha_levantamiento.md).

Este documento organiza el recorrido para que la búsqueda de establecimientos sea **sistemática y demostrable**: cada predio se divide en sectores, y cada sector se marca como recorrido con su fecha. Así se puede afirmar con evidencia que se cubrió todo el predio.

## 1. Decisiones aprobadas (2026-12-02)

- **Una salida por predio:** en cada visita se completa la ficha entera (secciones A–H). En la documentación, las tareas 3.3, 3.4 y 3.5 se cierran por separado.
- **Sin vendedores ambulantes:** no se registran puestos sin ubicación fija. Si un puesto ocupa **todos los días el mismo lugar**, se anota en las observaciones de la hoja de cobertura (sección 6) y se decide después si se incluye.
- **Lista de pistas de OSM:** se lleva al campo una lista de los lugares de comida que OpenStreetMap ya tiene dentro de los predios, para confirmarlos o descartarlos (sección 5). Se genera en la PC de escritorio, porque el filtrado por predio se hace en PostGIS.

## 2. Antes de salir

- [ ] Elegir un **día de clases normal**, no de exámenes ni de vacaciones. Si no, puede haber kioscos cerrados que no se detecten.
- [ ] Ir en horario de atención amplio, de preferencia **entre las 10:00 y las 13:00**, cuando es más probable que todo esté abierto.
- [ ] Fichas impresas (Parte 2 de la ficha), con algunas de reserva. Los establecimientos de más se pueden completar en el celular.
- [ ] Esta hoja impresa (sectores y cobertura) y la lista de pistas de OSM.
- [ ] Celular cargado, con el GPS activado y la app de coordenadas probada antes de salir.
- [ ] Cinta métrica (o medición por pasos, indicándolo en la ficha).
- [ ] Repasar las reglas de ética y privacidad de la ficha (sección 1.10): pedir permiso, no registrar datos personales, evitar rostros en las fotos.

## 3. Cómo se definieron los sectores

1. Cada predio se dividió en **cuadrantes**, cortando su rectángulo envolvente por la mitad: una línea norte–sur (longitud media) y otra este–oeste (latitud media). Los límites salen de `gis/processed/predios_osm.geojson` (tarea 3.1).
2. Para orientarse en campo, cada sector lista **referencias**: edificios y lugares con nombre en OpenStreetMap cuyo centro cae dentro del sector (© colaboradores de OpenStreetMap, ODbL). Son solo referencias de orientación, no datos del proyecto. A propósito, no se listan aquí los lugares de comida de OSM: esos van en la lista de pistas (sección 5), para verificarlos uno por uno.
3. Las líneas de corte son aproximadas. En campo lo práctico es seguir el **camino o la calle interna más cercana** a la línea. Lo que importa es que ningún tramo del predio quede sin recorrer.

| Predio | Parte | Ancho E–O aprox. | Largo N–S aprox. | Longitud media (corte N–S) | Latitud media (corte E–O) | Sectores |
|---|---|---|---|---|---|---|
| MOD | Ciudadela Universitaria | 690 m | 695 m | −63.19573 | −17.77596 | 4 |
| MOD | Fac. Ciencias del Hábitat | 160 m | 155 m | — | — | 1 |
| CAM | Campus Universitario | 350 m | 525 m | −63.19173 | −17.77738 | 4 |
| VAL | UAGRM El Vallecito | 870 m | 585 m | −63.14502 | — | 2 |

En VAL hay pocas referencias en OSM: todas están en la mitad oeste. Por eso se divide solo en oeste y este. **Si al recorrerlo ves que conviene otra división, se ajusta y se documenta.**

## 4. Sectores por predio

### 4.1 MOD — Módulos universitarios

**Parte 1: Ciudadela Universitaria**

| Sector | Ubicación | Referencias (OSM) |
|---|---|---|
| MOD-NO | Noroeste | Estadio Universitario, INEGAS, Módulo 292, Dirección Universitaria de Bienestar Social, Facultad de Humanidades, Salón auditorio Azul, Módulo de Servicio, Módulos 250, 252, 254, 260-261, 262, 272, 280–282 |
| MOD-NE | Noreste | Facultad de Tecnología / Ciencias Económicas, Facultad de Ciencias Exactas y Tecnología, Biblioteca Tecnología, Auditorio Facultad Politécnica, Laboratorio de Hidráulica, Imprenta, Módulos 201, 202, 211, 212, 220–224, 231–234, 241 |
| MOD-SO | Suroeste | Facultad de Ciencias Jurídicas, Canal 11, gimnasio (Módulo 293), Módulo de Servicio, Módulos 246, 247, 255–257, 264, 265, 274 |
| MOD-SE | Sureste | FICCT, Facultad de Contaduría, Facultad de Veterinaria y Hospital Veterinario, Sala de Lectura, Seguro Social Universitario, Módulos 213, 229, 237, 238, 248 |

**Parte 2: Facultad de Ciencias del Hábitat, Diseño y Arte** (recinto aparte, a unos 370 m de la Ciudadela)

| Sector | Ubicación | Referencias (OSM) |
|---|---|---|
| MOD-HAB | Todo el recinto | Facultad de Ciencias del Hábitat, Diseño y Arte |

### 4.2 CAM — Campo Universitario

| Sector | Ubicación | Referencias (OSM) |
|---|---|---|
| CAM-NO | Noroeste | Edificio Rectorado, Guardería Infantil, cancha |
| CAM-NE | Noreste | Facultad de Ciencias de la Salud Humana, Admisión Estudiantil PAB/PSA, Inscripciones, Cajas, DTIC, CPD, Guardería Gabrielito, Postgrado de Humanidades, Módulos 117, 146, 150, 165, 175 |
| CAM-SO | Suroeste | Facultad de Ciencias Jurídicas, Federación Universitaria Local, Coliseo, Planificación, Baños Campus, UTALAB, Postgrado de Derecho, Módulos 112–116, 160, 170, 185 |
| CAM-SE | Sureste | Aula Magna, Biblioteca de Humanidades, Admisiones y Registros, Informaciones, Postgrado de Exactas, Postgrado de Contaduría, Módulos 122–128, 142–145, 151–153 |

### 4.3 VAL — Vallecitos

| Sector | Ubicación | Referencias (OSM) |
|---|---|---|
| VAL-O | Oeste | Facultad de Ciencias Agrícolas, Biblioteca, Avenida Universitario (borde sur) |
| VAL-E | Este | Sin referencias con nombre en OSM: recorrer los caminos internos |

## 5. Lista de pistas de OSM

> **Cómo se usó finalmente:** la lista se generó **después** del levantamiento (2026-12-02), en la PC de escritorio, y se usó como **control cruzado en gabinete**. Cada pista se contrastó con los 13 establecimientos de campo y con lo que recordaba el equipo que hizo el recorrido. No se llevó impresa a campo.

**Consulta:** `gis/raw/osm/comida_consulta.txt`. Busca elementos con `amenity=restaurant|cafe|fast_food|food_court|ice_cream|bar|canteen` y `shop=kiosk|bakery|convenience|pastry|deli` en dos rectángulos: el envolvente de los predios con unos 150 m de margen. **Respuesta:** `gis/raw/osm/comida_respuesta.json` (66 elementos, `timestamp_osm_base` 2026-12-03T00:40:02Z; © colaboradores de OpenStreetMap, ODbL 1.0).

**Filtro en PostGIS:** se queda con los elementos que intersecan los predios (`ST_Intersects` con las geometrías completas de `predios_osm.geojson`). Quedan **3 pistas**.

**Criterio de coincidencia con campo:** distancia de **30 m o menos** en EPSG:32720 (error típico de un GPS de celular sumado a la imprecisión de OSM) y nombre o tipo compatible. El resultado no depende del umbral: el único par que coincide está a 4,2 m, y el elemento de OSM más cercano a cualquier otro establecimiento de campo está a 89,7 m o más.

| Pista | Lo que dice OSM | Sector | Resultado | Código asignado / motivo |
|---|---|---|---|---|
| P01 | "Comedor Universitario" (`amenity=food_court`, node/4062511757, v2, 2019-05-29) | MOD-NO | ☒ confirmada ☐ descartada | **MOD-007** (a 4,2 m, mismo nombre) |
| P02 | "Snack" (`shop=kiosk`, `operator=UAGRM`, node/4062511775, v2, 2019-05-29) | MOD-NE | ☐ confirmada ☒ descartada | **Excluida por decisión del autor**: no se toma en cuenta en el inventario. No se registró en campo; a 139 m del establecimiento más cercano. |
| P03 | "Cafecito" (`amenity=restaurant`, node/4289910072, v2, 2023-09-25) | CAM-SO | ☐ confirmada ☒ descartada | **El local está fuera del Campus** (según el equipo de campo). El punto de OSM está 97 m dentro del límite de CAM: **error de ubicación en OSM** (el límite de CAM se validó en la tarea 3.1). |

**Resultado del control cruzado:**

- OSM conocía **1 de los 13** establecimientos levantados en campo (7,7 %).
- Los otros 12 no figuran en OSM. Su elemento de OSM más cercano está a entre 90 y 350 m, siempre fuera del predio: son locales de las calles vecinas.
- De las 3 pistas de OSM dentro de los predios, 1 se confirmó y 2 se descartaron. Una de ellas tenía un error de ubicación de unos 100 m.
- Conclusión: OSM no alcanza como fuente de establecimientos para este proyecto. El levantamiento en campo fue necesario y es la fuente de los datos.

## 6. Hoja de cobertura (completar en campo)

Procedimiento en cada sector:

1. Recorrer el **borde** del sector y todos sus **caminos internos**, incluidos patios y plantas bajas de los módulos.
2. Por cada establecimiento: pedir permiso y completar la ficha con el siguiente código correlativo de la zona (`MOD-001`, `MOD-002`…). La numeración es **por zona**, no por sector.
3. Si un establecimiento está cerrado al pasar, registrarlo igual con los datos visibles y anotar "cerrado al momento de la visita".
4. Se puede preguntar a quienes atienden si conocen otro lugar de comida en el sector (sin registrar datos de quien responde).
5. Al terminar el sector, completar su fila.

| Sector | Fecha | Hora inicio–fin | N.º de establecimientos | Códigos | Observaciones |
|---|---|---|---|---|---|
| MOD-NO | | | | | |
| MOD-NE | | | | | |
| MOD-SO | | | | | |
| MOD-SE | | | | | |
| MOD-HAB | | | | | |
| CAM-NO | | | | | |
| CAM-NE | | | | | |
| CAM-SO | | | | | |
| CAM-SE | | | | | |
| VAL-O | | | | | |
| VAL-E | | | | | |

Si un sector se recorre y **no tiene** establecimientos, se registra con `0`. Ese dato también es un resultado.

## 7. Orden sugerido

| Salida | Sectores | Motivo |
|---|---|---|
| 1 | MOD-NO, MOD-NE, MOD-SO, MOD-SE | Es el predio más grande y el que concentra las facultades. |
| 2 | MOD-HAB, CAM-NO, CAM-NE, CAM-SO, CAM-SE | El Hábitat y el Campus están cerca entre sí. |
| 3 | VAL-O, VAL-E | Está a unos 9 km, en el sector de Viru Viru. |

El orden se puede cambiar. Lo único obligatorio es completar todos los sectores.

## 8. Al volver de cada salida

- Fotos originales en `gis/raw/fotos_originales/`, que está excluida de Git. Las versiones reducidas se preparan en la tarea 3.5.
- Fichas y hoja de cobertura: se transcriben a `gis/raw/levantamiento/` (una copia de las plantillas de `gis/raw/plantillas/`, que quedan vacías) y se verifican con `gis/scripts/validar_levantamiento.py` (formato, coordenadas dentro del predio, numeración correlativa y relaciones entre tablas; ver la sección 1.12 de la ficha).

## 9. Criterios para cerrar las tareas

| Tarea | Se cierra cuando… |
|---|---|
| 3.3 | Los 11 sectores tienen su fila completa en la hoja de cobertura; cada establecimiento tiene código, zona, nombre (o `s/d`), categoría y referencia; y cada pista de OSM está confirmada o descartada. |
| 3.4 | Cada establecimiento tiene coordenadas EPSG:4326 con su precisión GPS (≤ 10 m) y los atributos de las secciones C–F, o `s/d`. |
| 3.5 | Cada establecimiento tiene al menos la foto de fachada o acceso, con el nombre `CODIGO_NN.jpg`. |
