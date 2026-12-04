# Despliegue en Railway — UAGRM FoodMap (tarea 8.6)

Guía paso a paso para publicar la aplicación en [Railway](https://railway.com) (plan Hobby). Decisiones en ADR-65 (`docs/ARCHITECTURE.md`).

## 1. Arquitectura

```
Internet ──HTTPS──▶ frontend (nginx) ── red privada ──▶ backend (gunicorn) ──▶ db (PostGIS)
  https://<nombre>.up.railway.app      /api /admin /static /media
```

| Servicio | Imagen | Dominio público | Volumen |
|---|---|---|---|
| `db` | `postgis/postgis:17-3.4` (la misma de desarrollo) | No | `/var/lib/postgresql/data` |
| `backend` | `backend/Dockerfile.prod` (Django + gunicorn + WhiteNoise) | No | `/app/media` (fotos) |
| `frontend` | `frontend/Dockerfile.prod` (compilación de Vite + nginx) | **Sí** (HTTPS automático) | — |

- Railway termina el HTTPS en su borde y entrega la petición a nginx con `X-Forwarded-Proto: https`.
- nginx entrega la aplicación compilada y reenvía `/api`, `/admin`, `/static` y `/media` al backend por la red privada (`backend.railway.internal`), como hace Vite en desarrollo. Todo queda en un solo origen: no hace falta CORS.
- El backend y la base no tienen dirección pública.
- Railway vuelve a desplegar cada servicio cuando se hace push a `main` (solo si cambian los archivos que le corresponden, ver *Watch Paths*).

## 2. Antes de empezar

- Probar la versión de producción en la PC (sección 6).
- Generar una clave secreta para Django y una contraseña para la base, **distintas de las de desarrollo**. En PowerShell, con el Python 3.12 del equipo:

  ```powershell
  & "$env:LOCALAPPDATA\Programs\Python\Python312\python.exe" -c "import secrets; print(secrets.token_urlsafe(50))"
  ```

  Ejecutarlo dos veces (una para cada valor). No guardarlas en el repositorio.
- Elegir **una región de EE. UU.** para los tres servicios (Railway no tiene región en Sudamérica): *Settings → Deploy → Regions*.

## 3. Servicio `db` (PostGIS)

1. En el proyecto: **+ Create → Docker Image** → `postgis/postgis:17-3.4`.
2. Cambiarle el nombre a `db` (clic en el nombre del servicio, *Settings → Service Name*). El nombre importa: los otros servicios lo usan en sus variables.
3. **Variables:**

   | Variable | Valor |
   |---|---|
   | `POSTGRES_DB` | `foodmap` |
   | `POSTGRES_USER` | `foodmap_user` |
   | `POSTGRES_PASSWORD` | la contraseña generada |
   | `PGDATA` | `/var/lib/postgresql/data/pgdata` |

   `PGDATA` pone los datos en una subcarpeta del volumen: la raíz de un volumen nuevo trae una carpeta `lost+found` que impide a PostgreSQL inicializarse.
4. **Volumen:** clic derecho en el servicio → *Attach Volume* → ruta `/var/lib/postgresql/data`.
5. **Networking:** no generar dominio público.

## 4. Servicio `backend` (Django)

Es el servicio que ya existe, conectado al repositorio `sebach0/UAGRM-FOODMAP` (rama `main`).

1. Cambiarle el nombre a `backend`.
2. **Settings → Source:** sin *Root Directory* (la imagen se construye desde la raíz porque incluye `gis/`).
3. **Variables** (las de la forma `${{…}}` son referencias a otros servicios; Railway las completa):

   | Variable | Valor |
   |---|---|
   | `RAILWAY_DOCKERFILE_PATH` | `backend/Dockerfile.prod` |
   | `PORT` | `8000` |
   | `DJANGO_SECRET_KEY` | la clave generada |
   | `DJANGO_DEBUG` | `False` |
   | `DJANGO_HTTPS` | `True` |
   | `DJANGO_HSTS_SECONDS` | `86400` (un día; se puede subir cuando todo esté estable) |
   | `DJANGO_ALLOWED_HOSTS` | `${{frontend.RAILWAY_PUBLIC_DOMAIN}},healthcheck.railway.app` |
   | `DJANGO_CSRF_TRUSTED_ORIGINS` | `https://${{frontend.RAILWAY_PUBLIC_DOMAIN}}` |
   | `POSTGRES_DB` | `${{db.POSTGRES_DB}}` |
   | `POSTGRES_USER` | `${{db.POSTGRES_USER}}` |
   | `POSTGRES_PASSWORD` | `${{db.POSTGRES_PASSWORD}}` |
   | `POSTGRES_HOST` | `${{db.RAILWAY_PRIVATE_DOMAIN}}` |
   | `POSTGRES_PORT` | `5432` |

   Sin espacios después de las comas. `healthcheck.railway.app` es el nombre con el que llega la verificación de salud de Railway.
   Las dos variables que usan `frontend` se pueden completar después de crear ese servicio (sección 5).
4. **Volumen:** *Attach Volume* → ruta `/app/media` (fotos de los establecimientos).
5. **Settings → Deploy:**
   - *Pre-deploy Command:* `python manage.py migrate --noinput` (aplica las migraciones antes de cada despliegue).
   - *Healthcheck Path:* `/api/health/` (responde 200 solo si Django llega a PostGIS).
   - *Restart Policy:* On Failure.
6. **Settings → Build → Watch Paths:** `/backend/**` y `/gis/**`.
7. **Networking:** no generar dominio público.

## 5. Servicio `frontend` (nginx)

1. **+ Create → GitHub Repo** → `sebach0/UAGRM-FOODMAP` (otra vez el mismo repositorio).
2. Cambiarle el nombre a `frontend`.
3. **Settings → Source → Root Directory:** `/frontend`.
4. **Variables:**

   | Variable | Valor |
   |---|---|
   | `RAILWAY_DOCKERFILE_PATH` | `Dockerfile.prod` |
   | `BACKEND_URL` | `http://${{backend.RAILWAY_PRIVATE_DOMAIN}}:8000` |

   Railway define `PORT` por su cuenta y nginx escucha en él. Si el despliegue dice que no encuentra el Dockerfile, probar con `frontend/Dockerfile.prod`.
5. **Settings → Deploy → Healthcheck Path:** `/`.
6. **Settings → Build → Watch Paths:** `/frontend/**`.
7. **Settings → Networking → Generate Domain.** Railway muestra la dirección `https://<nombre>.up.railway.app`. Esa es la dirección pública de la aplicación.
8. Volver al `backend` y revisar que `DJANGO_ALLOWED_HOSTS` y `DJANGO_CSRF_TRUSTED_ORIGINS` muestren ese dominio.

Aplicar los cambios (**Deploy**). Orden de arranque: `db` → `backend` (migra y pasa la verificación de salud) → `frontend`.

## 6. Prueba local de la versión de producción

`docker-compose.prod.yml` reproduce los tres servicios en la PC (proyecto `uagrm-foodmap-prod`, separado del de desarrollo). Necesita un archivo de variables **fuera del repositorio** con `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` y `DJANGO_SECRET_KEY`:

```bash
P="docker compose -f docker-compose.prod.yml --env-file <archivo>"
$P up -d --build
$P run --rm backend python manage.py migrate
$P run --rm backend python manage.py importar_gis
$P run --rm backend python manage.py validar_datos
# -> http://localhost:8080
cd e2e && URL_APP=http://localhost:8080 npm test
$P down            # detener (con -v se borran también la base y las fotos de prueba)
```

En local se sirve por HTTP (`DJANGO_HTTPS=False`). El modo HTTPS se comprueba con `check --deploy`:

```bash
$P run --rm -e DJANGO_HTTPS=True -e DJANGO_HSTS_SECONDS=86400 backend python manage.py check --deploy
```

Resultado esperado: solo `security.W005` y `security.W021` (HSTS para subdominios y lista de precarga). Se dejan así a propósito: el dominio `up.railway.app` es de Railway, no del proyecto.

## 7. Cargar los datos (una vez)

En Railway, servicio `backend` → pestaña **Console**. Los comandos se ejecutan a través del script de arranque, que les da el volumen de fotos y los corre sin privilegios:

```sh
/app/docker-entrypoint.prod.sh python manage.py importar_gis --simular   # revisar sin cambiar la base
/app/docker-entrypoint.prod.sh python manage.py importar_gis
/app/docker-entrypoint.prod.sh python manage.py validar_datos            # esperado: 0 errores
/app/docker-entrypoint.prod.sh python manage.py createsuperuser          # usuario del Admin
```

Los datos van dentro de la imagen del backend (`/gis`: capas finales, CSV del levantamiento y fotos). La carga **no** es automática en cada despliegue, para no pisar lo que se edite en el Admin. Si cambia el levantamiento: push a `main` (Railway reconstruye la imagen) y volver a ejecutar `importar_gis` y `validar_datos`.

## 8. Comprobar el despliegue

| Comprobación | Resultado esperado |
|---|---|
| `https://<dominio>/` | La aplicación con el mapa y "API conectada · PostGIS …" |
| `https://<dominio>/api/health/` | `{"status": "ok", …}` |
| `http://<dominio>/` | Redirige a `https://` |
| `https://<dominio>/admin/` | Inicio de sesión del Admin con estilos; con el superusuario entra |
| Ficha de un establecimiento | La foto se ve (dirección `https://<dominio>/media/fotos/…`) |
| Desde el celular: "Mi ubicación", "Más cercano" y "Radio" | El navegador pide permiso y usa la ubicación real (requiere HTTPS) |
| Pruebas e2e: `cd e2e && URL_APP=https://<dominio> npm test` | Todas aprobadas |

## 9. Problemas frecuentes

| Síntoma | Causa probable |
|---|---|
| El backend falla la verificación de salud con 400 | Falta `healthcheck.railway.app` en `DJANGO_ALLOWED_HOSTS`, o hay espacios en la lista |
| El backend falla la verificación de salud con 500/503 | No llega a la base: revisar las variables `POSTGRES_*` y que `db` esté activo |
| La aplicación carga pero dice "sin conexión con el servidor" | `BACKEND_URL` mal escrita en `frontend`, o el backend no está activo |
| 403 "CSRF verification failed" al entrar al Admin | `DJANGO_CSRF_TRUSTED_ORIGINS` no coincide con el dominio (debe empezar con `https://`) |
| Bucle de redirecciones | `DJANGO_HTTPS=True` sin que llegue `X-Forwarded-Proto` (no entrar al backend por otro camino que nginx) |
| La base no arranca: "directory exists but is not empty" | Falta `PGDATA=/var/lib/postgresql/data/pgdata` |
| `migrate` (pre-deploy) falla con `password authentication failed for user "foodmap_user"` | PostgreSQL guardó la contraseña de su **primer** arranque y `POSTGRES_PASSWORD` cambió después (pasó en el despliegue de la 8.6). Sin borrar datos, en `db` → *Console*: `psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "ALTER USER \"$POSTGRES_USER\" PASSWORD '$POSTGRES_PASSWORD';"` (responde `ALTER ROLE`) y *Redeploy* del backend |
| Las fotos dan 404 después de un despliegue | El volumen no está montado en `/app/media`, o no se ejecutó `importar_gis` |
| Errores de la aplicación | Pestaña *Deployments → View Logs* del `backend`: con `DEBUG=False` los errores se escriben ahí |
