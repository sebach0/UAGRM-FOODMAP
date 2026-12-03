# Copia temporal de las capas finales

Estos 4 archivos son una **copia exacta** de `gis/geojson/` (tarea 4.7), hecha en la tarea 6.2 para que el frontend dibuje las capas reales antes de que exista la API (ADR-47).

- **No editar aquí.** La fuente es `gis/geojson/`; si cambia, se vuelve a copiar.
- Vite no puede leer fuera de `frontend/` y el contenedor del frontend no monta `gis/` (ADR-13); por eso la copia.
- **Se borran en la tarea 6.3**, cuando el frontend cargue los datos desde la API REST.
- Licencias: zonas y senderos, ODbL 1.0 (© colaboradores de OpenStreetMap); establecimientos y superficies, datos propios del proyecto (superficies trazadas sobre Esri World Imagery, ADR-36). Detalle en `gis/geojson/README.md`.

Para comprobar que la copia sigue igual a la fuente (desde la raíz del repositorio, en Git Bash):

```bash
for f in zonas senderos superficies establecimientos; do
  cmp gis/geojson/$f.geojson frontend/public/data/real/$f.geojson && echo "$f: igual"
done
```
