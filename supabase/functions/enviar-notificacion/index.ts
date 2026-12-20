// Notificaciones push del Coro Vive y Canta.
//   { accion: "clave" }                      → devuelve la llave pública (cualquier integrante con sesión)
//   { tipo: "aviso" | "actividad", id }      → envía la notificación a todos los dispositivos suscritos
// Las llaves VAPID se crean solas la primera vez y se guardan en private.push_config (solo el servidor las lee).
import { createClient } from "npm:@supabase/supabase-js@2.49.4"
import webpush from "npm:web-push@3.6.7"

const ORIGENES = ["https://viveycanta.com", "https://www.viveycanta.com", "http://localhost:5173"]
const ROLES_PERMITIDOS = ["admin", "director", "secretaria"]
const SUJETO = "mailto:notificaciones@viveycanta.com"

const cors = (origin: string | null) => ({
  "Access-Control-Allow-Origin": origin && (ORIGENES.includes(origin) || origin.endsWith(".netlify.app")) ? origin : ORIGENES[0],
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  Vary: "Origin",
})

const json = (body: unknown, status: number, origin: string | null) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(origin), "Content-Type": "application/json" } })

const recortar = (t: string, n: number) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t)

const fechaBonita = (fecha?: string | null, hora?: string | null) => {
  if (!fecha) return ""
  const [y, m, d] = String(fecha).slice(0, 10).split("-").map(Number)
  const txt = new Date(Date.UTC(y, m - 1, d, 12)).toLocaleDateString("es-HN", {
    weekday: "long", day: "numeric", month: "long", timeZone: "UTC",
  })
  const t = txt.charAt(0).toUpperCase() + txt.slice(1)
  return hora ? `${t} · ${String(hora).slice(0, 5)}` : t
}

// deno-lint-ignore no-explicit-any
async function llaves(admin: any) {
  const { data } = await admin.rpc("vyc_push_config_get")
  if (data?.length) return { publica: data[0].vapid_public as string, privada: data[0].vapid_private as string }
  const nuevas = webpush.generateVAPIDKeys()
  await admin.rpc("vyc_push_config_set", { p_public: nuevas.publicKey, p_private: nuevas.privateKey })
  const { data: otra } = await admin.rpc("vyc_push_config_get")
  return { publica: otra[0].vapid_public as string, privada: otra[0].vapid_private as string }
}

Deno.serve(async (req) => {
  const origin = req.headers.get("Origin")
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(origin) })
  if (req.method !== "POST") return json({ error: "Método no permitido" }, 405, origin)

  try {
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!)

    // Sesión válida (se verifica en el servidor)
    const token = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "")
    const { data: auth, error: authErr } = await admin.auth.getUser(token)
    if (authErr || !auth?.user) return json({ error: "Sesión inválida" }, 401, origin)

    const cuerpoPeticion = await req.json().catch(() => ({}))
    const { publica, privada } = await llaves(admin)

    if (cuerpoPeticion.accion === "clave") return json({ publica }, 200, origin)

    // Enviar: solo admin, director o secretaria activos
    const { data: perfil } = await admin.from("profiles").select("role, estado").eq("id", auth.user.id).single()
    if (!perfil || !ROLES_PERMITIDOS.includes(String(perfil.role)) || perfil.estado === "retirado") {
      return json({ error: "Sin permiso para enviar notificaciones" }, 403, origin)
    }

    const { tipo, id } = cuerpoPeticion
    if (!["aviso", "actividad"].includes(tipo) || !id) return json({ error: "Datos inválidos" }, 400, origin)

    // El contenido sale de la base de datos, nunca del cuerpo de la petición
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
      payload = {
        title: `🗓️ Nueva actividad: ${recortar(a.titulo ?? "", 50)}`,
        body: [fechaBonita(a.fecha, a.hora), a.lugar].filter(Boolean).join(" · "),
        tag: `actividad-${a.id}`,
        url: "/activities",
      }
    }

    webpush.setVapidDetails(SUJETO, publica, privada)
    const { data: subs, error: subsErr } = await admin.from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth")
    if (subsErr) throw subsErr

    const texto = JSON.stringify(payload)
    const vencidas: string[] = []
    let enviadas = 0
    await Promise.all(
      (subs ?? []).map(async (s) => {
          try {
            await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, texto, {
              TTL: 60 * 60 * 24,
              urgency: "high",
            })
            enviadas++
          } catch (e) {
            const code = (e as { statusCode?: number }).statusCode
            if (code === 404 || code === 410) vencidas.push(s.id)
            else console.error("push fallido:", code)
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
