# Ficha de levantamiento de información — UAGRM FoodMap

**Tarea:** 3.2 · **Uso:** tareas 3.3 a 3.6 (levantamiento en campo y validación).

Este documento contiene el **instructivo** y la **ficha** para registrar los establecimientos de comida y comedores de los tres predios universitarios. No contiene datos reales: los datos se recolectarán en campo.

---

## Parte 1 — Instructivo

### 1.1 Alcance

Registrar **solo** establecimientos de comida ubicados **dentro** de los predios:

| Código de zona | Predio |
|---|---|
| `MOD` | Módulos universitarios de la UAGRM |
| `CAM` | Campo Universitario de la UAGRM |
| `VAL` | Vallecitos (sector cercano al aeropuerto Viru Viru) |

No registrar establecimientos externos a los predios.

### 1.2 Materiales

- Ficha impresa (Parte 2) o esta misma ficha en el celular.
- Celular con GPS activado y una app que muestre coordenadas en grados decimales (por ejemplo, Google Maps: mantener presionado sobre el punto azul de la ubicación muestra latitud y longitud).
- Cinta métrica (o medición por pasos, indicándolo).
- Cámara del celular.

### 1.3 Código del establecimiento

Formato `ZONA-NNN`, correlativo por zona y en el orden en que se visitan: `MOD-001`, `MOD-002`, `CAM-001`, `VAL-001`…

El código identifica al establecimiento en todas las plantillas (horarios, precios, fotografías, ambientes) y en los nombres de archivo de las fotos.

### 1.4 Coordenadas (ubicación puntual)

- **Dónde tomarlas:** de pie en el **acceso principal** del establecimiento.
- **Formato:** grados decimales, sistema **WGS 84 (EPSG:4326)**, con **6 decimales**.
  - Correcto: `-17.123456` · Incorrecto: `17°07'24" S` o `-17,123456`.
  - En Bolivia la latitud y la longitud son **negativas** (sur y oeste).
- **Orden en la ficha: primero LATITUD, luego LONGITUD.**
  - ⚠️ GeoJSON usa el orden inverso `[longitud, latitud]`; la conversión se hace en la digitalización (Fase 4), no en campo.
- **Precisión:** esperar unos segundos hasta que el GPS se estabilice y anotar la precisión que indica la app (en metros). Si es mayor a 10 m, repetir la toma.
- Seis decimales equivalen a ~0.1 m de resolución, pero el GPS de un celular tiene un error real de 3–10 m. Por eso la posición se **valida** luego en QGIS sobre imagen satelital (Fase 4).

### 1.5 Superficie física

El **polígono** del establecimiento se digitaliza en QGIS sobre imagen satelital (tarea 4.3). En campo solo se toman **medidas de control**:

- Largo y ancho aproximados del espacio total, en metros, indicando el método (cinta / pasos).
- Si el espacio es techado, parcialmente techado o abierto.
- Número de mesas y capacidad aproximada (personas sentadas).

### 1.6 Ambientes (clasificación de ambientes)

Registrar cada ambiente del establecimiento con su tipo y medidas aproximadas:

| Tipo de ambiente | Descripción |
|---|---|
| `cocina` | Preparación de alimentos |
| `atencion` | Mostrador, caja o área de despacho |
| `mesas` | Área de consumo con mesas y sillas |
| `deposito` | Almacenamiento |
| `sanitarios` | Baños de uso del establecimiento |
| `otro` | Especificar en observaciones |

Si un ambiente no es accesible, registrarlo con medidas `s/d` (sin dato).

### 1.7 Categorías de establecimiento (definitivas, tarea 4.6)

| Código | Categoría | Criterio de clasificación |
|---|---|---|
| `comedor` | Comedor universitario | Servicio principal de **almuerzo** (menú del día), en horario de **mediodía**, con mesas para comer en el lugar; orientado a la comunidad universitaria. |
| `cafeteria` | Cafetería | **Bebidas y snacks o repostería**, con horario **extendido** (de mañana a tarde o noche); puede servir comidas ligeras. |
| `restaurante` | Restaurante o pensión | **Platos preparados de un rubro específico** (pollo, hamburguesas, pizza…) o a la carta; local comercial con nombre propio. |
| `kiosco` | Kiosco o snack | **Local pequeño**, generalmente sin mesas o con muy pocas; productos envasados o snacks con poca preparación. |
| `puesto` | Puesto de comida sin local fijo | Sin local fijo. **No se registra** (decisión del plan de recorrido: se excluyen los ambulantes). |

Los criterios se aprobaron en la tarea 4.6 a partir de lo observado en campo; antes la lista era preliminar. Si un establecimiento no encaja en ninguna categoría, se anota en observaciones.

