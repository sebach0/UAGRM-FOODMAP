"""
UAGRM FoodMap — Tareas 3.3–3.6: valida los CSV del levantamiento en campo.

Lee los cinco CSV transcritos desde las fichas (establecimientos, horarios,
precios, fotografías y ambientes) y reporta:
  - ERROR: dato incorrecto que hay que corregir antes de continuar.
  - AVISO: dato posible pero dudoso, que conviene revisar.

El script NO modifica los datos: solo informa. Tampoco puede saber si un dato
es verdadero (eso se verifica en QGIS sobre imagen satelital, fase 4).

Uso (desde la raíz del repositorio, Python 3.12, solo librería estándar):
    python gis/scripts/validar_levantamiento.py
    python gis/scripts/validar_levantamiento.py --datos <carpeta con los CSV>

Código de salida: 0 = sin errores · 1 = hay errores · 2 = no se pudo ejecutar.

Reglas de formato: ver docs/planning/ficha_levantamiento.md, sección 1.11.
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import re
import sys
import unicodedata
from dataclasses import dataclass
from datetime import date, datetime
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[2]
DATOS_POR_DEFECTO = RAIZ / "gis" / "raw" / "levantamiento"
PLANTILLAS_POR_DEFECTO = RAIZ / "gis" / "raw" / "plantillas"
PREDIOS_POR_DEFECTO = RAIZ / "gis" / "processed" / "predios_osm.geojson"

ARCHIVOS = ("establecimientos", "horarios", "precios", "fotografias", "ambientes")

SIN_DATO = "s/d"
ZONAS = {"MOD", "CAM", "VAL"}
# Sectores del plan de recorrido (docs/planning/plan_recorrido.md, secciones 3 y 4).
SECTORES = {
    "MOD": {"MOD-NO", "MOD-NE", "MOD-SO", "MOD-SE", "MOD-HAB"},
    "CAM": {"CAM-NO", "CAM-NE", "CAM-SO", "CAM-SE"},
    "VAL": {"VAL-O", "VAL-E"},
}
CATEGORIAS = {"comedor", "cafeteria", "kiosco", "restaurante", "puesto"}
METODOS = {"cinta", "pasos"}
COBERTURAS = {"techado", "parcialmente techado", "abierto"}
OFERTAS = {"desayuno", "almuerzo", "cena", "snacks", "bebidas"}  # además "otro: ..."
SI_NO = {"si", "no"}
ESTADOS = {"pendiente", "validado", "con_dudas"}
DIAS = ["lunes", "martes", "miercoles", "jueves", "viernes", "sabado", "domingo"]
TIPOS_AMBIENTE = {"cocina", "atencion", "mesas", "deposito", "sanitarios", "otro"}
TIPOS_FOTO = ("fachada", "interior", "otro")

# Rango geográfico del área del proyecto (Santa Cruz de la Sierra), en grados.
LAT_MIN, LAT_MAX = -18.0, -17.0
LON_MIN, LON_MAX = -64.0, -63.0
PRECISION_MAX_M = 10  # ficha, sección 1.4
MEDIDA_GRANDE_M = 50  # largo/ancho mayores a esto se marcan para revisar

RE_CODIGO = re.compile(r"^(MOD|CAM|VAL)-(\d{3})$")
RE_HORA = re.compile(r"^([01]\d|2[0-3]):([0-5]\d)$")
RE_NUMERO = re.compile(r"^-?\d+(\.\d+)?$")
RE_NUMERO_CON_COMA = re.compile(r"^-?\d+,\d+$")


@dataclass(frozen=True)
class Hallazgo:
    nivel: str  # "ERROR" o "AVISO"
    archivo: str
    fila: int | None  # número de línea en el archivo (1 = encabezados)
    codigo: str | None
    mensaje: str

    def __str__(self) -> str:
        donde = self.archivo
        if self.fila is not None:
            donde += f", fila {self.fila}"
        if self.codigo:
            donde += f" ({self.codigo})"
        return f"{donde}: {self.nivel:5}  {self.mensaje}"


class Validador:
    def __init__(self, predios: dict[str, list[list[list[list[float]]]]]):
        self.predios = predios  # zona -> MultiPolygon (lista de polígonos de anillos [lon, lat])
        self.hallazgos: list[Hallazgo] = []
        self.total_establecimientos = 0
        self.categorias: dict[str, str] = {}  # código -> categoría (la primera fila con ese código)
        self._archivo = ""
        self._fila: int | None = None
        self._codigo: str | None = None

    # --- Registro de hallazgos -------------------------------------------------

    def _en(self, archivo: str, fila: int | None = None, codigo: str | None = None) -> None:
        self._archivo, self._fila, self._codigo = archivo, fila, codigo

    def error(self, mensaje: str) -> None:
        self.hallazgos.append(Hallazgo("ERROR", self._archivo, self._fila, self._codigo, mensaje))

    def aviso(self, mensaje: str) -> None:
        self.hallazgos.append(Hallazgo("AVISO", self._archivo, self._fila, self._codigo, mensaje))

    # --- Comprobaciones de un valor -----------------------------------------------

    def requerido(self, fila: dict, campo: str) -> str | None:
        """Devuelve el valor sin espacios, o None (con ERROR) si está vacío."""
        valor = (fila.get(campo) or "").strip()
        if not valor:
            self.error(f"'{campo}' está vacío (si no se conoce, escribir {SIN_DATO})")
            return None
        return valor

    def en_lista(self, fila: dict, campo: str, permitidos: set[str], admite_sd: bool = True) -> str | None:
        valor = self.requerido(fila, campo)
        if valor is None or (admite_sd and valor == SIN_DATO):
            return valor
        if valor not in permitidos:
            opciones = ", ".join(sorted(permitidos)) + (f", {SIN_DATO}" if admite_sd else "")
            self.error(f"'{campo}' = '{valor}' no es válido (valores permitidos: {opciones})")
            return None
        return valor

    def numero(self, fila: dict, campo: str, admite_sd: bool = True, entero: bool = False) -> float | None:
        valor = self.requerido(fila, campo)
        if valor is None or valor == SIN_DATO:
            if valor == SIN_DATO and not admite_sd:
                self.error(f"'{campo}' es obligatorio y no admite {SIN_DATO}")
            return None
        if RE_NUMERO_CON_COMA.match(valor):
            self.error(f"'{campo}' = '{valor}' usa coma decimal; usar punto (p. ej. {valor.replace(',', '.')})")
            return None
        if not RE_NUMERO.match(valor) or (entero and "." in valor):
            tipo = "un número entero" if entero else "un número"
            self.error(f"'{campo}' = '{valor}' no es {tipo}")
            return None
        return float(valor)

    def fecha(self, fila: dict, campo: str) -> date | None:
        valor = self.requerido(fila, campo)
        if valor is None or valor == SIN_DATO:
            return None
        try:
            resultado = datetime.strptime(valor, "%Y-%m-%d").date()
        except ValueError:
            self.error(f"'{campo}' = '{valor}' no es una fecha AAAA-MM-DD válida")
            return None
        if resultado > date.today():
            self.aviso(f"'{campo}' = '{valor}' es una fecha futura")
        return resultado

    def hora(self, fila: dict, campo: str) -> int | None:
        """Devuelve los minutos desde las 00:00, o None."""
        valor = self.requerido(fila, campo)
        if valor is None:
            return None
        coincidencia = RE_HORA.match(valor)
        if not coincidencia:
            self.error(f"'{campo}' = '{valor}' no tiene formato HH:MM de 24 horas (p. ej. 07:30, 19:00)")
            return None
        return int(coincidencia.group(1)) * 60 + int(coincidencia.group(2))

    # --- Archivos -----------------------------------------------------------------

    def validar_establecimientos(self, filas: list[tuple[int, dict]]) -> dict[str, str]:
        """Valida cada establecimiento. Devuelve {código: zona} de los códigos válidos."""
        codigos: dict[str, str] = {}
        numeros_por_zona: dict[str, list[int]] = {}

        for n, fila in filas:
            codigo = (fila.get("codigo") or "").strip()
            self._en("establecimientos.csv", n, codigo or None)

            coincidencia = RE_CODIGO.match(codigo)
            if not coincidencia:
                self.error(f"código '{codigo}' no tiene el formato ZONA-NNN (p. ej. MOD-001)")
            elif codigo in codigos:
                self.error("código repetido")
            else:
                codigos[codigo] = coincidencia.group(1)
                numeros_por_zona.setdefault(coincidencia.group(1), []).append(int(coincidencia.group(2)))

            zona = self.en_lista(fila, "zona", ZONAS, admite_sd=False)
            if zona and coincidencia and coincidencia.group(1) != zona:
                self.error(f"el código empieza con {coincidencia.group(1)} pero la zona es {zona}")

            permitidos = SECTORES.get(zona, set().union(*SECTORES.values()))
            sector = self.en_lista(fila, "sector", permitidos, admite_sd=False)

            self.fecha(fila, "fecha_levantamiento")
            self.requerido(fila, "responsable")
            self.requerido(fila, "nombre")
            categoria = self.en_lista(fila, "categoria", CATEGORIAS)
            if codigo and categoria:
                self.categorias.setdefault(codigo, categoria)
            if categoria == "puesto":
                self.aviso("categoría 'puesto': se decidió no registrar ambulantes (ver plan de recorrido, sección 1)")
            self.requerido(fila, "referencia_ubicacion")

            self._validar_ubicacion(fila, zona, sector)

            for campo in ("largo_m", "ancho_m"):
                medida = self.numero(fila, campo)
                if medida is not None and medida <= 0:
                    self.error(f"'{campo}' debe ser mayor que 0")
                elif medida is not None and medida > MEDIDA_GRANDE_M:
                    self.aviso(f"'{campo}' = {medida:g} m es muy grande para un establecimiento; revisar")
            self.en_lista(fila, "metodo_medicion", METODOS)
            self.en_lista(fila, "cobertura", COBERTURAS)
            for campo in ("num_mesas", "capacidad_personas"):
                cantidad = self.numero(fila, campo, entero=True)
                if cantidad is not None and cantidad < 0:
                    self.error(f"'{campo}' no puede ser negativo")
            self._validar_oferta(fila)
            self.en_lista(fila, "atiende_vacaciones", SI_NO)
            self.en_lista(fila, "estado_validacion", ESTADOS, admite_sd=False)

        # Correlatividad: si existen MOD-001 y MOD-003, falta MOD-002.
        self._en("establecimientos.csv")
        for zona, numeros in sorted(numeros_por_zona.items()):
            faltantes = sorted(set(range(1, max(numeros) + 1)) - set(numeros))
            if faltantes:
                lista = ", ".join(f"{zona}-{x:03d}" for x in faltantes)
                self.error(f"faltan códigos en la numeración correlativa: {lista}")
        return codigos

    def _validar_ubicacion(self, fila: dict, zona: str | None, sector: str | None) -> None:
        lat = self.numero(fila, "latitud", admite_sd=False)
        lon = self.numero(fila, "longitud", admite_sd=False)
        if lat is not None and lon is not None:
            lat_ok = LAT_MIN <= lat <= LAT_MAX
            lon_ok = LON_MIN <= lon <= LON_MAX
            if not lat_ok and not lon_ok and LAT_MIN <= lon <= LAT_MAX and LON_MIN <= lat <= LON_MAX:
                self.error(f"latitud {lat} y longitud {lon} parecen invertidas (la latitud va primero y empieza con -17)")
            elif not lat_ok:
                self.error(f"latitud {lat} fuera del rango del proyecto ({LAT_MIN} a {LAT_MAX})")
            elif not lon_ok:
                self.error(f"longitud {lon} fuera del rango del proyecto ({LON_MIN} a {LON_MAX})")
            else:
                for campo, valor in (("latitud", fila["latitud"]), ("longitud", fila["longitud"])):
                    decimales = len(valor.strip().split(".")[1]) if "." in valor else 0
                    if decimales < 6:
                        self.aviso(f"'{campo}' tiene {decimales} decimales (la ficha pide 6)")
                if zona in self.predios and self._validar_dentro_del_predio(lon, lat, zona) and sector:
                    calculado = sector_por_coordenadas(zona, lon, lat, self.predios[zona])
                    if calculado and calculado != sector:
                        self.aviso(
                            f"se anotó el sector {sector}, pero las coordenadas caen en {calculado} "
                            "(normal si está junto al límite entre sectores; si no, revisar)"
                        )

        precision = self.numero(fila, "precision_gps_m")
        if precision is None and (fila.get("precision_gps_m") or "").strip() == SIN_DATO:
            self.aviso("precisión GPS sin dato: no se puede saber si la coordenada es confiable")
        elif precision is not None and precision <= 0:
            self.error("'precision_gps_m' debe ser mayor que 0")
        elif precision is not None and precision > PRECISION_MAX_M:
            self.aviso(f"precisión GPS de {precision:g} m (máximo recomendado: {PRECISION_MAX_M} m)")

    def _validar_dentro_del_predio(self, lon: float, lat: float, zona: str) -> bool:
        if punto_en_multipoligono(lon, lat, self.predios[zona]):
            return True
        distancia = distancia_aprox_m(lon, lat, self.predios[zona])
        otra = next((z for z, mp in self.predios.items() if z != zona and punto_en_multipoligono(lon, lat, mp)), None)
        detalle = f"; está dentro de {otra} (¿zona equivocada?)" if otra else ""
        self.error(f"el punto cae fuera del predio {zona} (a unos {distancia:.0f} m del límite){detalle}")
        return False

    def _validar_oferta(self, fila: dict) -> None:
        valor = self.requerido(fila, "tipo_oferta")
        if valor is None or valor == SIN_DATO:
            return
        for parte in (p.strip() for p in valor.split(";")):
            if parte not in OFERTAS and not parte.startswith("otro:"):
                self.error(
                    f"tipo de oferta '{parte}' no es válido (usar {', '.join(sorted(OFERTAS))} "
                    "u 'otro: descripción', separados por ';')"
                )

    def validar_horarios(self, filas: list[tuple[int, dict]], codigos: dict[str, str]) -> None:
        franjas: dict[tuple[str, str], list[tuple[int, int, int]]] = {}
        for n, fila in filas:
            codigo = self._codigo_relacionado("horarios.csv", n, fila, codigos)
            dia = self.requerido(fila, "dia")
            if dia is not None:
                dia = sin_tildes(dia.lower())
                if dia not in DIAS:
                    self.error(f"día '{fila['dia'].strip()}' no es válido (un día por fila: lunes … domingo)")
                    dia = None
            apertura = self.hora(fila, "hora_apertura")
            cierre = self.hora(fila, "hora_cierre")
            if apertura is not None and cierre is not None:
                if apertura >= cierre:
                    self.error("la hora de apertura no es anterior a la de cierre")
                elif codigo and dia:
                    franjas.setdefault((codigo, dia), []).append((apertura, cierre, n))

        for (codigo, dia), lista in franjas.items():
            lista.sort()
            for (_, cierre_a, fila_a), (apertura_b, _, fila_b) in zip(lista, lista[1:]):
                if apertura_b < cierre_a:
                    self._en("horarios.csv", fila_b, codigo)
                    self.aviso(f"la franja del {dia} se superpone con la de la fila {fila_a}")

    def validar_precios(self, filas: list[tuple[int, dict]], codigos: dict[str, str]) -> None:
        for n, fila in filas:
            self._codigo_relacionado("precios.csv", n, fila, codigos)
            self.requerido(fila, "producto")
            precio = self.numero(fila, "precio_bs", admite_sd=False)
            if precio is not None and precio <= 0:
                self.error("'precio_bs' debe ser mayor que 0")
            self.fecha(fila, "fecha_consulta")

    def validar_fotografias(self, filas: list[tuple[int, dict]], codigos: dict[str, str]) -> None:
        archivos: dict[str, int] = {}
        con_fachada: set[str] = set()
        for n, fila in filas:
            codigo = self._codigo_relacionado("fotografias.csv", n, fila, codigos)
            archivo = self.requerido(fila, "archivo")
            if archivo is not None:
                if archivo in archivos:
                    self.error(f"archivo '{archivo}' repetido (ya figura en la fila {archivos[archivo]})")
                archivos.setdefault(archivo, n)
                esperado = re.match(r"^((?:MOD|CAM|VAL)-\d{3})_\d{2}\.jpe?g$", archivo, re.IGNORECASE)
                if not esperado:
                    self.error(f"archivo '{archivo}' no sigue el formato CODIGO_NN.jpg (p. ej. MOD-001_01.jpg)")
                elif codigo and esperado.group(1).upper() != codigo:
                    self.error(f"el archivo '{archivo}' corresponde a {esperado.group(1)}, no a {codigo}")
            descripcion = self.requerido(fila, "descripcion")
            if descripcion is not None:
                tipo = descripcion.lower().split()[0] if descripcion.split() else ""
                if tipo not in TIPOS_FOTO:
                    self.error(f"la descripción debe empezar con: {', '.join(TIPOS_FOTO)}")
                elif tipo == "fachada" and codigo:
                    con_fachada.add(codigo)
            self.fecha(fila, "fecha")

        self._en("fotografias.csv")
        for codigo in sorted(set(codigos) - con_fachada):
            self._codigo = codigo
            # ADR-66: un kiosco puede cargarse sin foto (puestos pequeños, a veces
            # cerrados); queda como aviso para completarla después.
            if self.categorias.get(codigo) == "kiosco":
                self.aviso("el kiosco no tiene foto de fachada (permitido; conviene agregarla)")
            else:
                self.error("el establecimiento no tiene foto de fachada (obligatoria)")

    def validar_ambientes(self, filas: list[tuple[int, dict]], codigos: dict[str, str]) -> None:
        vistos: dict[tuple[str, int], int] = {}
        for n, fila in filas:
            codigo = self._codigo_relacionado("ambientes.csv", n, fila, codigos)
            numero = self.numero(fila, "numero", admite_sd=False, entero=True)
            if numero is not None and numero < 1:
                self.error("'numero' debe ser 1 o mayor")
            elif numero is not None and codigo:
                clave = (codigo, int(numero))
                if clave in vistos:
                    self.error(f"ambiente N.º {int(numero)} repetido (ya figura en la fila {vistos[clave]})")
                vistos.setdefault(clave, n)
            tipo = self.en_lista(fila, "tipo_ambiente", TIPOS_AMBIENTE, admite_sd=False)
            if tipo == "otro" and not (fila.get("observaciones") or "").strip():
                self.aviso("ambiente de tipo 'otro' sin descripción en observaciones")
            for campo in ("largo_m", "ancho_m"):
                medida = self.numero(fila, campo)
                if medida is not None and medida <= 0:
                    self.error(f"'{campo}' debe ser mayor que 0")

    def _codigo_relacionado(self, archivo: str, n: int, fila: dict, codigos: dict[str, str]) -> str | None:
        """Comprueba que la fila apunte a un establecimiento existente."""
        codigo = (fila.get("codigo_establecimiento") or "").strip()
        self._en(archivo, n, codigo or None)
        if not codigo:
            self.error("'codigo_establecimiento' está vacío")
            return None
        if codigo not in codigos:
            self.error(f"el código {codigo} no existe en establecimientos.csv")
            return None
        return codigo


# --- Geometría (sin dependencias) ---------------------------------------------------


def punto_en_anillo(x: float, y: float, anillo: list[list[float]]) -> bool:
    """Algoritmo de ray casting: se traza una semirrecta desde el punto hacia el
    este y se cuentan los cruces con los lados del anillo. Impar = adentro."""
    adentro = False
    for (x1, y1), (x2, y2) in zip(anillo, anillo[1:]):
        if (y1 > y) != (y2 > y) and x < (x2 - x1) * (y - y1) / (y2 - y1) + x1:
            adentro = not adentro
    return adentro


def punto_en_multipoligono(x: float, y: float, multipoligono: list) -> bool:
    """Dentro de alguna parte: dentro del anillo exterior y fuera de sus huecos."""
    return any(
        punto_en_anillo(x, y, poligono[0]) and not any(punto_en_anillo(x, y, hueco) for hueco in poligono[1:])
        for poligono in multipoligono
    )


def distancia_aprox_m(lon: float, lat: float, multipoligono: list) -> float:
    """Distancia aproximada (m) del punto al borde más cercano. Usa una proyección
    equirectangular local, suficiente para distancias cortas en el reporte. Las
    mediciones oficiales del proyecto se hacen en EPSG:32720 con PostGIS."""
    m_por_grado_lat = 110_574
    m_por_grado_lon = 111_320 * math.cos(math.radians(lat))

    def a_metros(punto: list[float]) -> tuple[float, float]:
        return (punto[0] - lon) * m_por_grado_lon, (punto[1] - lat) * m_por_grado_lat

    minima = math.inf
    for poligono in multipoligono:
        for anillo in poligono:
            for a, b in zip(anillo, anillo[1:]):
                (ax, ay), (bx, by) = a_metros(a), a_metros(b)
                dx, dy = bx - ax, by - ay
                largo2 = dx * dx + dy * dy
                t = 0.0 if largo2 == 0 else max(0.0, min(1.0, -(ax * dx + ay * dy) / largo2))
                minima = min(minima, math.hypot(ax + t * dx, ay + t * dy))
    return minima


def sector_por_coordenadas(zona: str, lon: float, lat: float, multipoligono: list) -> str | None:
    """Sector según el plan de recorrido: cuadrantes del rectángulo envolvente de la
    parte principal del predio (VAL solo oeste/este). En MOD, la parte 2 (Facultad del
    Hábitat) es el sector MOD-HAB. Devuelve None si el punto no está en el predio."""
    if zona == "MOD" and len(multipoligono) > 1 and punto_en_multipoligono(lon, lat, multipoligono[1:]):
        return "MOD-HAB"
    if not punto_en_multipoligono(lon, lat, multipoligono[:1]):
        return None
    anillo = multipoligono[0][0]
    lon_media = (min(p[0] for p in anillo) + max(p[0] for p in anillo)) / 2
    lat_media = (min(p[1] for p in anillo) + max(p[1] for p in anillo)) / 2
    este_oeste = "E" if lon > lon_media else "O"
    if zona == "VAL":
        return f"VAL-{este_oeste}"
    return f"{zona}-{'N' if lat > lat_media else 'S'}{este_oeste}"


def sin_tildes(texto: str) -> str:
    return "".join(c for c in unicodedata.normalize("NFD", texto) if unicodedata.category(c) != "Mn")


# --- Lectura -------------------------------------------------------------------------


def leer_predios(ruta: Path) -> dict[str, list]:
    coleccion = json.loads(ruta.read_text(encoding="utf-8"))
    predios = {}
    for feature in coleccion["features"]:
        geometria = feature["geometry"]
        partes = geometria["coordinates"] if geometria["type"] == "MultiPolygon" else [geometria["coordinates"]]
        predios[feature["properties"]["zona"]] = partes
    return predios


def leer_encabezados(ruta: Path) -> list[str]:
    with ruta.open(encoding="utf-8-sig", newline="") as archivo:
        return next(csv.reader(archivo))


def leer_csv(ruta: Path, esperados: list[str], validador: Validador) -> list[tuple[int, dict]] | None:
    """Devuelve [(número de línea, fila)], o None si el archivo no se puede validar."""
    nombre = ruta.name
    validador._en(nombre)
    try:
        texto = ruta.read_bytes().decode("utf-8-sig")
    except UnicodeDecodeError:
        validador.error("el archivo no está en UTF-8 (en Excel: Guardar como → 'CSV UTF-8')")
        return None
    lector = csv.DictReader(texto.splitlines())
    if lector.fieldnames != esperados:
        validador.error(
            f"las columnas no coinciden con la plantilla. Esperadas: {', '.join(esperados)}. "
            f"Encontradas: {', '.join(lector.fieldnames or [])}"
        )
        return None
    filas = []
    for fila in lector:
        n = lector.line_num
        if None in fila:
            primera = next(iter(fila.values()), None) or ""
            validador._en(nombre, n, primera.strip() or None)
            validador.error("la fila tiene más valores que columnas (¿una coma sin comillas o una coma decimal?)")
            continue
        if not any((valor or "").strip() for valor in fila.values()):
            continue  # fila vacía
        filas.append((n, fila))
    return filas


def validar(datos: Path, plantillas: Path, predios: Path) -> Validador:
    validador = Validador(leer_predios(predios))
    tablas: dict[str, list[tuple[int, dict]]] = {}
    for nombre in ARCHIVOS:
        ruta = datos / f"{nombre}.csv"
        if not ruta.exists():
            validador._en(f"{nombre}.csv")
            validador.error(f"no existe en {datos} (copiarlo desde {plantillas})")
            tablas[nombre] = []
            continue
        tablas[nombre] = leer_csv(ruta, leer_encabezados(plantillas / f"{nombre}.csv"), validador) or []

    codigos = validador.validar_establecimientos(tablas["establecimientos"])
    validador.validar_horarios(tablas["horarios"], codigos)
    validador.validar_precios(tablas["precios"], codigos)
    validador.validar_fotografias(tablas["fotografias"], codigos)
    validador.validar_ambientes(tablas["ambientes"], codigos)
    validador.total_establecimientos = len(tablas["establecimientos"])
    return validador


def main() -> int:
    # En Windows, la salida redirigida (a un archivo o a otra herramienta) usa la página
    # de códigos del sistema y rompe las tildes: se fuerza UTF-8.
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    parser =argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--datos", type=Path, default=DATOS_POR_DEFECTO, help="Carpeta con los CSV del levantamiento.")
    parser.add_argument("--plantillas", type=Path, default=PLANTILLAS_POR_DEFECTO, help="Carpeta con las plantillas.")
    parser.add_argument("--predios", type=Path, default=PREDIOS_POR_DEFECTO, help="GeoJSON con los límites de los predios.")
    args = parser.parse_args()

    if not args.datos.is_dir():
        print(f"No existe la carpeta de datos: {args.datos}", file=sys.stderr)
        print(f"Crearla y copiar dentro las plantillas de {args.plantillas}.", file=sys.stderr)
        return 2
    for ruta in (args.plantillas, args.predios):
        if not ruta.exists():
            print(f"No existe: {ruta}", file=sys.stderr)
            return 2

    validador = validar(args.datos, args.plantillas, args.predios)
    errores = sum(h.nivel == "ERROR" for h in validador.hallazgos)
    avisos = len(validador.hallazgos) - errores

    orden = {nombre + ".csv": i for i, nombre in enumerate(ARCHIVOS)}
    for hallazgo in sorted(validador.hallazgos, key=lambda h: (orden.get(h.archivo, 99), h.fila or 0)):
        print(hallazgo)
    if validador.hallazgos:
        print()
    print(f"Resumen: {validador.total_establecimientos} establecimientos, {errores} errores, {avisos} avisos.")
    print("Corregir los errores antes de continuar." if errores else "Sin errores.")
    return 1 if errores else 0


if __name__ == "__main__":
    sys.exit(main())
