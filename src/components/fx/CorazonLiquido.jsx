import { useState } from "react"

const CLAVE = "vyc_fotos_favoritas"
const leer = () => {
  try {
    return new Set(JSON.parse(localStorage.getItem(CLAVE) || "[]"))
  } catch {
    return new Set()
  }
}

/** 10) Corazón líquido: al tocarlo se llena de líquido rojo con ondas y salpica gotitas. */
export default function CorazonLiquido({ id, className = "" }) {
  const [activo, setActivo] = useState(() => leer().has(String(id)))
  const [pulso, setPulso] = useState(0)
  const alternar = (e) => {
    e.stopPropagation()
    const s = leer()
    const k = String(id)
    if (s.has(k)) s.delete(k)
    else s.add(k)
    try {
      localStorage.setItem(CLAVE, JSON.stringify([...s]))
    } catch {
      /* sin almacenamiento */
    }
    setActivo(s.has(k))
    setPulso((n) => n + 1)
    try {
      navigator.vibrate?.(15)
    } catch {
      /* sin vibración */
    }
  }
  return (
    <button type="button" className={`fx-corazon ${activo ? "on" : ""} ${className}`} onClick={alternar} aria-pressed={activo} aria-label={activo ? "Quitar de favoritas" : "Marcar como favorita"}>
      <svg viewBox="0 0 32 32" aria-hidden="true">
        <defs>
          <clipPath id={`corazon-${id}`}>
            <path d="M16 28.5s-11.5-7.1-11.5-15.2A6.3 6.3 0 0 1 16 9.2a6.3 6.3 0 0 1 11.5 4.1c0 8.1-11.5 15.2-11.5 15.2z" />
          </clipPath>
        </defs>
        <g clipPath={`url(#corazon-${id})`}>
          <rect x="0" y="0" width="32" height="32" className="fx-corazon-fondo" />
          <g className="fx-corazon-liquido">
            <path className="ola1" d="M-32 14 q8 -3 16 0 t16 0 t16 0 t16 0 t16 0 V40 H-32z" />
            <path className="ola2" d="M-32 15 q8 3 16 0 t16 0 t16 0 t16 0 t16 0 V40 H-32z" />
          </g>
        </g>
        <path className="fx-corazon-borde" d="M16 28.5s-11.5-7.1-11.5-15.2A6.3 6.3 0 0 1 16 9.2a6.3 6.3 0 0 1 11.5 4.1c0 8.1-11.5 15.2-11.5 15.2z" />
      </svg>
      {activo && pulso > 0 && (
        <span key={pulso} className="fx-corazon-gotas" aria-hidden="true">
          {Array.from({ length: 7 }, (_, i) => (
            <i key={i} style={{ "--a": `${i * (360 / 7)}deg` }} />
          ))}
        </span>
      )}
    </button>
  )
}
