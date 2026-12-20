import { supabase } from "./supabase"

// Llave pública VAPID: la entrega el servidor (es pública; la privada nunca sale de Supabase).
let clavePublica = null
async function obtenerClavePublica() {
  if (clavePublica) return clavePublica
  try {
    clavePublica = localStorage.getItem("vyc_push_clave") || null
  } catch {
    /* sin almacenamiento */
  }
  if (clavePublica) return clavePublica
  const { data, error } = await supabase.functions.invoke("enviar-notificacion", { body: { accion: "clave" } })
  if (error || !data?.publica) throw new Error("sin-clave")
  clavePublica = data.publica
  try {
    localStorage.setItem("vyc_push_clave", clavePublica)
  } catch {
    /* sin almacenamiento */
  }
  return clavePublica
}
const soportaPush = () => "serviceWorker" in navigator && "PushManager" in window && "Notification" in window

const esIOS = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
const esInstalada = () =>
  window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true

/**
 * Estado de las notificaciones en este dispositivo:
 * "sin-configurar" | "no-soportado" | "instalar-ios" | "bloqueado" | "activo" | "inactivo"
 */
export async function estadoNotificaciones() {
  if (esIOS() && !esInstalada()) return "instalar-ios"
  if (!("Notification" in window)) return "no-soportado"
  if (Notification.permission === "denied") return "bloqueado"
  // Sin soporte de push: basta el permiso (avisos mientras la app está abierta o en segundo plano).
  if (!soportaPush()) return Notification.permission === "granted" ? "activo" : "inactivo"
  // Se pide la llave por adelantado para que al tocar "Activar" no haya esperas (iPhone lo exige).
  obtenerClavePublica().catch(() => {})
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  if (sub && Notification.permission === "granted") {
    guardarSuscripcion(sub).catch(() => {})
    return "activo"
  }
  // Ya había dado permiso (por ejemplo en la versión anterior): se suscribe solo.
  if (Notification.permission === "granted" && reg) {
    try {
      const nueva = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: claveABytes(await obtenerClavePublica()) })
      await guardarSuscripcion(nueva)
      return "activo"
    } catch {
      return "inactivo"
    }
  }
  return "inactivo"
}

const claveABytes = (base64) => {
  const relleno = "=".repeat((4 - (base64.length % 4)) % 4)
  const b64 = (base64 + relleno).replace(/-/g, "+").replace(/_/g, "/")
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
}

/** Pide permiso (debe llamarse desde un toque del usuario), suscribe el dispositivo y lo guarda. */
export async function activarNotificaciones() {
  const permiso = await Notification.requestPermission()
  if (permiso !== "granted") throw new Error(permiso === "denied" ? "bloqueado" : "cancelado")
  if (!soportaPush()) return

  const reg = await navigator.serviceWorker.ready
  let sub = await reg.pushManager.getSubscription()
  if (!sub) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: claveABytes(await obtenerClavePublica()) })
  }
  await guardarSuscripcion(sub)
}

async function guardarSuscripcion(sub) {
  const datos = sub.toJSON()
  const { data: sesion } = await supabase.auth.getUser()
  if (!sesion?.user) throw new Error("sin-sesion")

  const { error } = await supabase.from("push_subscriptions").upsert(
    {
      user_id: sesion.user.id,
      endpoint: datos.endpoint,
      p256dh: datos.keys.p256dh,
      auth: datos.keys.auth,
      user_agent: navigator.userAgent.slice(0, 250),
      updated_at: new Date().toISOString(),
    },
    { onConflict: "endpoint" }
  )
  if (error) throw error
}

/** Desactiva las notificaciones en este dispositivo. */
export async function desactivarNotificaciones() {
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  if (!sub) return
  await supabase.from("push_subscriptions").delete().eq("endpoint", sub.endpoint)
  await sub.unsubscribe()
}

/** Avisa a todos los dispositivos suscritos. No interrumpe si falla: el aviso ya quedó guardado. */
export async function notificarATodos(tipo, id) {
  if (!id) return null
  try {
    const { data, error } = await supabase.functions.invoke("enviar-notificacion", { body: { tipo, id } })
    if (error) throw error
    return data
  } catch (err) {
    console.warn("No se pudo enviar la notificación:", err?.message || err)
    return null
  }
}
