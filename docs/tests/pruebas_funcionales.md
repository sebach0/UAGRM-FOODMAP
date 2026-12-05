# Pruebas funcionales — UAGRM FoodMap (tarea 8.1)

**Fecha de ejecución:** 2026-12-04 · **Equipo:** PC de escritorio (Docker para la aplicación; las pruebas corren en Windows) · **Herramientas:** Playwright 1.65.2 con Google Chrome 158 instalado, Node.js 26.13.0.

Este informe prueba los casos de uso CU-01 a CU-12 (`docs/requirements/casos_de_uso.md`) desde la interfaz, con los datos reales del levantamiento. Todos los resultados indicados corresponden a ejecuciones reales; lo que no se ejecutó se indica como pendiente. Las pruebas de la API por separado están en `docs/tests/pruebas_api.md`.

## 1. Método

- **Automatizadas (CU-01 a CU-11):** Playwright maneja Chrome como lo haría un visitante (toca botones, escribe, elige zonas) y comprueba lo que se ve. Cada caso de prueba se ejecuta en dos tamaños, porque la aplicación es responsiva:

  | Proyecto | Pantalla | Panel |
  |---|---|---|
  | `escritorio` | 1280×800 | lateral |
  | `movil` | 390×844, táctil, densidad 2 | hoja inferior |

- **Resultado esperado desde la API:** cada prueba consulta la misma API (PostGIS) que usa la aplicación y compara la interfaz con esa respuesta (por ejemplo, las filas de la búsqueda por radio con `/api/analisis/cercanos/?radio=300`). Así se prueba que la interfaz muestra lo que calcula PostGIS, sin escribir valores a mano. Los valores obtenidos en esta ejecución se anotan en la sección 4.
- **Ubicación simulada** en dos puntos tomados de la base: la entrada del MOD-006 (-17.776162, -63.194456) y la del VAL-001 (-17.698906, -63.148188), con precisión de ±15 m.
- **Simulaciones** (indicadas en cada caso): API caída (las peticiones a `/api/` responden 503), una ficha sin foto ni horario (se vacían esos campos de la respuesta real, porque los 13 establecimientos los tienen), permiso de ubicación denegado (el navegador de prueba lo deniega) y GPS sin señal (la geolocalización responde "posición no disponible").
- **Manuales:** CU-12 (Django Admin, con la cuenta del administrador) y la revisión del autor en su navegador (sección 6).
- **Evidencias:** 49 capturas en `docs/tests/evidencias/8.1/escritorio/` (25) y `…/movil/` (24), JPEG, 5,1 MB en total, con el nombre del caso de prueba. Ante un fallo, Playwright guarda además una traza para reproducirlo (`e2e/test-results/`, no se versiona).

## 2. Cómo se ejecutan

Con Docker Desktop abierto y la aplicación levantada (`docker compose up -d`), desde la raíz del repositorio:

```bash
cd e2e
npm install            # la primera vez: Playwright y los tipos de Node (no descarga navegadores)
npm test               # las 33 pruebas en escritorio y en celular
npm run informe        # informe HTML de la última ejecución
npx playwright test cu07 --project=movil   # un archivo y un tamaño
```

Regresión del backend: `MSYS_NO_PATHCONV=1 docker compose run --rm -T -v ./gis:/gis backend python manage.py test`.

## 3. Resultado

```
  1 skipped
  65 passed (3.4m)
```

Ejecución final: 2026-12-04, de 10:35 a 10:39, con `npm test` (2 procesos en paralelo). Las dos ejecuciones completas anteriores, ya con las pruebas en su forma final, dieron el mismo resultado: no hubo pruebas inestables.

| Archivo | Casos de uso | Casos de prueba | Ejecuciones (×2 tamaños) |
|---|---|---|---|
| `cu01-mapa.spec.ts` | CU-01 | 4 | 7 (+1 omitida) |
| `cu02-zonas.spec.ts` | CU-02 | 2 | 4 |
| `cu03-04-busqueda.spec.ts` | CU-03, CU-04 | 5 | 10 |
| `cu05-06-ficha.spec.ts` | CU-05, CU-06 | 8 | 16 |
| `cu07-11-analisis.spec.ts` | CU-07 a CU-11 | 17 | 34 |
| **Total** | **CU-01 a CU-11** | **36** | **71 aprobadas, 1 omitida** (2026-12-05; 65 en la tarea 8.1) |

