import { supabase } from "./supabase"

// Clave pública VAPID (es pública: solo sirve para que el teléfono acepte notificaciones de este servidor).
export const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY || ""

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
  // Sin servidor de envío configurado: basta el permiso (avisos mientras la app está abierta o en segundo plano).
  if (!VAPID_PUBLIC_KEY || !("PushManager" in window)) return Notification.permission === "granted" ? "activo" : "inactivo"
  const reg = await navigator.serviceWorker.getRegistration()
  const sub = await reg?.pushManager.getSubscription()
  return sub && Notification.permission === "granted" ? "activo" : "inactivo"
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
  if (!VAPID_PUBLIC_KEY || !("PushManager" in window)) return

  const reg = await navigator.serviceWorker.ready
  let sub = await reg.pushManager.getSubscription()
  if (!sub) {
    sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: claveABytes(VAPID_PUBLIC_KEY) })
  }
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
  if (!VAPID_PUBLIC_KEY || !id) return null
  try {
    const { data, error } = await supabase.functions.invoke("enviar-notificacion", { body: { tipo, id } })
    if (error) throw error
    return data
  } catch (err) {
    console.warn("No se pudo enviar la notificación:", err?.message || err)
    return null
  }
}
