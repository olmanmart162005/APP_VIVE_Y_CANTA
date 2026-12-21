import { useId } from "react"
import { motion } from "framer-motion"

/** 4) Pestaña deslizante: la pastilla dorada se desliza hasta la opción elegida. */
export default function PestanasDeslizantes({ opciones, valor, onChange, etiqueta, className = "" }) {
  const id = useId()
  return (
    <div className={`fx-pestanas ${className}`} role="tablist" aria-label={etiqueta}>
      {opciones.map(([v, texto]) => {
        const activa = v === valor
        return (
          <button key={v} type="button" role="tab" aria-selected={activa} className={`fx-pestana ${activa ? "activa" : ""}`} onClick={() => onChange(v)}>
            {activa && <motion.span layoutId={`pestana-${id}`} className="fx-pestana-pastilla" transition={{ type: "spring", stiffness: 480, damping: 34 }} />}
            <span className="fx-pestana-texto">{texto}</span>
          </button>
        )
      })}
    </div>
  )
}