La omitida es CP-01.3 en el celular: el tooltip aparece al **pasar el cursor**, que no existe en una pantalla táctil (allí tocar la superficie abre la ficha, lo que prueba CP-05.2).

Regresión del backend en la misma fecha: `Ran 80 tests … OK` (con los datos reales montados).

## 4. Casos de prueba

Columna "Esperado": la fuente del valor y el valor obtenido en esta ejecución. Todos los casos: **aprobados** en escritorio y en celular, salvo la omisión indicada.

### CU-01 Explorar el mapa y sus capas

| CP | Flujo | Pasos | Esperado | Evidencia |
|---|---|---|---|---|
| CP-01.1 | Principal | Abrir la aplicación | Zona inicial Módulos; marcadores y leyenda = API: 11 establecimientos, 11 superficies, 222 senderos, 3 zonas; mapa base y escala visibles | `CP-01.1-mapa-inicial` |
| CP-01.2 | Principal | Desactivar y activar cada capa en la leyenda | La capa desaparece del mapa y vuelve con la misma cantidad de elementos | — |
| CP-01.3 | Principal | Acercar con la rueda sobre la superficie más grande y pasar el cursor | Tooltip "Comedor Universitario (MOD-007) · Superficie: 1.740,4 m²" (= `area_m2` de la API) | `CP-01.3-tooltip-superficie` (solo escritorio) |
| CP-01.4 | A1 (simulado) | Abrir con la API caída | "API sin conexión" en el encabezado (en el celular está oculto, ver OBS-01), aviso "No se pudo cargar: …" en el mapa, mapa base visible, ningún marcador | `CP-01.4-api-caida` |

### CU-02 Cambiar de zona universitaria

| CP | Flujo | Pasos | Esperado | Evidencia |
|---|---|---|---|---|
| CP-02.1 | Principal | Elegir Vallecitos, Todas y Módulos | Marcadores y lista = API por zona (2, 24 y 18 desde el levantamiento de kioscos; antes 2, 13 y 11), con los mismos códigos; todos los marcadores dentro del mapa (encuadre) | `CP-02.1-zona-vallecitos` |
| CP-02.2 | A1 (simulado) | Elegir Campus, con sus locales quitados de la respuesta real, y luego "Buscar en todas las zonas" | "No hay establecimientos relevados en Campus Universitario." en la lista y en el mapa; el botón pasa a Todas con los de las otras zonas. Simulado desde el levantamiento de kioscos (2026-12-04), que dejó locales en todas las zonas | `CP-02.2-campo-sin-establecimientos` |

### CU-03 Buscar un establecimiento

| CP | Flujo | Pasos | Esperado | Evidencia |
|---|---|---|---|---|
| CP-03.1 | Principal | Escribir "busch" (Módulos) | Lista, mapa y contador = API `q=busch`: MOD-001 a MOD-005 | `CP-03.1-busqueda-busch` |
| CP-03.2 | A1 | Escribir "zzzz" y "Limpiar filtros" | API sin resultados; "Ningún establecimiento coincide con la búsqueda y los filtros."; al limpiar, buscador vacío y 11 filas | `CP-03.2-sin-coincidencias` |
| CP-03.3 | A2 | Escribir "facultativo" en Módulos y "Buscar en todas las zonas" | 0 en Módulos; en todas, VAL-001 Comedor Facultativo; el selector pasa a Todas | — |

### CU-04 Filtrar por categoría

| CP | Flujo | Pasos | Esperado | Evidencia |
|---|---|---|---|---|
| CP-04.1 | Principal | Dejar activa solo Cafetería | Lista y mapa = API `categoria=cafeteria`: MOD-001, 008, 009, 010 y 011 | `CP-04.1-solo-cafeterias` |
| CP-04.2 | A1 | Desactivar las cuatro y "Limpiar filtros" | "Todas las categorías están desactivadas."; sin marcadores; al limpiar, las cuatro activas y 11 filas | — |

### CU-05 Seleccionar un establecimiento

| CP | Flujo | Pasos | Esperado | Evidencia |
|---|---|---|---|---|
| CP-05.1 | Principal | Tocar Chicken Salsa Express en la lista | Se abre la Ficha; su marcador queda resaltado (`aria-current`, MOD-002) | `CP-05.1-elegido-desde-lista` |
| CP-05.2 | Principal | Tocar el marcador de MOD-007 | Se abre la Ficha de Comedor Universitario; en el celular la hoja se despliega sola | `CP-05.2-elegido-desde-mapa` |

