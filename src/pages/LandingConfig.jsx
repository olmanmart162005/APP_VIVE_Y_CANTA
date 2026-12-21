import { useEffect, useMemo, useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "react-hot-toast"
import { ExternalLink, Globe, Lock, MapPin, MessageSquareText, Phone, RotateCcw, Share2, Type } from "lucide-react"
import { SiWhatsapp } from "react-icons/si"
import { supabase } from "../lib/supabase"
import { getCurrentUser } from "../services/authService"
import { LANDING_DEFAULTS, enlacesLanding } from "../lib/landingConfig"
import BotonProgreso from "../components/fx/BotonProgreso"

const CAMPOS = Object.keys(LANDING_DEFAULTS)

const GRUPOS = [
  {
    titulo: "Contacto",
    icono: Phone,
    campos: [
      { k: "telefono", label: "Número para llamar", ayuda: "Así se muestra en la página. Ej.: +504 9854-6476", tipo: "tel" },
      { k: "whatsapp", label: "WhatsApp (solo números con código de país)", ayuda: "Ej.: 50498546476", tipo: "tel" },
      { k: "mensaje_whatsapp", label: "Mensaje que se escribe solo al abrir WhatsApp", area: true },
    ],
  },
  {
    titulo: "Redes sociales",
    icono: Share2,
    campos: [
      { k: "tiktok_url", label: "Enlace de TikTok", url: true },
      { k: "tiktok_usuario", label: "Usuario de TikTok", ayuda: "Ej.: @vive_y_canta" },
      { k: "facebook_url", label: "Enlace de Facebook", url: true },
      { k: "instagram_url", label: "Enlace de Instagram (opcional)", url: true, opcional: true },
      { k: "youtube_url", label: "Enlace de YouTube (opcional)", url: true, opcional: true },
    ],
  },
  {
    titulo: "Ubicación y mapa",
    icono: MapPin,
    campos: [
      { k: "parroquia_nombre", label: "Nombre del lugar" },
      { k: "ubicacion_texto", label: "Ciudad o zona", ayuda: "Ej.: El Triunfo, Choluteca, Honduras" },
      { k: "mapa_busqueda", label: "Dirección para el mapa", ayuda: "Dirección o código de Google Maps (Ej.: 42C4+MR4, El Triunfo, Choluteca). Es lo que marca el mapa y el botón Cómo llegar." },
      { k: "mapa_url", label: "Enlace de Google Maps (opcional)", url: true, opcional: true, ayuda: "En Google Maps: Compartir → Copiar enlace." },
    ],
  },
  {
    titulo: "Textos de la página",
    icono: Type,
    campos: [
      { k: "hero_texto", label: "Texto de la portada", area: true },
      { k: "nosotros_parrafo1", label: "Sobre nosotros: primer párrafo", area: true, filas: 4 },
      { k: "nosotros_parrafo2", label: "Sobre nosotros: segundo párrafo (opcional)", area: true, filas: 4, opcional: true },
    ],
  },
]

const esUrl = (v) => /^https:\/\/[^\s]+\.[^\s]+/i.test(v)

function validar(f) {
  const e = {}
  const dig = String(f.whatsapp || "").replace(/\D/g, "")
  if (dig.length < 8 || dig.length > 15) e.whatsapp = "Escribí el número con código de país, solo números (8 a 15 dígitos)."
  if (String(f.telefono || "").replace(/\D/g, "").length < 8) e.telefono = "El número parece incompleto."
  for (const g of GRUPOS)
    for (const c of g.campos) {
      const v = String(f[c.k] ?? "").trim()
      if (!v && !c.opcional) e[c.k] = e[c.k] || "Este dato no puede quedar vacío."
      if (v && c.url && !esUrl(v)) e[c.k] = "Pegá el enlace completo, que empiece con https://"
      if (v.length > 600) e[c.k] = "Es demasiado largo (máximo 600 caracteres)."
    }
  return e
}

export default function LandingConfig() {
  const [rol, setRol] = useState(null)
  const [original, setOriginal] = useState(null)
  const [form, setForm] = useState(null)
  const [errores, setErrores] = useState({})
  const [estado, setEstado] = useState("listo")
  const [actualizado, setActualizado] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    getCurrentUser()
      .then((u) => setRol(String(u?.role || "").toLowerCase()))
      .catch(() => setRol(""))
    supabase
      .from("landing_config")
      .select("*")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data, error: err }) => {
        if (err) {
          setError("No se pudieron cargar los datos de la página.")
          return
        }
        const base = {}
        for (const k of CAMPOS) base[k] = data?.[k] ?? LANDING_DEFAULTS[k] ?? ""
        setOriginal(base)
        setForm(base)
        setActualizado(data?.updated_at || null)
      })
  }, [])

  const cambios = useMemo(() => (form && original ? CAMPOS.filter((k) => (form[k] ?? "") !== (original[k] ?? "")) : []), [form, original])
  const vista = form ? enlacesLanding({ ...LANDING_DEFAULTS, ...form }) : null

  const cambiar = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }))
    if (errores[k]) setErrores((e) => ({ ...e, [k]: undefined }))
  }

  const guardar = async (e) => {
    e.preventDefault()
    const e2 = validar(form)
    setErrores(e2)
    if (Object.keys(e2).length) {
      toast.error("Revisá los datos marcados en rojo")
      document.querySelector(`[name="${Object.keys(e2)[0]}"]`)?.focus()
      return
    }
    setEstado("cargando")
    try {
      const { data: auth } = await supabase.auth.getUser()
      const datos = {}
      for (const k of CAMPOS) datos[k] = String(form[k] ?? "").trim() || null
      datos.whatsapp = String(form.whatsapp).replace(/\D/g, "")
      const { data, error: err } = await supabase
        .from("landing_config")
        .update({ ...datos, updated_at: new Date().toISOString(), updated_by: auth?.user?.id ?? null })
        .eq("id", 1)
        .select("*")
        .single()
      if (err) throw err
      const base = {}
      for (const k of CAMPOS) base[k] = data?.[k] ?? ""
      setOriginal(base)
      setForm(base)
      setActualizado(data.updated_at)
      try {
        localStorage.removeItem("vyc_landing_config")
      } catch {
        /* sin almacenamiento */
      }
      setEstado("hecho")
      toast.success("Datos de la página guardados")
      setTimeout(() => setEstado("listo"), 1600)
    } catch (err) {
      console.error(err)
      setEstado("listo")
      toast.error("No se pudieron guardar los cambios")
    }
  }

  if (rol !== null && rol !== "admin") {
    return (
      <div className="min-h-screen bg-[var(--bg-app)] p-4 md:p-8 pb-32">
        <div className="mx-auto max-w-xl card-premium p-8 text-center space-y-3">
          <Lock className="mx-auto text-gold" size={32} />
          <h1 className="text-xl font-bold text-[var(--text-primary)]">Solo para administradores</h1>
          <p className="text-sm text-[var(--text-secondary)]">Los datos de la página pública solo los puede cambiar un administrador.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[var(--bg-app)] p-4 md:p-8 pb-40 text-[var(--text-primary)]">
      <form onSubmit={guardar} className="mx-auto max-w-5xl space-y-5" noValidate>
        <div className="page-header-gold rounded-3xl px-5 py-5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Globe size={24} className="header-text-primary" />
              <h1 className="title-professional title-gold-black text-2xl sm:text-3xl tracking-tight">Datos de la página</h1>
            </div>
            <p className="header-text-secondary mt-1 text-xs sm:text-sm">
              Número, WhatsApp, redes, mapa y textos que ve la gente en viveycanta.com
            </p>
          </div>
          <Link to="/" target="_blank" className="inline-flex items-center gap-1.5 self-start sm:self-auto px-3.5 py-2 rounded-2xl bg-[#111111]/85 text-gold border border-gold/40 text-xs font-bold">
            <ExternalLink size={14} aria-hidden="true" /> Ver página
          </Link>
        </div>

        {error && <div className="card-premium p-5 text-sm text-red-500">{error}</div>}

        {!form && !error && (
          <div className="grid gap-4">
            {[0, 1, 2].map((i) => (
              <div key={i} className="fx-esq-tarjeta" style={{ "--i": i }}>
                <span className="fx-esq fx-esq-linea" style={{ width: "30%" }} />
                <span className="fx-esq fx-esq-linea" style={{ width: "90%", height: 40 }} />
                <span className="fx-esq fx-esq-linea" style={{ width: "90%", height: 40 }} />
              </div>
            ))}
          </div>
        )}

        {form && (
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] items-start fx-revelar">
            <div className="space-y-5">
              {GRUPOS.map(({ titulo, icono: Icono, campos }) => (
                <section key={titulo} className="card-premium p-5 sm:p-6">
                  <h2 className="flex items-center gap-2 text-base font-bold text-[var(--text-primary)] mb-4">
                    <span className="w-9 h-9 rounded-xl bg-gold/15 text-gold grid place-items-center border border-gold/30"><Icono size={17} aria-hidden="true" /></span>
                    {titulo}
                  </h2>
                  <div className="grid gap-4">
                    {campos.map((c) => {
                      const id = `lc-${c.k}`
                      const comun = {
                        id,
                        name: c.k,
                        value: form[c.k] ?? "",
                        onChange: (e) => cambiar(c.k, e.target.value),
                        className: `input-premium w-full ${errores[c.k] ? "!border-red-500" : ""}`,
                        "aria-invalid": Boolean(errores[c.k]),
                        "aria-describedby": `${id}-ayuda`,
                        autoComplete: "off",
                      }
                      return (
                        <div key={c.k}>
                          <label htmlFor={id} className="block text-xs font-bold text-[var(--text-secondary)] mb-1.5">
                            {c.label}
                          </label>
                          {c.area ? (
                            <textarea {...comun} rows={c.filas || 3} className={`${comun.className} !h-auto py-2.5 leading-relaxed`} />
                          ) : (
                            <input {...comun} type={c.url ? "url" : c.tipo || "text"} inputMode={c.k === "whatsapp" ? "numeric" : undefined} spellCheck={!c.url} />
                          )}
                          <p id={`${id}-ayuda`} className={`mt-1 text-[11px] ${errores[c.k] ? "text-red-500 font-semibold" : "text-[var(--text-muted)]"}`}>
                            {errores[c.k] || c.ayuda || ""}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                </section>
              ))}
            </div>

            <aside className="space-y-4 lg:sticky lg:top-24">
              <div className="card-premium p-5 space-y-3">
                <h2 className="text-sm font-bold text-[var(--text-primary)]">Probar los enlaces</h2>
                <a href={vista.waGeneral} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs font-bold px-3 py-2.5 rounded-xl bg-[#25D366]/12 text-[#1f9d55] border border-[#25D366]/30">
                  <SiWhatsapp size={15} aria-hidden="true" /> Abrir WhatsApp
                </a>
                <a href={vista.telLink} className="flex items-center gap-2 text-xs font-bold px-3 py-2.5 rounded-xl bg-[var(--bg-muted)] border border-[var(--border-color)]">
                  <Phone size={15} className="text-gold" aria-hidden="true" /> Llamar a {form.telefono}
                </a>
                <a href={vista.mapaRuta} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs font-bold px-3 py-2.5 rounded-xl bg-[var(--bg-muted)] border border-[var(--border-color)]">
                  <MapPin size={15} className="text-gold" aria-hidden="true" /> Ver cómo llegar
                </a>
                <div className="rounded-2xl overflow-hidden border border-[var(--border-color)] aspect-[4/3] bg-[var(--bg-muted)]">
                  <iframe title="Vista del mapa" src={vista.mapaEmbed} className="w-full h-full border-0" loading="lazy" />
                </div>
              </div>

              <div className="card-premium p-5 space-y-3">
                <p className="text-xs text-[var(--text-secondary)] flex items-start gap-2">
                  <MessageSquareText size={15} className="text-gold shrink-0 mt-0.5" aria-hidden="true" />
                  {cambios.length
                    ? `${cambios.length} ${cambios.length === 1 ? "cambio sin guardar" : "cambios sin guardar"}`
                    : actualizado
                      ? `Última actualización: ${new Date(actualizado).toLocaleString("es-HN", { dateStyle: "medium", timeStyle: "short" })}`
                      : "Sin cambios"}
                </p>
                <BotonProgreso type="submit" estado={estado} disabled={!cambios.length || estado !== "listo"} className="btn-primary w-full py-3 text-sm font-bold disabled:opacity-50">
                  Guardar cambios
                </BotonProgreso>
                <button type="button" onClick={() => (setForm(original), setErrores({}))} disabled={!cambios.length} className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold text-[var(--text-secondary)] border border-[var(--border-color)] disabled:opacity-40">
                  <RotateCcw size={14} aria-hidden="true" /> Deshacer cambios
                </button>
              </div>
            </aside>
          </div>
        )}

        {/* En el cel: barra para guardar siempre a mano cuando hay cambios */}
        {form && cambios.length > 0 && (
          <div className="lg:hidden fixed left-3 right-3 z-40 bottom-[calc(env(safe-area-inset-bottom,0px)+92px)] flex items-center gap-2 p-2 rounded-2xl bg-[var(--bg-card)] border border-gold/40 shadow-2xl fx-revelar">
            <button type="button" onClick={() => (setForm(original), setErrores({}))} className="px-3 py-3 rounded-xl text-xs font-bold text-[var(--text-secondary)] border border-[var(--border-color)]" aria-label="Deshacer cambios">
              <RotateCcw size={15} aria-hidden="true" />
            </button>
            <BotonProgreso type="submit" estado={estado} disabled={estado !== "listo"} className="btn-primary flex-1 py-3 text-sm font-bold">
              Guardar {cambios.length} {cambios.length === 1 ? "cambio" : "cambios"}
            </BotonProgreso>
          </div>
        )}
      </form>
    </div>
  )
}
