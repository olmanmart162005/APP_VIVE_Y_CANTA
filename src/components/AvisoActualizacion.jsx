import { useState } from "react"
import { Loader2, RefreshCw, X } from "lucide-react"
import logo from "../assets/logo.png"
import { useNuevaVersion, VERSION_APP } from "../lib/version"

const CLAVE_POSPUESTA = "vyc_actualizacion_pospuesta"

/** Aviso flotante de vidrio: "Hay una nueva versión" con el número y el botón Actualizar. */
export default function AvisoActualizacion() {
  const { nueva, actualizando, actualizar, descartar } = useNuevaVersion()
  const [pospuesta, setPospuesta] = useState(() => {
    try {
      return sessionStorage.getItem(CLAVE_POSPUESTA)
    } catch {
      return null
    }
  })

  if (!nueva || pospuesta === nueva.build) return null

  const mismaVersion = nueva.version === VERSION_APP
  const posponer = () => {
    try {
      sessionStorage.setItem(CLAVE_POSPUESTA, nueva.build)
    } catch {
      /* sin almacenamiento */
    }
    setPospuesta(nueva.build)
    descartar()
  }

  return (
    <div className="vyc-actualizacion" role="status" aria-live="polite">
      <img src={logo} alt="" className="vyc-actualizacion-logo" width="40" height="40" />
      <div className="vyc-actualizacion-texto">
        <strong>Hay una nueva versión</strong>
        <span>
          Versión <b>{nueva.version}</b>
          {!mismaVersion && <> · tenés la {VERSION_APP}</>}
        </span>
      </div>
      <button type="button" className="vyc-actualizacion-boton" onClick={actualizar} disabled={actualizando}>
        {actualizando ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <RefreshCw size={16} aria-hidden="true" />}
        {actualizando ? "Actualizando…" : "Actualizar"}
      </button>
      <button type="button" className="vyc-actualizacion-cerrar" onClick={posponer} aria-label="Recordármelo después">
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  )
}