El flujo A1 de CU-05 (el local es de otra zona y el selector cambia) se prueba en CP-09.4.

### CU-06 Consultar la ficha

| CP | Flujo | Pasos | Esperado | Evidencia |
|---|---|---|---|---|
| CP-06.1 | Principal | Abrir la ficha del primer establecimiento con todos los datos (MOD-003 ABC Burger) | Nombre, categoría y código; la foto se carga y su enlace abre la imagen en otra pestaña (la API la sirve como `image/*`); los 6 horarios, el precio con "Pueden cambiar." y la superficie 152,3 m² de la API | `CP-06.1-ficha-completa` |
| CP-06.2 | A1 | Abrir fichas con datos no registrados (de la API: sin nombre MOD-001; sin precios MOD-001) | "Sin nombre visible" y "No se registraron precios." | `CP-06.2-dato-no-registrado` |
| CP-06.3 | A1 (simulado) | Abrir MOD-002 con la respuesta sin fotografías ni horarios | "Sin fotografía disponible" y "Horario sin datos." | `CP-06.3-sin-foto-ni-horario` |
| CP-06.4 | A2 (simulado) | Abrir MOD-002 con su ficha respondiendo 503 | "No se pudo cargar la ficha de MOD-002: sin conexión con el servidor." | `CP-06.4-ficha-api-caida` |
| CP-06.5 | Cómo llegar (ADR-67) | Con la ubicación en MOD-006, abrir la ficha de MOD-008 y tocar "Cómo llegar" | Texto = API `ruta`: "213 m caminando por los senderos. El camino está en el mapa."; tres trazos en el mapa, encuadrados | `CP-06.5-como-llegar` |
| CP-06.6 | Cómo llegar sin camino | Lo mismo hacia CAM-001 (ningún sendero cruza la Av. 26 de Febrero) | API `ruta`: `linea_recta`, `sin_camino`; "… en línea recta (sin camino por los senderos)" y una sola línea | — |

### CU-07 Obtener mi ubicación

| CP | Flujo | Pasos | Esperado | Evidencia |
|---|---|---|---|---|
| CP-07.1 | Principal | Permiso concedido; tocar "Mostrar mi ubicación" | Punto y círculo de precisión en el mapa; "Activa · precisión ±15 m"; botón "Actualizar mi ubicación" | `CP-07.1-ubicacion-activa` |
| CP-07.2 | A1 (simulado) | Sin permiso; tocar "Mostrar mi ubicación" | Aviso "Permiso de ubicación denegado. Puedes activarlo desde el ícono a la izquierda de la dirección (configuración del sitio)." | `CP-07.2-permiso-denegado` |
| CP-07.3 | A3 | Precisión de ±20 000 m | "Precisión baja: las distancias serán aproximadas."; todas las distancias de la lista con "≈" | `CP-07.3-precision-baja` |
| CP-07.4 | A2 | Abrir por la IP de la red local (`http://192.168…:5173`, como un celular) | `isSecureContext` falso; aviso "El navegador solo permite la ubicación en una conexión segura (HTTPS)." | `CP-07.4-sin-https` |
| CP-07.5 | A4 (simulado) | La geolocalización responde "posición no disponible" | "No se pudo obtener tu ubicación. Intenta de nuevo." y botón "Intentar de nuevo" | — |

### CU-08 Ver distancias y ordenar por cercanía

| CP | Flujo | Pasos | Esperado | Evidencia |
|---|---|---|---|---|
| CP-08.1 | Principal | Ubicación en MOD-006; ver Explorar; abrir la ficha del último | Orden y distancias = API `cercanos`: MOD-006 0 m, MOD-008 155 m, MOD-005 208 m … MOD-010 776 m; la ficha de MOD-010 dice "Distancia: 776 m" | `CP-08.1-lista-por-cercania` |

### CU-09 Encontrar el establecimiento más cercano

