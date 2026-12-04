// Establecimiento elegido, compartido por el mapa y el panel (tarea 6.4).
export interface Seleccion {
  codigo: string
  // Desde dónde se eligió: al elegir en el mapa, el panel se abre en la Ficha
  // (en móvil, abre la hoja); al elegir en la lista, el mapa se desplaza hasta él.
  // 'analisis' (tarea 7.3): resultado del más cercano; el panel se queda en
  // Análisis y el mapa encuadra la ubicación y el local (CapaMasCercano).
  origen: 'mapa' | 'lista' | 'analisis'
  // true si elegirlo cambió la zona del selector: el encuadre del predio ya lo
  // deja a la vista y el mapa no se desplaza por separado.
  cambioZona: boolean
  // Aumenta en cada elección: elegir de nuevo el mismo local vuelve a abrir la
  // ficha y a mostrarlo.
  n: number
}
