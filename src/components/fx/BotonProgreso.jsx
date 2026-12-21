import { Check } from "lucide-react"

/**
 * 6) Botón a progreso: al trabajar, el botón se encoge a un círculo con un anillo que avanza
 * (o gira si no se conoce el avance) y termina con un check.
 * estado: "listo" | "cargando" | "hecho"; progreso: 0–1 opcional.
 */
export default function BotonProgreso({ estado = "listo", progreso, children, className = "", ...props }) {
  const conAvance = typeof progreso === "number" && estado === "cargando"
  const r = 15
  const c = 2 * Math.PI * r
  return (
    <button {...props} className={`fx-progreso ${estado !== "listo" ? "fx-progreso-" + estado : ""} ${className}`} aria-busy={estado === "cargando"}>
      <span className="fx-progreso-contenido">{children}</span>
      {estado === "cargando" && (
        <svg className={`fx-progreso-anillo ${conAvance ? "" : "girando"}`} viewBox="0 0 36 36" aria-hidden="true">
          <circle cx="18" cy="18" r={r} className="fondo" />
          <circle cx="18" cy="18" r={r} className="barra" strokeDasharray={c} strokeDashoffset={conAvance ? c * (1 - Math.max(0.04, progreso)) : c * 0.72} />
        </svg>
      )}
      {estado === "hecho" && <Check className="fx-progreso-check" size={20} strokeWidth={3} aria-hidden="true" />}
    </button>
  )
}
