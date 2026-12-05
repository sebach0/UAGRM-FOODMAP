"""
Modelos del módulo M02 — Establecimientos de comida y sus datos asociados.

Origen de los datos:
- Establecimiento: gis/geojson/establecimientos.geojson (punto, levantamiento en
  campo) y gis/geojson/superficies.geojson (polígono digitalizado, ADR-36).
- Horario, PrecioReferencial, Fotografia y Ambiente: CSV de
  gis/raw/levantamiento/, unidos por el código del establecimiento.

Convenciones:
- Geometrías en EPSG:4326 (ADR-02). El área no se guarda: se calcula con
  ST_Area sobre ST_Transform(superficie, 32720) cuando hace falta (ADR-38).
- Un dato desconocido ("s/d" en la ficha) se guarda como NULL en números,
  fechas y booleanos, y como texto vacío en los campos de texto.
- No se guardan "responsable" (dato personal) ni "num_mesas" (ADR-35).
"""

from decimal import Decimal

from django.contrib.gis.db import models
from django.contrib.gis.db.models.functions import Transform
from django.contrib.postgres.indexes import GistIndex
from django.core.exceptions import ValidationError
from django.core.validators import MinValueValidator, RegexValidator
from django.db.models import Q

from apps.zones.models import ZonaUniversitaria

UTM_20S = 32720  # EPSG de los cálculos métricos (ADR-02)

# Sectores del plan de recorrido (docs/planning/plan_recorrido.md). El prefijo
# es el código de la zona a la que pertenece cada sector.
SECTORES = [
    ("MOD-NO", "Módulos — noroeste"),
    ("MOD-NE", "Módulos — noreste"),
    ("MOD-SO", "Módulos — suroeste"),
    ("MOD-SE", "Módulos — sureste"),
    ("MOD-HAB", "Módulos — Facultad del Hábitat"),
    ("CAM-NO", "Campus Universitario — noroeste"),
    ("CAM-NE", "Campus Universitario — noreste"),
    ("CAM-SO", "Campus Universitario — suroeste"),
    ("CAM-SE", "Campus Universitario — sureste"),
    ("VAL-O", "Vallecitos — oeste"),
    ("VAL-E", "Vallecitos — este"),
]

# Medidas en metros con precisión de centímetros; nunca negativas ni cero.
POSITIVO = [MinValueValidator(Decimal("0.01"))]


class Categoria(models.Model):
    """Categoría de establecimiento con su criterio de clasificación (ficha, sección 1.7; ADR-39)."""

    codigo = models.SlugField("código", max_length=20, unique=True)
    nombre = models.CharField(max_length=60)
    criterio = models.TextField(help_text="Criterio observable para asignar la categoría.")
    orden = models.PositiveSmallIntegerField(default=0, help_text="Orden en listas y leyendas.")

    class Meta:
        verbose_name = "categoría"
        verbose_name_plural = "categorías"
        ordering = ["orden", "nombre"]

    def __str__(self) -> str:
        return self.nombre


