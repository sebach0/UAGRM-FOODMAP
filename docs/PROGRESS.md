# Registro de progreso — UAGRM FoodMap

Registro cronológico del avance **real**. Cada entrada distingue lo **implementado** de lo **probado**. No se registran pruebas no ejecutadas como exitosas.

---

## Fase 1 — Planificación ✅

- Alcance, stack, módulos, casos de uso, modelo de datos preliminar, arquitectura y roadmap definidos y aprobados (tareas 1.1 a 1.5).
- Implementado: documentación de planificación (ver `CLAUDE.md`, `docs/ARCHITECTURE.md`, `docs/ROADMAP.md`).
- Probado: no aplica.

---

## Tarea 2.1 — Verificación del repositorio y del entorno ✅

**Fecha:** 2026-11-30 · **Equipo:** laptop del trabajo · **Modo:** solo lectura (sin cambios).

### Evidencias del repositorio

| Verificación | Resultado |
|---|---|
| `git rev-parse --is-inside-work-tree` | `true` |
| Rama actual | `main`, al día con `origin/main` |
| `git status` | Árbol de trabajo limpio |
| `git remote -v` | `origin` → https://github.com/sebach0/UAGRM-FOODMAP.git |
| `git ls-remote --heads origin` | Responde `refs/heads/main` (acceso a GitHub OK) |
| `git log` | 1 commit: `bd0c8a5 Initial commit` |
| Archivos versionados | `README.md` |
| `core.autocrlf` | `true` (configuración del sistema) |

### Evidencias del entorno

| Herramienta | Versión / estado |
|---|---|
| Git | 2.56.0.windows.4 |
| Node.js | v26.13.0 |
| npm | 12.2.1 |
| Python 3.12 | 3.12.10 en `%LOCALAPPDATA%\Programs\Python\Python312\` — **no está en el PATH** |
| pip | 25.0.1 (Python 3.12, invocado por ruta completa) |
| Lanzador `py` | Instalado, no en el PATH; versión por defecto 3.12 |
| Python 3.14.3 | Instalado por `uv` (no se usará) |
| Docker / WSL | No disponibles (restricción conocida) |

### Problemas detectados

1. Python 3.12 fuera del PATH; `python` apunta al alias de Microsoft Store. → Usar ruta completa / entorno virtual (tarea 2.5).
2. Coexisten Python 3.12 y 3.14. → Fijar 3.12 explícitamente.
3. GeoDjango requiere GDAL/GEOS/PROJ nativos no disponibles en la laptop. → Ejecución en PC con Docker.
4. Node 26 muy reciente. → Verificar compatibilidad con Vite en 2.3; fijar Node LTS en Dockerfile.
5. `autocrlf=true`. → `.gitattributes` con LF (tarea 2.2).
6. PowerShell 5.1 muestra mal UTF-8 sin BOM. → Escribir archivos en UTF-8 explícito.

- Implementado: diagnóstico (sin cambios en archivos).
- Probado: comandos de verificación ejecutados (salidas resumidas arriba).
- Aprobación del usuario: sí.

---

## Tarea 2.2 — Estructura de carpetas y documentación ✅

**Fecha:** 2026-11-30 · **Equipo:** laptop del trabajo.

- Implementado:
  - `.gitattributes` (LF en repositorio; CRLF para `.ps1/.bat/.cmd`; binarios marcados).
  - `.gitignore` (Python, Node, `.env`, editores, temporales QGIS, fotos originales y videos).
  - `.env.example` (valores de ejemplo, sin credenciales reales).
  - Carpetas `backend/`, `gis/{raw,processed,geojson,qgis,maps}/`, `docs/{requirements,diagrams,planning,tests}/` con `.gitkeep`.
  - `CLAUDE.md`, `README.md` ampliado, `docs/ROADMAP.md`, `docs/PROGRESS.md`, `docs/ARCHITECTURE.md`.
- Decisiones: versionar datos de levantamiento livianos y fotos reducidas; excluir originales pesados y videos. Sin archivo LICENSE por ahora.
- Probado:
  - `git check-ignore`: `.env`, `node_modules/`, `.venv/`, `gis/raw/fotos_originales/` y `*.mp4` ignorados; `.env.example` no ignorado.
  - `git check-attr`: `.md` → `eol=lf`; `.ps1` → `eol=crlf`; `.jpg`/`.gpkg` → binarios.
  - Archivos de texto en UTF-8 sin BOM y sin CRLF.
  - Búsqueda de credenciales: solo valores de ejemplo (`cambiar_esto`).
  - `frontend/` no existe (se crea en 2.3).
- Aprobación del usuario: sí. Commit y push a `origin/main` autorizados.