| CP | Flujo | Pasos | Esperado | Evidencia |
|---|---|---|---|---|
| CP-09.1 | Principal | Desde MOD-006, categoría Cafetería | Desde ADR-67: tarjeta = API `mas-cercano`: Cafe Cero (MOD-008), "213 m caminando · 155 m en línea recta"; `ruta` da la misma longitud; en el mapa, tres trazos (acceso, recorrido por los senderos y acceso) con "213 m caminando por los senderos"; "Ver ficha" abre MOD-008 | `CP-09.1-cafeteria-mas-cercana` |
| CP-09.2 | A1 (simulado) | Categoría Kiosco con la API respondiendo 404 | "No hay kioscos o snacks relevados." Simulado desde el levantamiento de kioscos (2026-12-04), que dejó locales en todas las categorías | — |
| CP-09.3 | A2 | Sin ubicación | "Buscar el más cercano" y "Buscar dentro del radio" desactivados, con "Activa tu ubicación arriba para usar esta herramienta." | — |
| CP-09.5 | Principal | Desde MOD-006, categoría Kiosco | Tarjeta = API `mas-cercano` (MOD-013, 174 m caminando, 84 m en línea recta); camino de tres trazos en el mapa; "Ver ficha" abre su código | `CP-09.5-kiosco-mas-cercano` |
| CP-09.4 | Principal y CU-05 A1 | Desde VAL-001 con el selector en Vallecitos, categoría Restaurante | API: Chicken Salsa Express (MOD-002) a 9,6 km, sin camino por los senderos (`distancia_red_m` null): "en línea recta (sin camino por los senderos)" y una sola línea punteada; el selector pasa a Módulos; el punto de la ubicación y el marcador elegido quedan dentro del mapa | `CP-09.4-mas-cercano-otra-zona` |

### CU-10 Buscar establecimientos dentro de un radio

| CP | Flujo | Pasos | Esperado | Evidencia |
|---|---|---|---|---|
| CP-10.1 | Principal | Desde MOD-006, 300 m; "Quitar"; buscar de nuevo y tocar la última fila | Filas = API `radio=300`: 7, de MOD-006 0 m a MOD-002 275 m; círculo con "Radio de 300 m"; "Quitar" borra círculo y lista; la fila abre la ficha de MOD-002 | `CP-10.1-radio-300` |
| CP-10.2 | A1 | Desde VAL-001, 50 m, Restaurante | API sin resultados; "Ningún establecimiento a menos de 50 m · Restaurante o pensión."; el círculo se dibuja igual | — |
| CP-10.3 | A2 | "busch" en Explorar y luego 300 m | 3 resultados fuera de "busch" (MOD-006, 008 y 009, según la API): "3 están ocultos en el mapa por los filtros de Explorar." | `CP-10.3-ocultos-por-filtros` |

El flujo A3 (sin ubicación) se prueba en CP-09.3.

### CU-11 Consultar la tabla de superficies

| CP | Flujo | Pasos | Esperado | Evidencia |
|---|---|---|---|---|
| CP-11.1 | Principal y A1 | Abrir Análisis | Cada fila = API `analisis/superficies`: Módulos 347.429,7 (34,7 ha), 3.031,1, 0,87 %; Vallecitos 348.628,1 (34,9 ha), 482,7, 0,14 %; Total 815.955,5, 3.513,8, 0,43 %; Campo "Sin establecimientos relevados" y no se despliega; Módulos resaltada | `CP-11.1-tabla-superficies` |
| CP-11.2 | Principal | Desplegar Módulos y tocar el primero | 11 filas en el orden de la API por área (MOD-007 1.740,4 m² primero); 4 "estimado" (MOD-001, 006, 008, 009) y la nota; la ficha de MOD-007 muestra 1.740,4 m² | `CP-11.2-detalle-modulos` |
| CP-11.3 | A2 (simulado) | La tabla responde 503 | "No se pudieron obtener las superficies: sin conexión con el servidor." | — |

### CU-12 Administrar la información (manual)

Ver la sección 6.

## 5. Trazabilidad

