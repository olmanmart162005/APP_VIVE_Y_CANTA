// Envía una notificación push (estilo mensaje) a todos los teléfonos con notificaciones activadas
// cuando se publica un aviso o se agenda una actividad.
//
// Secretos necesarios (Supabase → Edge Functions → Secrets):
//   VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT (por ejemplo mailto:correo@dominio)
// SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY los provee Supabase automáticamente.
import { createClient } from "npm:@supabase/supabase-js@2.49.4"
import webpush from "npm:web-push@3.6.7"

const ORIGENES = ["https://viveycanta.com", "https://www.viveycanta.com", "http://localhost:5173"]
const ROLES_PERMITIDOS = ["admin", "administrador", "director", "secretaria"]

const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && ORIGENES.includes(origin) ? origin : ORIGENES[0],
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  Vary: "Origin",
})

const json = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } })

const recortar = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t)

const fechaBonita = (fecha?: string | null, hora?: string | null) => {
  if (!fecha) return ""
  const [y, m, d] = fecha.slice(0, 10).split("-").map(Number)
  const txt = new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("es-HN", {
    weekday: "long", day: "numeric", month: "long", timeZone: "UTC",
  })
  return hora ? `${txt} · ${hora.slice(0, 5)}` : txt
}

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin")
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) })
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405, origin)

  try {
    const url = Deno.env.get("SUPABASE_URL")
    const servicio = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
    const vapidPublica = Deno.env.get("VAPID_PUBLIC_KEY")
    const vapidPrivada = Deno.env.get("VAPID_PRIVATE_KEY")
    const vapidSujeto = Deno.env.get("VAPID_SUBJECT") ?? "mailto:admin@viveycanta.com"
    if (!url || !servicio || !vapidPublica || !vapidPrivada) return json({ error: "Configuración incompleta" }, 500, origin)

    const admin = createClient(url, servicio)

    // 1. Quién llama: sesión válida y rol que puede publicar avisos o actividades (se verifica en el servidor).
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "")
    if (!token) return json({ error: "No autorizado" }, 401, origin)
    const { data: auth, error: authErr } = await admin.auth.getUser(token)
    if (authErr || !auth?.user) return json({ error: "Sesión inválida" }, 401, origin)
    const { data: perfil } = await admin.from("profiles").select("role, estado").eq("id", auth.user.id).single()
    const rol = String(perfil?.role ?? "").toLowerCase()
    if (!perfil || !ROLES_PERMITIDOS.includes(rol) || perfil.estado === "retirado") {
      return json({ error: "Sin permiso para enviar notificaciones" }, 403, origin)
    }

    // 2. Qué se notifica: el contenido se lee de la base, nunca del cuerpo de la petición.
    const { tipo, id } = await req.json().catch(() => ({}))
    if (!["aviso", "actividad"].includes(tipo) || !id) return json({ error: "Datos inválidos" }, 400, origin)

    let payload: Record<string, unknown>
    if (tipo === "aviso") {
      const { data: a } = await admin.from("notices").select("id, titulo, mensaje, prioridad").eq("id", id).single()
      if (!a) return json({ error: "Aviso no encontrado" }, 404, origin)
      const urgente = ["alta", "urgente"].includes(String(a.prioridad ?? "").toLowerCase())
      payload = {
        title: `${urgente ? "🔴" : "📢"} ${recortar(a.titulo ?? "Nuevo aviso", 60)}`,
        body: recortar(a.mensaje ?? "", 180),
        tag: `aviso-${a.id}`,
        url: "/notices",
      }
    } else {
      const { data: a } = await admin.from("activities").select("id, titulo, fecha, hora, lugar").eq("id", id).single()
      if (!a) return json({ error: "Actividad no encontrada" }, 404, origin)
      const cuando = fechaBonita(a.fecha, a.hora)
      payload = {
        title: `🗓️ Nueva actividad: ${recortar(a.titulo ?? "", 50)}`,
        body: [cuando && cuando[0].toUpperCase() + cuando.slice(1), a.lugar].filter(Boolean).join(" · "),
        tag: `actividad-${a.id}`,
        url: "/activities",
      }
    }

    // 3. Envío a todos los dispositivos suscritos; se limpian los que ya no existen.
    webpush.setVapidDetails(vapidSujeto, vapidPublica, vapidPrivada)
    const { data: subs, error: subsErr } = await admin.from("push_subscriptions").select("id, endpoint, p256dh, auth")
    if (subsErr) throw subsErr

    const cuerpo = JSON.stringify(payload)
    const vencidas: string[] = []
    let enviadas = 0
    await Promise.all(
      (subs ?? []).map(async (s) => {
        try {
          await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, cuerpo, {
            TTL: 60 * 60 * 24,
            urgency: "high",
          })
          enviadas++
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode
          if (code === 404 || code === 410) vencidas.push(s.id)
        }
      }),
    )
    if (vencidas.length) await admin.from("push_subscriptions").delete().in("id", vencidas)

    return json({ enviadas, total: subs?.length ?? 0 }, 200, origin)
  } catch (e) {
    console.error("enviar-notificacion:", (e as Error).message)
    return json({ error: "No se pudo enviar la notificación" }, 500, origin)
  }
})
