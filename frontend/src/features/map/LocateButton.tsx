// Botón "Mi ubicación" (diseño de la tarea 6.1). En la maqueta está
// desactivado: la geolocalización, con permiso del usuario, es la tarea 7.1.
// Va debajo de los botones de zoom de Leaflet (esquina superior izquierda).
// En pantallas táctiles o angostas mide 44 px, igual que los botones de zoom
// (index.css), y baja para quedar debajo de ellos: 10 + 2 × 44 + bordes ≈ 112.
export default function LocateButton() {
  return (
    <button
      type="button"
      disabled
      title="Mi ubicación (se activa en la tarea 7.1)"
      aria-label="Mostrar mi ubicación"
      className="absolute top-[84px] left-[10px] z-[1000] flex size-[34px] tactil:top-[112px] tactil:size-[48px] items-center justify-center rounded border-2 border-black/20 bg-white bg-clip-padding text-stone-700 disabled:cursor-not-allowed disabled:text-stone-400"
    >
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" className="size-5" aria-hidden="true">
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
      </svg>
    </button>
  )
}
