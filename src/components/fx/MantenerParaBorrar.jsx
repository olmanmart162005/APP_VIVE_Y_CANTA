import { useEffect, useRef, useState } from "react"
import { Trash2 } from "lucide-react"

/**
 * 2) Mantener para borrar: hay que dejar presionado ~1,2 s; el botón se llena de rojo
 * y al completarse ejecuta onConfirm. Si se suelta antes, se vacía y no pasa nada.
 */
export default function MantenerParaBorrar({ onConfirm, texto = "Mantener para eliminar", className = "", duracion = 1200 }) {
  const [progreso, setProgreso] = useState(0)
  const [hecho, setHecho] = useState(false)
  const raf = useRef(0)
  const inicio = useRef(0)

  const parar = () => {
    cancelAnimationFrame(raf.current)
    if (!hecho) setProgreso(0)
  }

  const empezar = (e) => {
    if (e.type === "pointerdown" && e.button !== 0) return
    inicio.current = performance.now()
    const paso = (t) => {
      const p = Math.min(1, (t - inicio.current) / duracion)
      setProgreso(p)
      if (p >= 1) {
        setHecho(true)
        try {
          navigator.vibrate?.(30)
        } catch {
          /* sin vibración */
        }
        onConfirm?.()
        return
      }
      raf.current = requestAnimationFrame(paso)
    }
    raf.current = requestAnimationFrame(paso)
  }

  useEffect(() => () => cancelAnimationFrame(raf.current), [])

  return (
    <button
      type="button"
      className={`fx-mantener ${progreso > 0 ? "presionando" : ""} ${hecho ? "hecho" : ""} ${className}`}
      style={{ "--p": progreso }}
      onPointerDown={empezar}
      onPointerUp={parar}
      onPointerLeave={parar}
      onPointerCancel={parar}
      onKeyDown={(e) => (e.key === " " || e.key === "Enter") && !e.repeat && empezar(e)}
      onKeyUp={parar}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={`${texto} (mantené presionado)`}
    >
      <span className="fx-mantener-relleno" aria-hidden="true" />
      <Trash2 size={13} className={progreso > 0 && !hecho ? "fx-tiembla" : ""} aria-hidden="true" />
      <span>{hecho ? "Eliminando…" : progreso > 0 ? "Seguí presionando…" : texto}</span>
    </button>
  )
}
