import { useEffect, useState } from "react"
import { VERSION_APP } from "../lib/version"
import { NavLink, useLocation, useNavigate } from "react-router-dom"
import { motion } from "framer-motion"
import Avatar from "react-avatar"
import {
  Bell,
  BookOpen,
  CalendarDays,
  ChevronRight,
  DollarSign,
  Download,
  Ellipsis,
  Home,
  Image,
  LayoutDashboard,
  LogOut,
  Music4,
  Settings as SettingsIcon,
  User,
  Users,
  Globe,
} from "lucide-react"
import { getCurrentUser } from "../services/authService"
import { supabase } from "../lib/supabase"
import { usePwa } from "../context/PwaContext"
import { useNovedades } from "../context/NovedadesContext"

const TABS = [
  { to: "/dashboard", texto: "Inicio", icono: Home },
  { to: "/activities", texto: "Actividades", icono: CalendarDays },
  { to: "/hojas-cantos", texto: "Cantos", icono: Music4 },
  { to: "/members", texto: "Integrantes", icono: Users },
]

/** Todas las opciones de la app agrupadas como en ELIXPIX y DeereMax. */
const GRUPOS = [
  {
    titulo: "Principal",
    items: [
      { to: "/dashboard", texto: "Panel principal", icono: LayoutDashboard, color: "#B8901F" },
      { to: "/hojas-cantos", texto: "Hoja de cantos", icono: Music4, color: "#AF52DE" },
      { to: "/cantoral", texto: "Cantoral", icono: BookOpen, color: "#A2845E" },
      { to: "/activities", texto: "Actividades", icono: CalendarDays, color: "#FF9500" },
      { to: "/notices", texto: "Avisos", icono: Bell, color: "#FF3B30" },
    ],
  },
  {
    titulo: "Administración",
    items: [
      { to: "/finance", texto: "Finanzas", icono: DollarSign, color: "#34C759" },
      { to: "/members", texto: "Integrantes", icono: Users, color: "#007AFF" },
      { to: "/datos-pagina", texto: "Datos de la página", icono: Globe, color: "#B8901F", soloAdmin: true },
    ],
  },
  {
    titulo: "Comunidad",
    items: [
      { to: "/gallery", texto: "Galería", icono: Image, color: "#30B0C7" },
      { to: "/profile", texto: "Mi perfil", icono: User, color: "#5856D6" },
      { to: "/settings", texto: "Configuración", icono: SettingsIcon, color: "#8E8E93" },
    ],
  },
]

const RUTAS_HOJA = ["/cantoral", "/finance", "/notices", "/gallery", "/profile", "/settings", "/datos-pagina"]

