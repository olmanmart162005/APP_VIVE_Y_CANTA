import logo from "../../assets/logo.png"

/** Logotipo oficial del coro (sin modificar). */
export function IsotipoVyC({ className = "" }) {
  return (
    <span className={`dm-isotipo ${className}`} aria-hidden="true">
      <img src={logo} alt="" decoding="async" draggable={false} />
    </span>
  )
}

export function MarcaVyC({ animar = false, className = "" }) {
  return (
    <span className={`dm-marca ${animar ? "dm-marca-animada" : ""} ${className}`}>
      <span className="dm-isotipo dm-isotipo-marca">
        <img src={logo} alt="Coro Vive y Canta" decoding="async" draggable={false} />
      </span>
    </span>
  )
}
