import { useEffect, useRef } from "react"
import { useNavigate } from "react-router-dom"
import { ChevronDown } from "lucide-react"
import logo from "../assets/logo.png"
import { useNovedades } from "../context/NovedadesContext"

/** Notificación dentro de la app, con el estilo de las notificaciones del teléfono. */
export default function NotificacionEmergente() {
  const { emergente, cerrarEmergente } = useNovedades()
  const navigate = useNavigate()
  const inicioY = useRef(null)

  useEffect(() => {
    if (!emergente) return
    try {
      navigator.vibrate?.([60, 40, 60])
    } catch {
      /* sin vibración */
    }
    const t = setTimeout(cerrarEmergente, 7000)
    return () => clearTimeout(t)
  }, [emergente, cerrarEmergente])

  if (!emergente) return null

  const abrir = () => {
    cerrarEmergente()
    navigate(emergente.ruta)
  }

  return (
    <div className="vyc-noti-raiz" role="status" aria-live="polite">
      <button
        key={emergente.clave}
        type="button"
        className="vyc-noti"
        onClick={abrir}
        onTouchStart={(e) => (inicioY.current = e.touches[0].clientY)}
        onTouchMove={(e) => {
          if (inicioY.current != null && e.touches[0].clientY - inicioY.current < -30) {
            inicioY.current = null
            cerrarEmergente()
          }
        }}
      >
        <img src={logo} alt="" className="vyc-noti-icono" width="44" height="44" />
        <span className="vyc-noti-cuerpo">
          <span className="vyc-noti-fila">
            <strong>{emergente.titulo}</strong>
            <small>ahora</small>
          </span>
          {emergente.texto && <span className="vyc-noti-texto">{emergente.texto}</span>}
        </span>
        <ChevronDown size={20} className="vyc-noti-flecha" aria-hidden="true" />
      </button>
    </div>
  )
}
