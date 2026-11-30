import L from 'leaflet'
import iconRetinaUrl from 'leaflet/dist/images/marker-icon-2x.png'
import iconUrl from 'leaflet/dist/images/marker-icon.png'
import shadowUrl from 'leaflet/dist/images/marker-shadow.png'

// Problema: Leaflet calcula la ruta de sus imágenes a partir de su CSS,
// y esa ruta se rompe cuando Vite empaqueta el proyecto (el marcador queda sin ícono).
// Solución: importar las imágenes (Vite les asigna una URL válida) y definir
// explícitamente el ícono por defecto de todos los marcadores.
export const defaultMarkerIcon = L.icon({
  iconUrl,
  iconRetinaUrl,
  shadowUrl,
  iconSize: [25, 41], // tamaño de la imagen en píxeles
  iconAnchor: [12, 41], // punto del ícono que coincide con la coordenada (la punta)
  popupAnchor: [1, -34], // posición del popup respecto al ancla
  shadowSize: [41, 41],
})

L.Marker.prototype.options.icon = defaultMarkerIcon
