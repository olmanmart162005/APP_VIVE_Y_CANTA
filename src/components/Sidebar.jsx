import { NavLink } from "react-router-dom"
import {
  LayoutDashboard,
  Music4,
  BookOpen,
  CalendarDays,
  DollarSign,
  Users,
  Image,
  User,
  Settings as SettingsIcon,
  X,
  Sparkles,
  Download,
  Bell,
  Globe,
} from "lucide-react"
import { useEffect, useState } from "react"
import { getCurrentUser } from "../services/authService"
import { useNovedades } from "../context/NovedadesContext"
import logoImg from "../assets/logo.png"
import { usePwa } from "../context/PwaContext"

const MENU_CATEGORIES = [
  {
    category: "Principal",
    items: [
      { name: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
      { name: "Hoja de Cantos", path: "/hojas-cantos", icon: Music4 },
      { name: "Cantoral", path: "/cantoral", icon: BookOpen },
      { name: "Actividades", path: "/activities", icon: CalendarDays },
      { name: "Avisos", path: "/notices", icon: Bell },
    ],
  },
  {
    category: "Administración",
    items: [
      { name: "Finanzas", path: "/finance", icon: DollarSign },
      { name: "Integrantes", path: "/members", icon: Users },
      { name: "Datos de la página", path: "/datos-pagina", icon: Globe, soloAdmin: true },
    ],
  },
  {
    category: "Comunidad",
    items: [
      { name: "Galería", path: "/gallery", icon: Image },
      { name: "Mi Perfil", path: "/profile", icon: User },
      { name: "Configuración", path: "/settings", icon: SettingsIcon },
    ],
  },
]

function Sidebar({ isCollapsed, isMobile, onCloseMobile }) {
  const { promptInstall, isInstalled } = usePwa()
  const { avisos, actividades } = useNovedades()
  const [rolActual, setRolActual] = useState("")
  useEffect(() => {
    getCurrentUser().then((u) => setRolActual(String(u?.role || "").toLowerCase())).catch(() => {})
  }, [])
  const pendientes = { "/notices": avisos.length, "/activities": actividades.length }

  return (
    <aside
      className={`vyc-sidebar h-full flex flex-col bg-[var(--bg-sidebar)] border-r border-[var(--border-color)] transition-all duration-300 ${
        isMobile
          ? "w-72 sm:w-80 shadow-2xl pt-[env(safe-area-inset-top,0px)] pb-[env(safe-area-inset-bottom,0px)]"
          : isCollapsed
          ? "w-20"
          : "w-64"
      }`}
    >
      {/* Brand Header con logo, título y botón de cierre en móvil */}
      <div className="px-4 h-16 shrink-0 flex items-center justify-between border-b border-[var(--border-color)]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative shrink-0">
            <img loading="lazy" decoding="async"
              src={logoImg}
              alt="Coro Vive y Canta"
              className="w-9 h-9 rounded-full object-cover border border-gold/40 shadow-sm"
            />
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-[var(--bg-sidebar)]" />
          </div>

          {(!isCollapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <h1 className="title-professional text-sm font-bold text-[var(--text-primary)] truncate leading-tight tracking-tight">
                Vive y Canta
              </h1>
              <p className="text-[10px] font-bold uppercase tracking-wider text-gold truncate">
                Parroquia Esquipulas
              </p>
            </div>
          )}
        </div>

        {isMobile && (
          <button
            onClick={onCloseMobile}
            className="w-9 h-9 flex items-center justify-center rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)] transition-colors cursor-pointer"
            aria-label="Cerrar menú"
            title="Cerrar menú lateral"
          >
            <X size={20} />
          </button>
        )}
      </div>

      {/* Navigation Categories */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {MENU_CATEGORIES.map((cat, idx) => (
          <div key={idx} className="space-y-1.5">
            {(!isCollapsed || isMobile) && (
              <p className="px-3 text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {cat.category}
              </p>
            )}

            {cat.items.filter((it) => !it.soloAdmin || rolActual === "admin").map((item) => {
              const Icon = item.icon
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={isMobile ? onCloseMobile : undefined}
                  title={isCollapsed && !isMobile ? item.name : undefined}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-150 group relative ${
                      isActive
                        ? "bg-gold text-[#111111] shadow-md font-extrabold"
                        : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                    } ${isCollapsed && !isMobile ? "justify-center px-0" : ""}`
                  }
                >
                  <span className="relative inline-grid shrink-0">
                    <Icon
                      size={18}
                      className="shrink-0 transition-transform group-hover:scale-110 text-gold"
                    />
                    {pendientes[item.path] > 0 && isCollapsed && !isMobile && <span className="vyc-punto-solo" />}
                  </span>
                  {(!isCollapsed || isMobile) && (
                    <span className="truncate">{item.name}</span>
                  )}
                  {pendientes[item.path] > 0 && (!isCollapsed || isMobile) && (
                    <span className="vyc-ios-insignia" aria-label={`${pendientes[item.path]} nuevos`}>
                      {pendientes[item.path] > 9 ? "9+" : pendientes[item.path]}
                    </span>
                  )}
                </NavLink>
              )
            })}
          </div>
        ))}
      </nav>

      {/* Botón Instalar Aplicación */}
      {!isInstalled && (
        <div className="px-3 py-2 shrink-0">
          <button
            onClick={() => {
              if (isMobile) onCloseMobile()
              promptInstall()
            }}
            title={isCollapsed && !isMobile ? "Instalar Aplicación" : undefined}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold transition-all duration-200 cursor-pointer bg-gold/10 text-gold hover:bg-gold hover:text-[#111111] border border-gold/30 shadow-xs group ${
              isCollapsed && !isMobile ? "justify-center px-0" : ""
            }`}
          >
            <Download size={18} className="shrink-0 transition-transform group-hover:scale-110" />
            {(!isCollapsed || isMobile) && (
              <span className="truncate">Instalar Aplicación</span>
            )}
          </button>
        </div>
      )}

      {/* Footer info badge */}
      {(!isCollapsed || isMobile) && (
        <div className="p-3 m-3 mt-1 shrink-0 rounded-2xl bg-[var(--bg-muted)] border border-[var(--border-color)] text-center">
          <div className="flex items-center justify-center gap-1.5 text-gold mb-1">
            <Sparkles size={13} />
            <span className="text-[10px] font-bold uppercase tracking-wider">Edición 2026</span>
          </div>
          <p className="text-[10px] text-[var(--text-secondary)]">
            Coro Vive y Canta • PWA
          </p>
        </div>
      )}
    </aside>
  )
}

export default Sidebar