### 1.8 Horarios y precios

- **Horarios:** una línea por franja de atención (por ejemplo, lunes 07:00–12:00 y lunes 14:00–20:00 son dos líneas). Formato de 24 horas `HH:MM`.
- Indicar si atiende solo en periodo académico o también en vacaciones.
- **Precios referenciales (opcionales):** solo si el responsable acepta proporcionarlos o están exhibidos. Anotar producto, precio en bolivianos (Bs) y fecha de consulta.

### 1.9 Fotografías

- Fotografiar la **fachada o acceso** (obligatoria) y el **interior** (solo con permiso).
- Nombre de archivo: `CODIGO_NN.jpg` → `MOD-001_01.jpg`, `MOD-001_02.jpg`…
- Guardar los **originales** en `gis/raw/fotos_originales/` (excluida de Git).
- Para el repositorio se usará una **versión reducida** (lado mayor de 1600 px, JPG, menor a 500 KB) en `gis/raw/fotos/`.

### 1.10 Ética y privacidad

- Presentarse y **pedir permiso** al responsable antes de registrar datos o tomar fotografías.
- **No registrar** nombres, teléfonos ni datos personales de propietarios o empleados.
- **Evitar rostros** de personas en las fotografías.
- **No estimar ni inventar** datos: si un dato no se conoce, anotar `s/d` (sin dato).

### 1.11 Transcripción a las plantillas CSV

Las fichas completadas se transcriben a las plantillas de `gis/raw/plantillas/`:

| Plantilla | Una fila por… |
|---|---|
| `establecimientos.csv` | Establecimiento |
| `horarios.csv` | Franja de atención |
| `precios.csv` | Producto con precio referencial |
| `fotografias.csv` | Fotografía |
| `ambientes.csv` | Ambiente |

Reglas de formato:

- Codificación **UTF-8**, separador **coma** (`,`), separador decimal **punto** (`.`).
- Si un texto contiene comas, encerrarlo entre comillas dobles.
- Valores sí/no como `si` / `no`; datos desconocidos como `s/d`.
- Al abrir los CSV en Excel con configuración regional en español, usar *Datos → Desde texto/CSV* e indicar separador coma, para no alterar los decimales.

Los CSV transcritos van en `gis/raw/levantamiento/`, con los mismos nombres y columnas que las plantillas. Las plantillas quedan vacías.

Valores permitidos en los campos de lista (sin tildes, en minúsculas):

| Campo | Valores |
|---|---|
| `zona` | `MOD`, `CAM`, `VAL` |
| `sector` | el del [plan de recorrido](plan_recorrido.md): `MOD-NO`, `MOD-NE`, `MOD-SO`, `MOD-SE`, `MOD-HAB`, `CAM-NO`, `CAM-NE`, `CAM-SO`, `CAM-SE`, `VAL-O`, `VAL-E`. Si no coincide con las coordenadas, el validador da un aviso. |
| `categoria` | `comedor`, `cafeteria`, `kiosco`, `restaurante`, `puesto` |
| `metodo_medicion` | `cinta`, `pasos` |
| `cobertura` | `techado`, `parcialmente techado`, `abierto` |
| `tipo_oferta` | `desayuno`, `almuerzo`, `cena`, `snacks`, `bebidas`, `otro: descripción`; varios separados por `;` (p. ej. `desayuno;snacks`) |
| `atiende_vacaciones` | `si`, `no` |
| `estado_validacion` | `pendiente`, `validado`, `con_dudas` |
| `dia` (horarios) | un día por fila: `lunes` … `domingo`. Lo anotado en la ficha como "Lun–Vie" se transcribe en cinco filas. |
| `tipo_ambiente` | `cocina`, `atencion`, `mesas`, `deposito`, `sanitarios`, `otro` |
| `descripcion` (fotografías) | empieza con `fachada`, `interior` u `otro` (p. ej. `interior (con permiso)`) |

Salvo `zona`, `sector` y `estado_validacion`, todos admiten `s/d`.

### 1.12 Validación (tarea 3.6)

Cada ficha tiene un **estado de validación**: `pendiente` (recién levantada), `validado` (revisada y consistente) o `con_dudas` (requiere nueva visita; detallar en observaciones).

Después de cada transcripción se ejecuta el validador automático (Python 3.12, solo librería estándar), desde la raíz del repositorio:

```powershell
# Laptop (Python fuera del PATH)
& "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe" gis\scripts\validar_levantamiento.py
# PC de escritorio: con el Python 3.12 de la imagen del backend, como en la tarea 3.1
```