class Establecimiento(models.Model):
    """Lugar de comida o comedor dentro de una zona universitaria."""

    class Confianza(models.TextChoices):
        ALTA = "alta", "Alta"
        MEDIA = "media", "Media"
        BAJA = "baja", "Baja"

    class MetodoMedicion(models.TextChoices):
        CINTA = "cinta", "Cinta métrica"
        PASOS = "pasos", "Pasos"

    class Cobertura(models.TextChoices):
        TECHADO = "techado", "Techado"
        PARCIAL = "parcialmente techado", "Parcialmente techado"
        ABIERTO = "abierto", "Abierto"

    class EstadoValidacion(models.TextChoices):
        PENDIENTE = "pendiente", "Pendiente"
        VALIDADO = "validado", "Validado"
        CON_DUDAS = "con_dudas", "Con dudas"

    # --- Identificación -----------------------------------------------------
    codigo = models.CharField(
        "código", max_length=7, unique=True,
        validators=[RegexValidator(r"^(MOD|CAM|VAL)-\d{3}$", "Formato esperado: MOD-001, CAM-001 o VAL-001.")],
    )
    zona = models.ForeignKey(
        ZonaUniversitaria, on_delete=models.PROTECT, related_name="establecimientos",
    )
    sector = models.CharField(max_length=7, choices=SECTORES)
    nombre = models.CharField(
        max_length=150, blank=True, help_text="Vacío si el local no tiene nombre visible.",
    )
    categoria = models.ForeignKey(
        Categoria, on_delete=models.PROTECT, related_name="establecimientos",
        verbose_name="categoría",
    )
    referencia_ubicacion = models.CharField("referencia de ubicación", max_length=200, blank=True)

    # --- Geometrías (EPSG:4326) ---------------------------------------------
    # La ubicación se toma en la entrada principal y define a qué zona
    # pertenece el establecimiento (ADR-36).
    ubicacion = models.PointField("ubicación", srid=4326)
    # Superficie física digitalizada sobre imagen satelital; puede faltar.
    superficie = models.MultiPolygonField(srid=4326, null=True, blank=True)
    superficie_criterio = models.CharField(
        "criterio de la superficie", max_length=200, blank=True,
        help_text="Contorno de techo visible o estimado según conocimiento del lugar.",
    )
    superficie_confianza = models.CharField(
        "confianza de la superficie", max_length=5, choices=Confianza.choices, blank=True,
    )
    superficie_fuente_imagen = models.CharField("imagen de referencia", max_length=100, blank=True)
    superficie_observaciones = models.TextField("observaciones de la superficie", blank=True)

    # --- Datos del levantamiento en campo ------------------------------------
    fecha_levantamiento = models.DateField("fecha de levantamiento")
    precision_gps_m = models.DecimalField(
        "precisión GPS (m)", max_digits=6, decimal_places=2, null=True, blank=True,
        validators=POSITIVO,
    )
    app_gps = models.CharField("aplicación GPS", max_length=50, blank=True)
    largo_m = models.DecimalField(
        "largo (m)", max_digits=6, decimal_places=2, null=True, blank=True, validators=POSITIVO,
    )
    ancho_m = models.DecimalField(
        "ancho (m)", max_digits=6, decimal_places=2, null=True, blank=True, validators=POSITIVO,
    )
    metodo_medicion = models.CharField(
        "método de medición", max_length=5, choices=MetodoMedicion.choices, blank=True,
    )
    cobertura = models.CharField(max_length=20, choices=Cobertura.choices, blank=True)
    capacidad_personas = models.PositiveSmallIntegerField("capacidad (personas)", null=True, blank=True)
    tipo_oferta = models.CharField(
        "tipo de oferta", max_length=200, blank=True,
        help_text="Valores de la ficha separados por «;» (p. ej. desayuno;snacks).",
    )
    atiende_vacaciones = models.BooleanField(
        "atiende en vacaciones", null=True, blank=True, help_text="Vacío si no se sabe.",
    )
    estado_validacion = models.CharField(
        "estado de validación", max_length=10, choices=EstadoValidacion.choices,
        default=EstadoValidacion.PENDIENTE,
    )
    observaciones = models.TextField(blank=True)

    class Meta:
        verbose_name = "establecimiento"
        verbose_name_plural = "establecimientos"
        ordering = ["codigo"]
        indexes = [
            # Índice espacial funcional en UTM 20S (tarea 5.7, ADR-52). Las
            # distancias y los radios se miden sobre ST_Transform(ubicacion, 32720);
            # el índice GiST de la columna (en 4326) no sirve para esa expresión,
            # este sí, porque indexa exactamente la expresión transformada.
            GistIndex(Transform("ubicacion", UTM_20S), name="establecimiento_ubicacion_utm"),
        ]
        constraints = [
            # Respaldo en la base de datos de la regla del código: aunque se
            # cargue sin pasar por clean(), el prefijo debe ser una zona válida.
            models.CheckConstraint(
                condition=Q(codigo__regex=r"^(MOD|CAM|VAL)-[0-9]{3}$"),
                name="establecimiento_codigo_formato",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.codigo} — {self.nombre or 'sin nombre'}"

    def clean(self) -> None:
        """Reglas que relacionan campos entre sí; las aplica el Admin al guardar."""
        super().clean()
        if self.zona_id is None:
            return  # el error de zona obligatoria ya lo informa Django
        zona = self.zona.codigo
        errores = {}
        if self.codigo and not self.codigo.startswith(f"{zona}-"):
            errores["codigo"] = f"El código debe empezar por {zona}-, la zona elegida."
        if self.sector and not self.sector.startswith(f"{zona}-"):
            errores["sector"] = f"El sector no pertenece a la zona {zona}."
        # La entrada del local tiene que estar dentro del predio (incluido el
        # borde). La superficie no se comprueba: puede cruzar el límite de
        # OSM donde este es impreciso (ADR-36).
        if self.ubicacion and not self.zona.geom.covers(self.ubicacion):
            errores["ubicacion"] = f"La ubicación queda fuera de la zona {zona}."
        if errores:
            raise ValidationError(errores)


class Horario(models.Model):
    """Franja de atención de un día (una fila por franja, ficha sección 1.8)."""

    class Dia(models.IntegerChoices):
        # Números para que el orden sea lunes → domingo y no alfabético.
        LUNES = 1, "lunes"
        MARTES = 2, "martes"
        MIERCOLES = 3, "miércoles"
        JUEVES = 4, "jueves"
        VIERNES = 5, "viernes"
        SABADO = 6, "sábado"
        DOMINGO = 7, "domingo"

    establecimiento = models.ForeignKey(
        Establecimiento, on_delete=models.CASCADE, related_name="horarios",
    )
    dia = models.PositiveSmallIntegerField("día", choices=Dia.choices)
    hora_apertura = models.TimeField("apertura")
    hora_cierre = models.TimeField("cierre")

    class Meta:
        verbose_name = "horario"
        verbose_name_plural = "horarios"
        ordering = ["establecimiento", "dia", "hora_apertura"]
        constraints = [
            models.CheckConstraint(
                condition=Q(hora_cierre__gt=models.F("hora_apertura")),
                name="horario_cierre_posterior",
            ),
            models.UniqueConstraint(
                fields=["establecimiento", "dia", "hora_apertura"], name="horario_franja_unica",
            ),
        ]

    def __str__(self) -> str:
        return (
            f"{self.establecimiento.codigo} {self.get_dia_display()} "
            f"{self.hora_apertura:%H:%M}–{self.hora_cierre:%H:%M}"
        )


class PrecioReferencial(models.Model):
    """Precio de un producto, solo si estaba exhibido o lo dio el responsable."""

    establecimiento = models.ForeignKey(
        Establecimiento, on_delete=models.CASCADE, related_name="precios",
    )
    producto = models.CharField(max_length=150)
    precio_bs = models.DecimalField(
        "precio (Bs)", max_digits=8, decimal_places=2, validators=POSITIVO,
    )
    fecha_consulta = models.DateField("fecha de consulta")

    class Meta:
        verbose_name = "precio referencial"
        verbose_name_plural = "precios referenciales"
        ordering = ["establecimiento", "producto"]
        constraints = [
            models.CheckConstraint(condition=Q(precio_bs__gt=0), name="precio_positivo"),
        ]

    def __str__(self) -> str:
        return f"{self.producto}: Bs {self.precio_bs}"


class Fotografia(models.Model):
    """Foto de un establecimiento (versión reducida, sin rostros; ficha sección 1.9)."""

    class Tipo(models.TextChoices):
        FACHADA = "fachada", "Fachada o acceso"
        INTERIOR = "interior", "Interior"
        OTRO = "otro", "Otro"

    establecimiento = models.ForeignKey(
        Establecimiento, on_delete=models.CASCADE, related_name="fotografias",
    )
    # ImageField exige Pillow: Django comprueba que el archivo sea una imagen.
    # Se guarda en MEDIA_ROOT/fotos/ con el nombre CODIGO_NN.jpg.
    imagen = models.ImageField(upload_to="fotos/")
    tipo = models.CharField(max_length=10, choices=Tipo.choices)
    descripcion = models.CharField(
        "descripción", max_length=200, blank=True,
        help_text="Detalle opcional, p. ej. «con permiso».",
    )
    fecha = models.DateField()

    class Meta:
        verbose_name = "fotografía"
        verbose_name_plural = "fotografías"
        ordering = ["establecimiento", "imagen"]

    def __str__(self) -> str:
        return self.imagen.name


class Ambiente(models.Model):
    """Ambiente de un establecimiento, para la tabla de infraestructura (tarea 8.4)."""

    class Tipo(models.TextChoices):
        COCINA = "cocina", "Cocina"
        ATENCION = "atencion", "Atención"
        MESAS = "mesas", "Mesas"
        DEPOSITO = "deposito", "Depósito"
        SANITARIOS = "sanitarios", "Sanitarios"
        OTRO = "otro", "Otro"

    establecimiento = models.ForeignKey(
        Establecimiento, on_delete=models.CASCADE, related_name="ambientes",
    )
    numero = models.PositiveSmallIntegerField("número")
    tipo = models.CharField(max_length=10, choices=Tipo.choices)
    largo_m = models.DecimalField(
        "largo (m)", max_digits=6, decimal_places=2, null=True, blank=True, validators=POSITIVO,
    )
    ancho_m = models.DecimalField(
        "ancho (m)", max_digits=6, decimal_places=2, null=True, blank=True, validators=POSITIVO,
    )
    observaciones = models.TextField(blank=True)

    class Meta:
        verbose_name = "ambiente"
        verbose_name_plural = "ambientes"
        ordering = ["establecimiento", "numero"]
        constraints = [
            models.UniqueConstraint(fields=["establecimiento", "numero"], name="ambiente_numero_unico"),
        ]

    def __str__(self) -> str:
        return f"{self.establecimiento.codigo} — ambiente {self.numero} ({self.get_tipo_display()})"
