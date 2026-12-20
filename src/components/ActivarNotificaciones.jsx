import { useEffect, useState } from "react"
import { Bell, BellOff, BellRing, Loader2, Share, X } from "lucide-react"
import { toast } from "react-hot-toast"
import { activarNotificaciones, desactivarNotificaciones, estadoNotificaciones } from "../lib/push"

const CLAVE_OCULTA = "vyc_push_tarjeta_oculta"

/**
 * Tarjeta para activar las notificaciones de avisos y actividades.
 * variante "tarjeta": se muestra en el Panel solo si aún no están activas (se puede cerrar).
 * variante "ajuste": se muestra siempre en Configuración, con activar y desactivar.
 */
export default function ActivarNotificaciones({ variante = "tarjeta" }) {
  const [estado, setEstado] = useState(null)
  const [trabajando, setTrabajando] = useState(false)
  const [oculta, setOculta] = useState(() => {
    try {
      return variante === "tarjeta" && localStorage.getItem(CLAVE_OCULTA) === "1"
    } catch {
      return false
    }
  })

  useEffect(() => {
    estadoNotificaciones().then(setEstado).catch(() => setEstado("no-soportado"))
  }, [])

  if (!estado || estado === "sin-configurar") return null
  if (variante === "tarjeta" && (oculta || estado === "activo" || estado === "no-soportado")) return null

  const activar = async () => {
    setTrabajando(true)
    try {
      await activarNotificaciones()
      setEstado("activo")
      toast.success("Listo: te van a llegar los avisos y actividades")
    } catch (err) {
      if (err?.message === "bloqueado") {
        setEstado("bloqueado")
        toast.error("Las notificaciones están bloqueadas en la configuración del teléfono")
      } else if (err?.message !== "cancelado") {
        console.error(err)
        toast.error("No se pudieron activar las notificaciones")
      }
    } finally {
      setTrabajando(false)
    }
  }

  const desactivar = async () => {
    setTrabajando(true)
    try {
      await desactivarNotificaciones()
      setEstado("inactivo")
      toast.success("Notificaciones desactivadas en este dispositivo")
    } catch {
      toast.error("No se pudieron desactivar")
    } finally {
      setTrabajando(false)
    }
  }

  const cerrar = () => {
    try {
      localStorage.setItem(CLAVE_OCULTA, "1")
    } catch {
      /* sin almacenamiento */
    }
    setOculta(true)
  }

  const textos = {
    inactivo: ["Activá las notificaciones", "Recibí cada aviso y cada actividad nueva al instante, como un mensaje."],
    activo: ["Notificaciones activadas", "Este dispositivo recibe los avisos y las actividades nuevas."],
    bloqueado: ["Notificaciones bloqueadas", "Permitilas en Ajustes del teléfono → Notificaciones → Vive y Canta."],
    "instalar-ios": ["Instalá la app para recibir avisos", "En el iPhone: tocá Compartir y luego “Agregar a inicio”. Abrí la app desde ahí y activá las notificaciones."],
    "no-soportado": ["Notificaciones no disponibles", "Este navegador no permite notificaciones. Probá desde la app instalada."],
  }
  const [titulo, texto] = textos[estado] ?? textos.inactivo
  const Icono = estado === "activo" ? BellRing : estado === "bloqueado" ? BellOff : estado === "instalar-ios" ? Share : Bell

  return (
    <div className="vyc-push">
      <span className={`vyc-push-icono ${estado === "activo" ? "activo" : ""}`}>
        <Icono size={20} aria-hidden="true" />
      </span>
      <div className="vyc-push-texto">
        <strong>{titulo}</strong>
        <p>{texto}</p>
      </div>
      {estado === "inactivo" && (
        <button type="button" className="vyc-push-boton" onClick={activar} disabled={trabajando}>
          {trabajando ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Bell size={16} aria-hidden="true" />}
          Activar
        </button>
      )}
      {estado === "activo" && variante === "ajuste" && (
        <button type="button" className="vyc-push-boton vyc-push-boton-sec" onClick={desactivar} disabled={trabajando}>
          {trabajando ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <BellOff size={16} aria-hidden="true" />}
          Desactivar
        </button>
      )}
      {variante === "tarjeta" && (
        <button type="button" className="vyc-push-cerrar" onClick={cerrar} aria-label="Ocultar">
          <X size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
