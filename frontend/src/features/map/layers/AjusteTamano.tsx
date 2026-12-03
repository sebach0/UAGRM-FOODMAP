import { useEffect } from 'react'
import { useMap } from 'react-leaflet'

// Leaflet solo recalcula su tamaño cuando cambia el de la ventana. Si cambia
// el del contenedor sin que cambie la ventana (por ejemplo, al ocultar el
// panel lateral, tarea 6.8), quedarían franjas grises sin teselas.
// ResizeObserver avisa de cualquier cambio de tamaño del contenedor.
export default function AjusteTamano() {
  const map = useMap()

  useEffect(() => {
    const observador = new ResizeObserver(() => map.invalidateSize())
    observador.observe(map.getContainer())
    return () => observador.disconnect()
  }, [map])

  return null
}
