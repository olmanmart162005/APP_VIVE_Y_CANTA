import { useNavigate } from "react-router-dom"
import { Bell, CalendarDays, ChevronRight } from "lucide-react"
import { useNovedades } from "../context/NovedadesContext"

/** Tarjeta del Panel: avisos y actividades nuevas con punto rojo. Desaparece al verlos. */
export default function AvisosNuevos() {
  const { avisos, actividades } = useNovedades()
  const navigate = useNavigate()
  if (!avisos.length && !actividades.length) return null

  const filas = [
    avisos.length > 0 && {
      ruta: "/notices",
      icono: Bell,
      color: "#FF3B30",
      titulo: avisos.length === 1 ? "Tenés un aviso nuevo" : `Tenés ${avisos.length} avisos nuevos`,
      texto: avisos[0].titulo,
      n: avisos.length,
    },
    actividades.length > 0 && {
      ruta: "/activities",
      icono: CalendarDays,
      color: "#FF9500",
      titulo: actividades.length === 1 ? "Hay una actividad nueva" : `Hay ${actividades.length} actividades nuevas`,
      texto: actividades[0].titulo,
      n: actividades.length,
    },
  ].filter(Boolean)

  return (
    <div className="vyc-nuevos">
      {filas.map(({ ruta, icono: Icono, color, titulo, texto, n }) => (
        <button key={ruta} type="button" className="vyc-nuevos-fila" onClick={() => navigate(ruta)}>
          <span className="vyc-nuevos-icono" style={{ background: color }}>
            <Icono size={20} aria-hidden="true" />
            <span className="vyc-punto-rojo" aria-hidden="true">{n > 9 ? "9+" : n}</span>
          </span>
          <span className="vyc-nuevos-texto">
            <strong>{titulo}</strong>
            <small>{texto}</small>
          </span>
          <span className="vyc-nuevos-ver">
            Ver <ChevronRight size={16} aria-hidden="true" />
          </span>
        </button>
      ))}
    </div>
  )
}
