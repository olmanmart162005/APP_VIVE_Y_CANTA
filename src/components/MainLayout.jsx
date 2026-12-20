import { useState, useEffect } from "react"
import TopNavbar from "./TopNavbar"
import Sidebar from "./Sidebar"
import BottomNav from "./BottomNav"
import NotificacionEmergente from "./NotificacionEmergente"
import { NovedadesProvider } from "../context/NovedadesContext"

function MainLayout({ children }) {
  const [isCollapsed, setIsCollapsed] = useState(() => {
    try {
      return window.localStorage.getItem("sidebar_collapsed") === "true"
    } catch {
      return false
    }
  })

  useEffect(() => {
    try {
      window.localStorage.setItem("sidebar_collapsed", String(isCollapsed))
    } catch (e) {
      console.error(e)
    }
  }, [isCollapsed])

  return (
    <NovedadesProvider>
    <NotificacionEmergente />
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] flex transition-colors duration-200">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block shrink-0 sticky top-0 h-screen vyc-sidebar-wrap">
        <Sidebar
          isCollapsed={isCollapsed}
          isMobile={false}
          onCloseMobile={() => {}}
        />
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <TopNavbar
          isCollapsed={isCollapsed}
          onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
        />
        <main className="flex-1">
          {children}
        </main>
      </div>

      {/* Móvil y tablet: barra inferior flotante + hoja "Más" (sin menú lateral) */}
      <BottomNav />
    </div>
    </NovedadesProvider>
  )
}

export default MainLayout