/** Barra inferior flotante de vidrio + hoja "Más" estilo iOS (solo móvil y tablet). */
function BottomNav() {
  const { avisos, actividades } = useNovedades()
  const pendientes = { "/notices": avisos.length, "/activities": actividades.length }
  const [abierta, setAbierta] = useState(false)
  const [usuario, setUsuario] = useState(null)
  const location = useLocation()
  const navigate = useNavigate()
  const { promptInstall, isInstalled } = usePwa()

  useEffect(() => {
    let vivo = true
    getCurrentUser().then((u) => vivo && setUsuario(u)).catch(() => {})
    return () => {
      vivo = false
    }
  }, [])

  useEffect(() => {
    if (!abierta) return
    const onKey = (e) => e.key === "Escape" && setAbierta(false)
    window.addEventListener("keydown", onKey)
    const previo = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = previo
    }
  }, [abierta])

  const ruta = location.pathname
  const masActivo = abierta || RUTAS_HOJA.some((r) => ruta.startsWith(r))
  const ir = (to) => {
    setAbierta(false)
    navigate(to)
  }
  const cerrarSesion = async () => {
    setAbierta(false)
    if (!window.confirm("¿Deseas cerrar tu sesión?")) return
    await supabase.auth.signOut()
    navigate("/acceso", { replace: true })
  }
  const t = abierta ? 0 : -1

  return (
    <>
      <nav className="vyc-tabbar" aria-label="Navegación principal">
        {TABS.map(({ to, texto, icono: Icono }) => (
          <NavLink key={to} to={to} className={({ isActive }) => `vyc-tab ${isActive && !abierta ? "activo" : ""}`}>
            {({ isActive }) => (
              <>
                {isActive && !abierta && (
                  <motion.span layoutId="vycPastilla" className="vyc-tab-pastilla" transition={{ type: "spring", stiffness: 520, damping: 38 }} />
                )}
                <span className="vyc-tab-icono">
                  <Icono size={21} strokeWidth={isActive ? 2.3 : 1.9} aria-hidden="true" />
                  {pendientes[to] > 0 && <span className="vyc-punto-rojo">{pendientes[to] > 9 ? "9+" : pendientes[to]}</span>}
                </span>
                <span>{texto}</span>
              </>
            )}
          </NavLink>
        ))}
        <button
          type="button"
          className={`vyc-tab ${masActivo ? "activo" : ""}`}
          onClick={() => setAbierta(true)}
          aria-label="Más opciones"
          aria-haspopup="dialog"
        >
          {masActivo && <motion.span layoutId="vycPastilla" className="vyc-tab-pastilla" transition={{ type: "spring", stiffness: 520, damping: 38 }} />}
          <span className="vyc-tab-icono">
            <Ellipsis size={23} strokeWidth={masActivo ? 2.3 : 1.9} aria-hidden="true" />
            {avisos.length > 0 && <span className="vyc-punto-rojo">{avisos.length > 9 ? "9+" : avisos.length}</span>}
          </span>
          <span>Más</span>
        </button>
      </nav>

      <div className={`vyc-hoja-raiz ${abierta ? "abierta" : ""}`} aria-hidden={!abierta}>
        <div className="vyc-hoja-fondo" onClick={() => setAbierta(false)} />
        <section className="vyc-hoja" role="dialog" aria-modal="true" aria-label="Más opciones">
          <header className="vyc-hoja-cabecera">
            <span className="vyc-hoja-asa" aria-hidden="true" />
            <div>
              <h2>Más</h2>
              <button type="button" className="vyc-hoja-listo" onClick={() => setAbierta(false)} tabIndex={t}>
                Listo
              </button>
            </div>
          </header>

          <div className="vyc-hoja-cuerpo">
            <button type="button" className="vyc-hoja-perfil" onClick={() => ir("/profile")} tabIndex={t}>
              {usuario?.foto ? (
                <img src={usuario.foto} alt="" className="w-14 h-14 rounded-full object-cover border border-gold/40" />
              ) : (
                <Avatar name={usuario?.nombre_completo || "Integrante"} size="56" round color="#2a2418" textColor="#D4AF37" />
              )}
              <span className="vyc-hoja-perfil-texto">
                <strong>{usuario?.nombre_completo || "Integrante"}</strong>
                <small>{usuario?.usuario ? `@${usuario.usuario}` : usuario?.email || ""}</small>
                <em>{usuario?.role || "integrante"}</em>
              </span>
              <ChevronRight size={20} className="vyc-ios-chevron" aria-hidden="true" />
            </button>

            {GRUPOS.map((g) => (
              <div key={g.titulo}>
                <p className="vyc-ios-titulo">{g.titulo}</p>
                <ul className="vyc-ios-grupo">
                  {g.items.filter((it) => !it.soloAdmin || String(usuario?.role || "").toLowerCase() === "admin").map(({ to, texto, icono: Icono, color }) => {
                    const activa = ruta.startsWith(to)
                    return (
                      <li key={to}>
                        <button
                          type="button"
                          className={`vyc-ios-fila ${activa ? "activa" : ""}`}
                          onClick={() => ir(to)}
                          tabIndex={t}
                          aria-current={activa ? "page" : undefined}
                        >
                          <span className="vyc-ios-icono" style={{ background: color }}>
                            <Icono size={18} strokeWidth={2.2} aria-hidden="true" />
                          </span>
                          <span className="vyc-ios-texto">{texto}</span>
                          {pendientes[to] > 0 && <span className="vyc-ios-insignia">{pendientes[to] > 9 ? "9+" : pendientes[to]}</span>}
                          <ChevronRight size={20} className="vyc-ios-chevron" aria-hidden="true" />
                        </button>
                      </li>
                    )
                  })}
                  {g.titulo === "Comunidad" && !isInstalled && (
                    <li>
                      <button type="button" className="vyc-ios-fila" onClick={() => { setAbierta(false); promptInstall() }} tabIndex={t}>
                        <span className="vyc-ios-icono" style={{ background: "#34C759" }}>
                          <Download size={18} strokeWidth={2.2} aria-hidden="true" />
                        </span>
                        <span className="vyc-ios-texto">Instalar la app</span>
                        <ChevronRight size={20} className="vyc-ios-chevron" aria-hidden="true" />
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            ))}

            <div className="vyc-ios-grupo">
              <button type="button" className="vyc-ios-salir" onClick={cerrarSesion} tabIndex={t}>
                <LogOut size={18} aria-hidden="true" /> Cerrar sesión
              </button>
            </div>
            <p className="vyc-hoja-version">Coro Vive y Canta · Versión {VERSION_APP}</p>
          </div>
        </section>
      </div>
    </>
  )
}

export default BottomNav