Revisa el formato de cada valor, que las coordenadas no estén invertidas y caigan **dentro del predio** de su zona (punto en polígono contra `gis/processed/predios_osm.geojson`), la precisión del GPS, la numeración correlativa de los códigos y que horarios, precios, fotografías y ambientes apunten a un establecimiento existente. Reporta:

- **ERROR:** dato incorrecto; se corrige antes de continuar.
- **AVISO:** dato posible pero dudoso; se revisa y, si es correcto, se deja.

Código de salida: `0` sin errores, `1` con errores, `2` si no se pudo ejecutar (por ejemplo, falta la carpeta de datos). El script no modifica los datos ni puede saber si un dato es verdadero: eso se comprueba en QGIS sobre imagen satelital (fase 4).

Pruebas del validador (con datos `_ficticio` en `gis/scripts/pruebas/`):

```powershell
& "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe" -m unittest discover -s gis\scripts\pruebas -v
```

---

## Parte 2 — Ficha (una por establecimiento)

> Imprimir esta sección tantas veces como establecimientos se visiten.

### A. Identificación

| Campo | Valor |
|---|---|
| Código (`ZONA-NNN`) | |
| Fecha del levantamiento (AAAA-MM-DD) | |
| Responsable del levantamiento | |
| Zona universitaria | ☐ MOD ☐ CAM ☐ VAL |
| Sector (plan de recorrido, p. ej. MOD-NE) | |
| Nombre del establecimiento | |
| Categoría | ☐ comedor ☐ cafeteria ☐ kiosco ☐ restaurante ☐ puesto |
| Referencia de ubicación (edificio/módulo cercano) | |

### B. Ubicación (en el acceso principal)

| Campo | Valor |
|---|---|
| **Latitud** (grados decimales, 6 decimales) | − 1 7 . _ _ _ _ _ _ |
| **Longitud** (grados decimales, 6 decimales) | − 6 3 . _ _ _ _ _ _ |
| Precisión indicada por el GPS (m) | |
| App / dispositivo utilizado | |

### C. Superficie física (medidas de control)

| Campo | Valor |
|---|---|
| Largo aproximado (m) | |
| Ancho aproximado (m) | |
| Método de medición | ☐ cinta ☐ pasos |
| Cobertura | ☐ techado ☐ parcialmente techado ☐ abierto |
| Número de mesas | |
| Capacidad aproximada (personas sentadas) | |

### D. Ambientes

| N.º | Tipo (`cocina` / `atencion` / `mesas` / `deposito` / `sanitarios` / `otro`) | Largo (m) | Ancho (m) | Observaciones |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |
| 4 | | | | |

### E. Horarios de atención

| Día | Apertura (HH:MM) | Cierre (HH:MM) |
|---|---|---|
| | | |
| | | |
| | | |
| | | |
| | | |
| | | |

Atiende en vacaciones: ☐ sí ☐ no ☐ s/d

### F. Oferta y precios referenciales (opcional)

Tipo de oferta: ☐ desayuno ☐ almuerzo ☐ cena ☐ snacks ☐ bebidas ☐ otro: ________

| Producto | Precio (Bs) |
|---|---|
| | |
| | |
| | |

¿El responsable autorizó registrar precios? ☐ sí ☐ no

### G. Fotografías

| Archivo (`CODIGO_NN.jpg`) | Descripción (fachada / interior / otro) |
|---|---|
| | |
| | |
| | |

### H. Observaciones y validación

Observaciones:

&nbsp;

&nbsp;

Estado de validación: ☐ pendiente ☐ validado ☐ con_dudas

---

## Parte 3 — Correspondencia con el modelo de datos

| Sección de la ficha | Entidad del modelo | Observación |
|---|---|---|
| A. Identificación | `Establecimiento`, `ZonaUniversitaria`, `Categoria` | — |
| B. Ubicación | `Establecimiento` (Point, EPSG:4326) | — |
| C. Superficie física | `Establecimiento` (MultiPolygon, EPSG:4326) | El polígono se digitaliza en QGIS; las medidas de campo sirven de control. Superficie calculada en EPSG:32720. |
| D. Ambientes | **`Ambiente` (entidad nueva propuesta)** | Cambio propuesto para revisar en la tarea 5.1. |
| E. Horarios | `Horario` | — |
| F. Precios | **`PrecioReferencial` (entidad nueva propuesta)** | Cambio propuesto para revisar en la tarea 5.1 (en el modelo preliminar los precios no tenían entidad propia). |
| G. Fotografías | `Fotografia` | — |
| H. Validación | `Establecimiento` (estado de validación) | Atributo propuesto para la tarea 5.1. |
