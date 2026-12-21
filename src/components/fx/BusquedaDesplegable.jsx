import { useRef, useState } from "react"
import { Search, X } from "lucide-react"

/** 8) Búsqueda desplegable: una lupa que se abre en un campo de búsqueda. */
export default function BusquedaDesplegable({ valor, onChange, placeholder = "Buscar…", className = "" }) {
  const [abierta, setAbierta] = useState(Boolean(valor))
  const input = useRef(null)
  const abrir = () => {
    setAbierta(true)
    requestAnimationFrame(() => input.current?.focus())
  }
  return (
    <div className={`fx-busqueda ${abierta ? "abierta" : ""} ${className}`}>
      <button type="button" className="fx-busqueda-lupa" onClick={abierta ? () => input.current?.focus() : abrir} aria-label="Buscar">
        <Search size={15} aria-hidden="true" />
      </button>
      <input
        ref={input}
        type="search"
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => !valor && setAbierta(false)}
        onKeyDown={(e) => e.key === "Escape" && (onChange(""), setAbierta(false))}
        placeholder={placeholder}
        tabIndex={abierta ? 0 : -1}
        aria-label={placeholder}
      />
      {abierta && (
        <button type="button" className="fx-busqueda-cerrar" onClick={() => (onChange(""), setAbierta(false))} aria-label="Cerrar búsqueda">
          <X size={13} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