| CU | Flujo principal | Flujos alternos | Estado |
|---|---|---|---|
| CU-01 | CP-01.1, 01.2, 01.3 | A1: CP-01.4 | Aprobado |
| CU-02 | CP-02.1 | A1: CP-02.2 | Aprobado |
| CU-03 | CP-03.1 | A1: CP-03.2 · A2: CP-03.3 | Aprobado |
| CU-04 | CP-04.1 | A1: CP-04.2 | Aprobado |
| CU-05 | CP-05.1, 05.2 | A1: CP-09.4 | Aprobado |
| CU-06 | CP-06.1, 06.5 (Cómo llegar) | A1: CP-06.2, 06.3 · A2: CP-06.4 · sin camino: CP-06.6 | Aprobado |
| CU-07 | CP-07.1 | A1: CP-07.2 · A2: CP-07.4 · A3: CP-07.3 · A4: CP-07.5 | Aprobado (ubicación real de un celular: aprobada en el despliegue, tarea 8.6) |
| CU-08 | CP-08.1 | A1: CP-07.3 | Aprobado |
| CU-09 | CP-09.1, 09.4, 09.5 | A1: CP-09.2 · A2: CP-09.3 | Aprobado |
| CU-10 | CP-10.1 | A1: CP-10.2 · A2: CP-10.3 · A3: CP-09.3 | Aprobado |
| CU-11 | CP-11.1, 11.2 | A1: CP-11.1 · A2: CP-11.3 | Aprobado |
| CU-12 | CP-12.2, 12.3 (manual) | A1: CP-12.1 · A2: CP-12.4 | Aprobado (manual) |

## 6. Pruebas manuales

### CU-12 Administrar la información

En `http://localhost:8000/admin/`, con la cuenta del administrador (el autor ingresa su contraseña; no se guarda en el repositorio).

| CP | Flujo | Pasos | Esperado | Resultado |
|---|---|---|---|---|
| CP-12.1 | A1 | Ingresar con una contraseña incorrecta | Django Admin no permite el ingreso | Aprobado: no permite el ingreso |
| CP-12.2 | Principal | Ingresar; en Establecimientos, filtrar por zona Módulos y categoría Cafetería; buscar "busch" | 5 cafeterías (como CP-04.1); la búsqueda encuentra por nombre o referencia | Aprobado: aparecen las 5 cafeterías (la búsqueda "busch" no se informó por separado) |
| CP-12.3 | Principal | Abrir MOD-002 | Mapa con la ubicación; horarios, precios, fotografías y ambientes en el mismo formulario; el área es de solo lectura; "Guardar" sin cambios se acepta | Aprobado |
| CP-12.4 | A2 | En MOD-002, cambiar el código a VAL-099 (no existe) y guardar | No se guarda: "El código debe empezar por MOD-, la zona elegida." (el dato real no cambia) | Aprobado: lo rechaza |

Ejecutadas por el autor el 2026-12-04. Evidencia: su confirmación de cada paso (no envió capturas).

Complemento automático: `apps/zones/tests.py` y `apps/establishments/tests.py` (19 pruebas del admin, las reglas del modelo y las restricciones de la base, en `docs/tests/pruebas_api.md`).

## 7. Observaciones, defectos y pendientes

**Defectos:** ninguno encontrado en esta ejecución.

**Observaciones** (comportamientos esperados que conviene conocer):

| ID | Observación |
|---|---|
| OBS-01 | En el celular el indicador "API conectada / sin conexión" no está en el encabezado (no cabe). Si la API cae, el visitante lo sabe por el aviso del mapa (CP-01.4). |
| OBS-02 | Abierta por la IP de la red local, la API responde 400 (`DisallowedHost`) si esa IP no está en `DJANGO_ALLOWED_HOSTS` del `.env`. Es configuración, documentada en `.env.example`; el aviso de HTTPS (CP-07.4) no depende de la API. |
| OBS-03 | Con la zona completa a la vista las superficies miden pocos píxeles y su marcador las cubre: su tooltip se ve al acercar el mapa (CP-01.3). |
| OBS-04 | Mientras llegan las distancias la lista muestra "…" y mantiene el orden alfabético; luego se ordena por cercanía (CP-08.1). |

**Pendientes:**

- ~~Ubicación real desde un celular: requiere HTTPS (CP-07.4), así que se prueba en el despliegue (tarea 8.6).~~ Hecho en la 8.6 (2026-12-04), en `https://frontend-foodtracker.up.railway.app`, por el usuario desde su celular: el navegador pide permiso y entrega la ubicación real; "Más cercano", "Radio" y la foto de la ficha funcionan (confirmado por el usuario, sin capturas).
- **Ejecución contra el despliegue (8.6):** `URL_APP=https://frontend-foodtracker.up.railway.app npm test` → `65 passed (3.2m)`, 1 omitida (CP-01.3 en el celular). Las capturas de esa ejecución no reemplazan las de esta sección.
- Firefox y Safari no se probaron (fuera del alcance aprobado).
