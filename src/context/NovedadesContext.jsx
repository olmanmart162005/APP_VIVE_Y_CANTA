import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { supabase } from "../lib/supabase"

/**
 * Novedades: avisos y actividades publicados desde la última vez que el integrante entró a verlos.
 * - Puntos rojos en la barra, el menú Más, la barra lateral y el Panel.
 * - Al entrar a Avisos o Actividades se marcan como vistos.
 * - Mientras la app está abierta revisa cada 15 s y muestra un aviso emergente al llegar algo nuevo
 *   (y una notificación del sistema si la app está en segundo plano y hay permiso).
 */
const NovedadesContext = createContext({
  avisos: [],
  actividades: [],
  emergente: null,
  cerrarEmergente: () => {},
  marcarVisto: () => {},
})

const INTERVALO_MS = 15_000
const SIETE_DIAS = 7 * 24 * 60 * 60 * 1000
const clave = (tipo, uid) => `vyc_visto_${tipo}_${uid}`

const leerVisto = (tipo, uid) => {
  try {
    const v = localStorage.getItem(clave(tipo, uid))
    if (v) return v
    const inicial = new Date(Date.now() - SIETE_DIAS).toISOString()
    localStorage.setItem(clave(tipo, uid), inicial)
    return inicial
  } catch {
    return new Date(Date.now() - SIETE_DIAS).toISOString()
  }
}

const fechaBonita = (fecha, hora) => {
  if (!fecha) return ""
  const [y, m, d] = String(fecha).slice(0, 10).split("-").map(Number)
  const t = new Date(y, m - 1, d).toLocaleDateString("es-HN", { weekday: "long", day: "numeric", month: "long" })
  const txt = t.charAt(0).toUpperCase() + t.slice(1)
  return hora ? `${txt} · ${String(hora).slice(0, 5)}` : txt
}

function aEmergente(tipo, item) {
  if (tipo === "aviso") {
    const urgente = ["alta", "urgente"].includes(String(item.prioridad || "").toLowerCase())
    return {
      clave: `aviso-${item.id}`,
      titulo: `${urgente ? "🔴" : "📢"} ${item.titulo || "Nuevo aviso"}`,
      texto: item.mensaje || "",
      ruta: "/notices",
    }
  }
  return {
    clave: `actividad-${item.id}`,
    titulo: `🗓️ Nueva actividad: ${item.titulo || ""}`,
    texto: [fechaBonita(item.fecha, item.hora), item.lugar].filter(Boolean).join(" · "),
    ruta: "/activities",
  }
}

async function notificarSistema(e) {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return
    const reg = await navigator.serviceWorker?.getRegistration()
    const opciones = { body: e.texto, icon: "/icon-192.png", badge: "/favicon.png", tag: e.clave, data: { url: e.ruta } }
    if (reg) await reg.showNotification(e.titulo, opciones)
    else new Notification(e.titulo, opciones)
  } catch {
    /* sin notificación del sistema */
  }
}

export function NovedadesProvider({ children }) {
  const { pathname } = useLocation()
  const [uid, setUid] = useState(null)
  const [avisos, setAvisos] = useState([])
  const [actividades, setActividades] = useState([])
  const [cola, setCola] = useState([])
  const conocidos = useRef(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUid(data?.user?.id ?? null))
  }, [])

  const revisar = useCallback(async () => {
    if (!uid) return
    const [ra, rb] = await Promise.all([
      supabase
        .from("notices")
        .select("id, titulo, mensaje, prioridad, created_at, created_by")
        .gt("created_at", leerVisto("avisos", uid))
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("activities")
        .select("id, titulo, fecha, hora, lugar, created_at, created_by")
        .gt("created_at", leerVisto("actividades", uid))
        .order("created_at", { ascending: false })
        .limit(20),
    ])
    const nuevosAvisos = (ra.data ?? []).filter((a) => a.created_by !== uid)
    const nuevasActividades = (rb.data ?? []).filter((a) => a.created_by !== uid)
    setAvisos(nuevosAvisos)
    setActividades(nuevasActividades)

    // Emergente solo para lo que llegó mientras la app estaba abierta (no en la primera revisión).
    const ids = new Set([...nuevosAvisos.map((a) => `aviso-${a.id}`), ...nuevasActividades.map((a) => `actividad-${a.id}`)])
    if (conocidos.current) {
      const llegaron = [
        ...nuevosAvisos.map((a) => aEmergente("aviso", a)),
        ...nuevasActividades.map((a) => aEmergente("actividad", a)),
      ].filter((e) => !conocidos.current.has(e.clave))
      if (llegaron.length) {
        setCola((c) => [...c, ...llegaron])
        if (document.visibilityState === "hidden") llegaron.forEach(notificarSistema)
      }
      llegaron.forEach((e) => conocidos.current.add(e.clave))
    } else {
      conocidos.current = ids
    }
  }, [uid])

  useEffect(() => {
    if (!uid) return
    revisar()
    const t = setInterval(revisar, INTERVALO_MS)
    const alVolver = () => document.visibilityState === "visible" && revisar()
    document.addEventListener("visibilitychange", alVolver)
    window.addEventListener("focus", alVolver)
    return () => {
      clearInterval(t)
      document.removeEventListener("visibilitychange", alVolver)
      window.removeEventListener("focus", alVolver)
    }
  }, [uid, revisar])

  const marcarVisto = useCallback(
    (tipo) => {
      if (!uid) return
      try {
        localStorage.setItem(clave(tipo, uid), new Date().toISOString())
      } catch {
        /* sin almacenamiento */
      }
      if (tipo === "avisos") setAvisos([])
      else setActividades([])
      setCola((c) => c.filter((e) => !e.clave.startsWith(tipo === "avisos" ? "aviso-" : "actividad-")))
    },
    [uid]
  )

  // Entrar a la sección la marca como vista (y se quita el punto rojo).
  useEffect(() => {
    if (pathname.startsWith("/notices")) marcarVisto("avisos")
    else if (pathname.startsWith("/activities")) marcarVisto("actividades")
  }, [pathname, marcarVisto, avisos.length, actividades.length])

  const cerrarEmergente = useCallback(() => setCola((c) => c.slice(1)), [])

  return (
    <NovedadesContext.Provider value={{ avisos, actividades, emergente: cola[0] ?? null, cerrarEmergente, marcarVisto }}>
      {children}
    </NovedadesContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useNovedades = () => useContext(NovedadesContext)
