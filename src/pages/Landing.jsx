import { Fragment, useEffect, useRef, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import { ArrowRight, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, HandHeart, Images, LayoutDashboard, MapPin, Menu, Moon, Music2, Navigation, Phone, Play, Sun, Users, X } from "lucide-react"
import { SiFacebook, SiTiktok, SiWhatsapp } from "react-icons/si"
import logo from "../assets/logo.png"
import { useTheme } from "../context/ThemeContext"
import "./landing.css"
import { supabase } from "../lib/supabase"
import useMagnetico from "../components/fx/useMagnetico"
import useInclinacionVelocidad from "../components/fx/useInclinacionVelocidad"

const TELEFONO = "+504 9854-6476"
const TEL_LINK = "tel:+50498546476"
const WHATSAPP = "50498546476"
const TIKTOK = "https://www.tiktok.com/@vive_y_canta"
const FACEBOOK = "https://www.facebook.com/share/1Kbz4nqRho/"
const PLUS_CODE = "42C4+MR4, El Triunfo, Choluteca"
const MAPA_EMBED = `https://maps.google.com/maps?q=${encodeURIComponent(PLUS_CODE + ", Honduras")}&z=16&hl=es&output=embed`
const MAPA_ABRIR = "https://maps.google.com/?cid=1411453581992597446"
const MAPA_RUTA = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(PLUS_CODE + ", Honduras")}`

const wa = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`
const WA_GENERAL = wa("¡Hola, Coro Vive y Canta! Me gustaría cotizar su participación en una celebración.")

const SERVICIOS = [
  { titulo: "Conciertos", texto: "Alabanza y adoración en vivo para festivales, encuentros juveniles y noches de oración.", pedido: "un concierto" },
  { titulo: "Misas de acción de gracias", texto: "Cantos para cada momento de la misa, elegidos según la ocasión y el tiempo litúrgico.", pedido: "una misa de acción de gracias" },
  { titulo: "Bodas", texto: "Entrada, Ave María y salida: la música de su matrimonio, ensayada con los novios.", pedido: "una boda" },
  { titulo: "Quinceaños y cumpleaños", texto: "Misa y celebración para esa fecha especial, con cantos escogidos junto a la familia.", pedido: "unos quinceaños o un cumpleaños" },
  { titulo: "Fiestas patronales", texto: "Novenas, procesiones y celebraciones de la parroquia y las comunidades vecinas.", pedido: "una fiesta patronal" },
  { titulo: "Lo que necesités", texto: "Bautizos, aniversarios, primeras comuniones o despedidas. Contanos tu idea.", pedido: "otra celebración" },
]

const MOMENTOS = ["Canto de entrada", "Gloria", "Salmo responsorial", "Aleluya", "Ofertorio", "Santo", "Comunión", "Canto de salida"]

const PASOS = [
  { titulo: "Escribinos", texto: "Contanos fecha, lugar y tipo de celebración por WhatsApp o llamada." },
  { titulo: "Armamos el repertorio", texto: "Te proponemos los cantos y los ajustamos a lo que querés vivir ese día." },
  { titulo: "Cantamos contigo", texto: "Llegamos a tiempo, ensayados y con el corazón puesto en tu celebración." },
]

const CINTA = ["Conciertos", "Misas", "Bodas", "Quinceaños", "Fiestas patronales", "Primeras comuniones", "Bautizos", "Aniversarios"]

const FRASE = "Cantamos para que tu celebración se viva desde el corazón, y que cada persona en la iglesia la sienta suya."

const reducido = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/** Partículas doradas suaves en el escenario del inicio (se pausan fuera de pantalla). */
function Polvo() {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    if (!c || reducido()) return
    const ctx = c.getContext("2d")
    let w = 0
    let h = 0
    let raf = 0
    let activo = true
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    const n = window.innerWidth < 700 ? 38 : 70
    const p = Array.from({ length: n }, () => ({ x: Math.random(), y: Math.random(), r: 0.6 + Math.random() * 1.8, v: 0.00012 + Math.random() * 0.00035, f: Math.random() * 6.28 }))
    const medir = () => {
      w = c.clientWidth
      h = c.clientHeight
      c.width = w * dpr
      c.height = h * dpr
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    const dibujar = (t) => {
      ctx.clearRect(0, 0, w, h)
      for (const q of p) {
        q.y -= q.v * 16
        if (q.y < -0.02) {
          q.y = 1.02
          q.x = Math.random()
        }
        const x = (q.x + Math.sin(t / 2400 + q.f) * 0.012) * w
        const a = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(t / 900 + q.f))
        ctx.beginPath()
        ctx.fillStyle = `rgba(243, 214, 130, ${a})`
        ctx.arc(x, q.y * h, q.r, 0, 6.283)
        ctx.fill()
      }
      if (activo) raf = requestAnimationFrame(dibujar)
    }
    medir()
    const io = new IntersectionObserver(([e]) => {
      activo = e.isIntersecting
      cancelAnimationFrame(raf)
      if (activo) raf = requestAnimationFrame(dibujar)
    })
    io.observe(c)
    window.addEventListener("resize", medir)
    return () => {
      activo = false
      cancelAnimationFrame(raf)
      io.disconnect()
      window.removeEventListener("resize", medir)
    }
  }, [])
  return <canvas ref={ref} className="vl-polvo" aria-hidden="true" />
}

/** Misión: la frase fija, con tarjetitas de la misa flotando alrededor. Sin bloquear el scroll. */
const TARJETAS_FLOTANTES = [
  { t: "Canto de entrada", n: "01" },
  { t: "Gloria", n: "02" },
  { t: "Aleluya", n: "04" },
  { t: "Ofertorio", n: "05" },
  { t: "Comunión", n: "07" },
  { t: "Ave María", n: "♥" },
]

function Mision() {
  const ref = useRef(null)
  const [visible, setVisible] = useState(() => reducido())
  useEffect(() => {
    if (visible || !ref.current) return
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisible(true)
          io.disconnect()
        }
      },
      { threshold: 0.25 }
    )
    io.observe(ref.current)
    return () => io.disconnect()
  }, [visible])
  const palabras = FRASE.split(" ")
  return (
    <section ref={ref} className={`vl-mision ${visible ? "visible" : ""}`} aria-label="Nuestra misión">
      <div className="vl-mision-luz" aria-hidden="true" />
      <div className="vl-mision-tarjetas" aria-hidden="true">
        {TARJETAS_FLOTANTES.map((c, k) => (
          <div key={c.t} className={`vl-flotante vl-flotante-${k + 1}`}>
            <span className="vl-flotante-n">{c.n}</span>
            <span className="vl-flotante-t">{c.t}</span>
            <span className="vl-ecualizador vl-ecualizador-mini"><i /><i /><i /></span>
          </div>
        ))}
      </div>
      <div className="vl-wrap vl-mision-contenido">
        <p className="vl-eyebrow vl-eyebrow-claro">Nuestra misión</p>
        <p className="vl-mision-texto">
          {palabras.map((p, i) => (
            <Fragment key={i}>
              <span style={{ "--i": i }} className={i >= 6 && i <= 9 ? "dorada" : ""}>
                {p}
              </span>{" "}
            </Fragment>
          ))}
        </p>
      </div>
    </section>
  )
}

/** Programa de misa que va marcando el canto que suena. */
function Programa() {
  const [i, setI] = useState(0)
  const [pausa, setPausa] = useState(false)
  useEffect(() => {
    if (reducido() || pausa) return
    const t = setInterval(() => setI((v) => (v + 1) % MOMENTOS.length), 2800)
    return () => clearInterval(t)
  }, [pausa])
  return (
    <div className="vl-programa" onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)}>
      <div className="vl-programa-cabecera">
        <img src={logo} alt="" width="46" height="46" />
        <div>
          <strong>Programa de la misa</strong>
          <small>Repertorio preparado por el coro</small>
        </div>
        <button type="button" className="vl-programa-pausa" onClick={() => setPausa((v) => !v)} aria-label={pausa ? "Reanudar" : "Pausar"}>
          {pausa ? <Play size={15} /> : <span className="vl-ico-pausa" />}
        </button>
      </div>
      <ol>
        {MOMENTOS.map((m, k) => (
          <li key={m} className={k === i ? "sonando" : k < i ? "hecho" : ""}>
            <span className="vl-programa-n">{String(k + 1).padStart(2, "0")}</span>
            <span className="vl-programa-t">{m}</span>
            <span className="vl-ecualizador" aria-hidden="true"><i /><i /><i /><i /></span>
          </li>
        ))}
      </ol>
      <div className="vl-programa-barra"><span key={i} style={{ "--n": MOMENTOS.length, "--i": i }} /></div>
    </div>
  )
}

const fechaLarga = (f) => {
  if (!f) return ""
  const [y, m, d] = String(f).slice(0, 10).split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString("es-HN", { day: "numeric", month: "long", year: "numeric" })
}

const PILARES = [
  { icono: Music2, titulo: "Alabanza", texto: "Cantamos para Dios en cada misa, con voces e instrumentos preparados con cariño." },
  { icono: Users, titulo: "Comunidad", texto: "Somos jóvenes y adultos de la parroquia que crecen juntos en la fe y en la música." },
  { icono: HandHeart, titulo: "Servicio", texto: "Acompañamos las celebraciones de las familias: bodas, quinceaños y acciones de gracias." },
]

/** Sobre nosotros: quiénes somos, con fotos reales de la galería del coro. */
function Nosotros({ albumes }) {
  const fotos = (albumes ?? []).flatMap((a) => a.fotos.map((f) => f.url)).slice(0, 3)
  return (
    <section id="nosotros" className="vl-seccion vl-nosotros">
      <div className="vl-wrap vl-nosotros-grid">
        <div>
          <header className="vl-cabecera">
            <p className="vl-eyebrow">Sobre nosotros</p>
            <h2>Un coro que nace de la parroquia y canta para Dios</h2>
          </header>
          <div className="vl-nosotros-texto">
            <p>
              Somos el <strong>Coro de Alabanza Vive y Canta</strong>, de la Parroquia Nuestro Señor de Esquipulas, en El Triunfo, Choluteca.
              Ponemos nuestra voz al servicio de la liturgia y de la comunidad, para que cada celebración se viva con alegría y fe.
            </p>
            <p>
              Ensayamos cada semana, preparamos el repertorio según el tiempo litúrgico y acompañamos las misas de la parroquia,
              los conciertos de alabanza y las fechas especiales de las familias que nos invitan.
            </p>
          </div>
          <ul className="vl-pilares">
            {PILARES.map(({ icono: Icono, titulo, texto }) => (
              <li key={titulo}>
                <span className="vl-pilar-icono"><Icono size={20} aria-hidden="true" /></span>
                <div>
                  <h3>{titulo}</h3>
                  <p>{texto}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className={`vl-collage ${fotos.length ? "" : "vacio"}`} aria-hidden={!fotos.length}>
          {fotos.length ? (
            fotos.map((u, k) => (
              <figure key={u} className={`vl-collage-foto vl-collage-${k + 1}`}>
                <img src={u} alt={`Coro Vive y Canta en una actividad, foto ${k + 1}`} loading="lazy" decoding="async" />
              </figure>
            ))
          ) : (
            <>
              <span className="vl-collage-foto vl-collage-1 fx-esq" />
              <span className="vl-collage-foto vl-collage-2 fx-esq" />
              <span className="vl-collage-foto vl-collage-3 fx-esq" />
            </>
          )}
          <img src={logo} alt="" className="vl-collage-sello" width="120" height="120" />
        </div>
      </div>
    </section>
  )
}

/** Galería pública: un carrusel por álbum de la app (se actualiza sola cuando se suben fotos). */
function GaleriaPublica({ albumes }) {
  const [actual, setActual] = useState(0)
  const [visor, setVisor] = useState(null)
  const pista = useRef(null)
  const lista = albumes ?? []
  const album = lista[actual]

  useEffect(() => {
    pista.current?.scrollTo({ left: 0 })
  }, [actual])

  useEffect(() => {
    if (!visor) return
    const tecla = (e) => {
      if (e.key === "Escape") setVisor(null)
      if (e.key === "ArrowRight") setVisor((v) => ({ ...v, i: (v.i + 1) % album.fotos.length }))
      if (e.key === "ArrowLeft") setVisor((v) => ({ ...v, i: (v.i - 1 + album.fotos.length) % album.fotos.length }))
    }
    window.addEventListener("keydown", tecla)
    return () => window.removeEventListener("keydown", tecla)
  }, [visor, album])

  if (albumes && !lista.length) return null

  const mover = (dir) => {
    const el = pista.current
    if (!el) return
    el.scrollBy({ left: dir * el.clientWidth * 0.8, behavior: "smooth" })
  }

  return (
    <section id="galeria" className="vl-seccion vl-oscura vl-galeria">
      <div className="vl-wrap">
        <header className="vl-cabecera vl-galeria-cabecera">
          <div>
            <p className="vl-eyebrow vl-eyebrow-claro">Galería</p>
            <h2>Así se viven nuestras celebraciones</h2>
          </div>
          {lista.length > 1 && (
            <div className="vl-albumes" role="tablist" aria-label="Álbumes">
              {lista.map((a, k) => (
                <button key={a.id} type="button" role="tab" aria-selected={k === actual} className={k === actual ? "activo" : ""} onClick={() => setActual(k)}>
                  {a.nombre}
                </button>
              ))}
            </div>
          )}
        </header>

        {album ? (
          <>
            <div className="vl-album-info" key={album.id}>
              <h3>{album.nombre}</h3>
              <p>
                {album.fecha && <span><CalendarDays size={15} aria-hidden="true" /> {fechaLarga(album.fecha)}</span>}
                {album.lugar && <span><MapPin size={15} aria-hidden="true" /> {album.lugar}</span>}
                <span><Images size={15} aria-hidden="true" /> {album.total} fotos</span>
              </p>
            </div>
            <div className="vl-carrusel">
              <div ref={pista} className="vl-carrusel-pista" key={album.id}>
                {album.fotos.map((f, k) => (
                  <button key={f.id} type="button" className="vl-carrusel-foto" style={{ "--k": Math.min(k, 6) }} onClick={() => setVisor({ i: k })} aria-label={`Ver foto ${k + 1} de ${album.nombre}`}>
                    <img src={f.url} alt={`${album.nombre}, foto ${k + 1}`} loading="lazy" decoding="async" />
                  </button>
                ))}
              </div>
              <button type="button" className="vl-carrusel-flecha izq" onClick={() => mover(-1)} aria-label="Fotos anteriores"><ChevronLeft size={22} /></button>
              <button type="button" className="vl-carrusel-flecha der" onClick={() => mover(1)} aria-label="Más fotos"><ChevronRight size={22} /></button>
            </div>
          </>
        ) : (
          <div className="vl-carrusel-pista" aria-busy="true">
            {[0, 1, 2, 3].map((k) => <span key={k} className="vl-carrusel-foto fx-esq" />)}
          </div>
        )}
      </div>

      {visor && album && (
        <div className="vl-visor" role="dialog" aria-modal="true" aria-label={`Foto ${visor.i + 1} de ${album.nombre}`} onClick={() => setVisor(null)}>
          <img key={visor.i} src={album.fotos[visor.i].url} alt={`${album.nombre}, foto ${visor.i + 1}`} onClick={(e) => e.stopPropagation()} />
          <button type="button" className="vl-visor-cerrar" onClick={() => setVisor(null)} aria-label="Cerrar"><X size={22} /></button>
          {album.fotos.length > 1 && (
            <>
              <button type="button" className="vl-visor-flecha izq" onClick={(e) => (e.stopPropagation(), setVisor((v) => ({ i: (v.i - 1 + album.fotos.length) % album.fotos.length })))} aria-label="Anterior"><ChevronLeft size={26} /></button>
              <button type="button" className="vl-visor-flecha der" onClick={(e) => (e.stopPropagation(), setVisor((v) => ({ i: (v.i + 1) % album.fotos.length })))} aria-label="Siguiente"><ChevronRight size={26} /></button>
            </>
          )}
          <p className="vl-visor-pie">{album.nombre} · {visor.i + 1} / {album.fotos.length}</p>
        </div>
      )}
    </section>
  )
}

export default function Landing({ user }) {
  const { theme, toggleTheme } = useTheme()
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const [listo, setListo] = useState(false)
  const [mapaListo, setMapaListo] = useState(false)
  const [albumes, setAlbumes] = useState(null)
  useEffect(() => {
    let vivo = true
    supabase
      .rpc("galeria_publica", { p_max_fotos: 24 })
      .then(({ data, error }) => vivo && setAlbumes(error ? [] : Array.isArray(data) ? data : []))
    return () => {
      vivo = false
    }
  }, [])
  const raiz = useRef(null)
  const linksRef = useRef(null)
  const [pildora, setPildora] = useState(null)
  useMagnetico(raiz)
  useInclinacionVelocidad(raiz, 3.5)
  const conSesion = Boolean(user?.profileLoaded)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    const t = requestAnimationFrame(() => setListo(true))
    return () => {
      cancelAnimationFrame(t)
      window.removeEventListener("scroll", onScroll)
    }
  }, [])

  useEffect(() => {
    document.title = "Coro Vive y Canta · Música en vivo para misas, bodas y conciertos · El Triunfo, Choluteca"
    document.body.style.overflow = menu ? "hidden" : ""
    return () => {
      document.body.style.overflow = ""
    }
  }, [menu])

  // La app instalada (pantalla de inicio) abre directo el panel o el acceso, no la página pública.
  const instalada = typeof window !== "undefined" && (window.matchMedia?.("(display-mode: standalone)").matches || window.navigator.standalone === true)
  if (instalada) return <Navigate to={conSesion ? "/dashboard" : "/acceso"} replace />

  const admin = conSesion ? { to: "/dashboard", texto: "Ir al panel" } : { to: "/acceso", texto: "Administración" }
  const enlaces = [
    ["#nosotros", "Nosotros", "Quiénes somos"],
    ["#servicios", "Servicios", "Misas, bodas y conciertos"],
    ["#galeria", "Galería", "Fotos de nuestras actividades"],
    ["#como-contratar", "Cómo contratar", "Tres pasos sencillos"],
    ["#ubicacion", "Ubicación", "Parroquia de El Triunfo"],
  ]

  return (
    <div ref={raiz} className={`vl ${listo ? "vl-listo" : ""}`}>
      <a href="#contenido" className="vl-saltar">Saltar al contenido</a>

      {/* ─── Navegación ─── */}
      <header className={`vl-nav ${scrolled ? "vl-nav-solida" : ""}`}>
        <div className="vl-wrap vl-nav-fila">
          <a href="#inicio" className="vl-marca" aria-label="Coro Vive y Canta, inicio">
            <img src={logo} alt="" width="46" height="46" />
            <span>
              <strong>Vive y Canta</strong>
              <small>Coro de alabanza</small>
            </span>
          </a>
          <nav
            ref={linksRef}
            className="vl-links"
            aria-label="Secciones"
            onMouseLeave={() => setPildora(null)}
          >
            {pildora && <span className="vl-links-pildora" style={{ left: pildora.x, width: pildora.w }} aria-hidden="true" />}
            {enlaces.map(([href, t]) => (
              <a
                key={href}
                href={href}
                onMouseEnter={(e) => setPildora({ x: e.currentTarget.offsetLeft, w: e.currentTarget.offsetWidth })}
                onFocus={(e) => setPildora({ x: e.currentTarget.offsetLeft, w: e.currentTarget.offsetWidth })}
              >
                {t}
              </a>
            ))}
          </nav>
          <div className="vl-nav-acciones">
            <button type="button" className="vl-icono-btn" onClick={toggleTheme} aria-label={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}>
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <Link to={admin.to} className="vl-btn vl-btn-vidrio vl-solo-escritorio">
              <LayoutDashboard size={16} aria-hidden="true" /> {admin.texto}
            </Link>
            <a href={WA_GENERAL} target="_blank" rel="noopener noreferrer" className="vl-btn vl-btn-oro vl-solo-escritorio" data-magnetico="8">
              <SiWhatsapp size={16} aria-hidden="true" /> Cotizar
            </a>
            <button type="button" className="vl-icono-btn vl-solo-movil" onClick={() => setMenu(true)} aria-label="Abrir menú" aria-expanded={menu}>
              <Menu size={20} />
            </button>
          </div>
        </div>
      </header>

      {/* Menú móvil de pantalla completa */}
      <div className={`vl-menu ${menu ? "abierto" : ""}`} role="dialog" aria-modal="true" aria-label="Menú" aria-hidden={!menu}>
        <div className="vl-menu-fondo" aria-hidden="true">
          <img src={logo} alt="" />
        </div>
        <div className="vl-menu-cabecera">
          <span className="vl-menu-marca">
            <img src={logo} alt="" width="44" height="44" />
            <span>
              <strong>Vive y Canta</strong>
              <small>Coro de alabanza</small>
            </span>
          </span>
          <button type="button" className="vl-icono-btn" onClick={() => setMenu(false)} aria-label="Cerrar menú" tabIndex={menu ? 0 : -1}>
            <X size={22} />
          </button>
        </div>
        <nav className="vl-menu-links">
          {enlaces.map(([href, t, sub], k) => (
            <a key={href} href={href} onClick={() => setMenu(false)} tabIndex={menu ? 0 : -1} style={{ "--k": k }}>
              <span className="vl-menu-n">{String(k + 1).padStart(2, "0")}</span>
              <span className="vl-menu-t">
                <strong>{t}</strong>
                <small>{sub}</small>
              </span>
              <span className="vl-menu-flecha"><ArrowUpRight size={18} aria-hidden="true" /></span>
            </a>
          ))}
        </nav>
        <div className="vl-menu-acciones" style={{ "--k": enlaces.length }}>
          <div className="vl-menu-redes">
            <a href={TEL_LINK} tabIndex={menu ? 0 : -1}><Phone size={16} aria-hidden="true" /> {TELEFONO}</a>
            <span>
              <a href={TIKTOK} target="_blank" rel="noopener noreferrer" aria-label="TikTok del coro" tabIndex={menu ? 0 : -1}><SiTiktok size={17} /></a>
              <a href={FACEBOOK} target="_blank" rel="noopener noreferrer" aria-label="Facebook del coro" tabIndex={menu ? 0 : -1}><SiFacebook size={17} /></a>
            </span>
          </div>
          <a href={WA_GENERAL} target="_blank" rel="noopener noreferrer" className="vl-btn vl-btn-oro" tabIndex={menu ? 0 : -1}>
            <SiWhatsapp size={18} aria-hidden="true" /> Cotizar por WhatsApp
          </a>
          <Link to={admin.to} className="vl-btn vl-btn-vidrio" tabIndex={menu ? 0 : -1}>
            <LayoutDashboard size={18} aria-hidden="true" /> {admin.texto}
          </Link>
        </div>
      </div>

      <main id="contenido">
        {/* ─── Inicio: escenario ─── */}
        <section id="inicio" className="vl-hero">
          <div className="vl-escenario" aria-hidden="true">
            <div className="vl-foco vl-foco-a" />
            <div className="vl-foco vl-foco-b" />
            <div className="vl-foco vl-foco-c" />
            <Polvo />
            <svg className="vl-onda" viewBox="0 0 2400 200" preserveAspectRatio="none">
              <path className="vl-onda-1" d="M0 100 Q150 30 300 100 T600 100 T900 100 T1200 100 T1500 100 T1800 100 T2100 100 T2400 100" />
              <path className="vl-onda-2" d="M0 110 Q150 160 300 110 T600 110 T900 110 T1200 110 T1500 110 T1800 110 T2100 110 T2400 110" />
              <path className="vl-onda-3" d="M0 95 Q100 60 200 95 T400 95 T600 95 T800 95 T1000 95 T1200 95 T1400 95 T1600 95 T1800 95 T2000 95 T2200 95 T2400 95" />
            </svg>
          </div>

          <div className="vl-wrap vl-hero-grid">
            <div className="vl-hero-texto">
              <p className="vl-eyebrow vl-entra" style={{ "--d": "0.05s" }}>
                <span className="vl-punto" aria-hidden="true" /> Parroquia Nuestro Señor de Esquipulas · El Triunfo
              </p>
              <h1 className="vl-entra" style={{ "--d": "0.12s" }}>
                <span className="vl-h1-kicker">Coro de alabanza para misas, bodas y conciertos</span>
                <span className="vl-h1-marca">Vive <em>y</em> Canta</span>
              </h1>
              <p className="vl-lead vl-entra" style={{ "--d": "0.22s" }}>
                Voces e instrumentos en vivo para que tu celebración suene como se siente. Cantamos en El Triunfo y en toda la zona sur de Choluteca.
              </p>
              <div className="vl-hero-acciones vl-entra" style={{ "--d": "0.3s" }}>
                <a href={WA_GENERAL} target="_blank" rel="noopener noreferrer" className="vl-btn vl-btn-oro vl-btn-grande" data-magnetico="12">
                  <SiWhatsapp size={19} aria-hidden="true" /> Cotizar mi fecha
                </a>
                <a href={TEL_LINK} className="vl-btn vl-btn-vidrio vl-btn-grande" data-magnetico="8">
                  <Phone size={18} aria-hidden="true" /> {TELEFONO}
                </a>
              </div>
            </div>

            <div className="vl-hero-logo vl-entra" style={{ "--d": "0.18s" }}>
              <div className="vl-halo" aria-hidden="true" />
              <div className="vl-aro" aria-hidden="true" />
              <img src={logo} alt="Logotipo del Coro de Alabanza Vive y Canta, Parroquia El Triunfo" width="600" height="600" fetchPriority="high" />
            </div>
          </div>

          <a href="#servicios" className="vl-bajar" aria-label="Ver servicios">
            <span />
          </a>
        </section>

        {/* ─── Cinta de celebraciones ─── */}
        <div className="vl-cinta fx-inclina" aria-hidden="true">
          <div className="vl-cinta-pista">
            {[0, 1].map((r) => (
              <div key={r} className="vl-cinta-grupo">
                {CINTA.map((c, k) => (
                  <span key={c} className={k % 2 ? "hueca" : ""}>
                    {c} <i>✦</i>
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* ─── Sobre nosotros ─── */}
        <Nosotros albumes={albumes} />

        {/* ─── Servicios ─── */}
        <section id="servicios" className="vl-seccion">
          <div className="vl-wrap vl-servicios-grid">
            <header className="vl-cabecera vl-pegada">
              <p className="vl-eyebrow">Servicios</p>
              <h2>Música en vivo para cada celebración</h2>
              <p>Elegí la celebración y te escribimos el repertorio a la medida. Cada fila abre WhatsApp con tu pedido listo.</p>
              <a href={WA_GENERAL} target="_blank" rel="noopener noreferrer" className="vl-enlace">
                Cotizar otra celebración <ArrowRight size={16} aria-hidden="true" />
              </a>
            </header>
            <ol className="vl-lista">
              {SERVICIOS.map((s, k) => (
                <li key={s.titulo}>
                  <a href={wa(`¡Hola, Coro Vive y Canta! Quisiera cotizar su participación en ${s.pedido}.`)} target="_blank" rel="noopener noreferrer" className="vl-fila">
                    <span className="vl-fila-n">{String(k + 1).padStart(2, "0")}</span>
                    <span className="vl-fila-cuerpo">
                      <h3>{s.titulo}</h3>
                      <p>{s.texto}</p>
                    </span>
                    <span className="vl-fila-flecha"><ArrowUpRight size={20} aria-hidden="true" /></span>
                  </a>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <Mision />

        {/* ─── Galería ─── */}
        <GaleriaPublica albumes={albumes} />

        {/* ─── Cómo contratar ─── */}
        <section id="como-contratar" className="vl-seccion">
          <div className="vl-wrap vl-contratar">
            <Programa />
            <div>
              <header className="vl-cabecera">
                <p className="vl-eyebrow">Cómo contratar</p>
                <h2>De tu mensaje al primer canto, en tres pasos</h2>
              </header>
              <ol className="vl-pasos">
                {PASOS.map((p, k) => (
                  <li key={p.titulo}>
                    <span className="vl-paso-n">{k + 1}</span>
                    <div>
                      <h3>{p.titulo}</h3>
                      <p>{p.texto}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <a href={WA_GENERAL} target="_blank" rel="noopener noreferrer" className="vl-btn vl-btn-oro vl-btn-grande" data-magnetico="12">
                <SiWhatsapp size={19} aria-hidden="true" /> Escribir al coro
              </a>
            </div>
          </div>
        </section>

        {/* ─── Redes ─── */}
        <section id="redes" className="vl-seccion vl-oscura">
          <div className="vl-wrap">
            <header className="vl-cabecera vl-cabecera-centro">
              <p className="vl-eyebrow vl-eyebrow-claro">Redes</p>
              <h2>Escuchanos antes de tu celebración</h2>
              <p>Presentaciones, ensayos y misas de la parroquia, publicadas en nuestras redes.</p>
            </header>
            <div className="vl-redes">
              <a href={TIKTOK} target="_blank" rel="noopener noreferrer" className="vl-red vl-red-tiktok">
                <span className="vl-red-pantalla" aria-hidden="true">
                  <span className="vl-red-play"><Play size={26} /></span>
                  <span className="vl-ecualizador vl-ecualizador-grande"><i /><i /><i /><i /><i /></span>
                </span>
                <span className="vl-red-pie">
                  <span className="vl-red-icono"><SiTiktok size={22} aria-hidden="true" /></span>
                  <span>
                    <strong>TikTok</strong>
                    <small>@vive_y_canta</small>
                  </span>
                  <span className="vl-red-cta">Ver videos <ArrowUpRight size={16} aria-hidden="true" /></span>
                </span>
              </a>
              <a href={FACEBOOK} target="_blank" rel="noopener noreferrer" className="vl-red vl-red-facebook">
                <span className="vl-red-pantalla" aria-hidden="true">
                  <img src={logo} alt="" width="220" height="220" />
                </span>
                <span className="vl-red-pie">
                  <span className="vl-red-icono"><SiFacebook size={22} aria-hidden="true" /></span>
                  <span>
                    <strong>Facebook</strong>
                    <small>Coro Vive y Canta</small>
                  </span>
                  <span className="vl-red-cta">Ver página <ArrowUpRight size={16} aria-hidden="true" /></span>
                </span>
              </a>
            </div>
          </div>
        </section>

        {/* ─── Ubicación ─── */}
        <section id="ubicacion" className="vl-seccion">
          <div className="vl-wrap">
            <header className="vl-cabecera">
              <p className="vl-eyebrow">Ubicación</p>
              <h2>Nos encontrás en la parroquia de El Triunfo</h2>
            </header>
            <div className="vl-mapa">
              <div className="vl-mapa-marco">
                {!mapaListo && <span className="vl-mapa-esqueleto fx-esq" aria-hidden="true" />}
                <iframe
                  title="Mapa de la Parroquia Nuestro Señor de Esquipulas, El Triunfo"
                  src={MAPA_EMBED}
                  onLoad={() => setMapaListo(true)}
                  className={mapaListo ? "fx-revelar" : ""}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                />
              </div>
              <div className="vl-mapa-tarjeta">
                <span className="vl-mapa-pin"><MapPin size={22} aria-hidden="true" /></span>
                <h3>Parroquia Nuestro Señor de Esquipulas</h3>
                <p>Cristo de Esquipulas · El Triunfo, Choluteca, Honduras</p>
                <p className="vl-mapa-codigo">Código del lugar: <strong>42C4+MR4</strong></p>
                <div className="vl-mapa-acciones">
                  <a href={MAPA_RUTA} target="_blank" rel="noopener noreferrer" className="vl-btn vl-btn-oro">
                    <Navigation size={17} aria-hidden="true" /> Cómo llegar
                  </a>
                  <a href={MAPA_ABRIR} target="_blank" rel="noopener noreferrer" className="vl-btn vl-btn-borde">
                    Abrir en Google Maps <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ─── Cierre ─── */}
        <section id="contacto" className="vl-cierre">
          <div className="vl-cierre-luz" aria-hidden="true" />
          <div className="vl-wrap vl-cierre-contenido">
            <p className="vl-eyebrow vl-eyebrow-claro">Contacto</p>
            <h2>¿Tenés una fecha especial?</h2>
            <p>Escribinos con tiempo y preparamos el repertorio contigo.</p>
            <a href={TEL_LINK} className="vl-cierre-tel">{TELEFONO}</a>
            <div className="vl-hero-acciones vl-centro">
              <a href={WA_GENERAL} target="_blank" rel="noopener noreferrer" className="vl-btn vl-btn-oro vl-btn-grande" data-magnetico="12">
                <SiWhatsapp size={19} aria-hidden="true" /> Cotizar por WhatsApp
              </a>
              <a href={TEL_LINK} className="vl-btn vl-btn-vidrio vl-btn-grande" data-magnetico="8">
                <Phone size={18} aria-hidden="true" /> Llamar
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* ─── Pie ─── */}
      <footer className="vl-pie">
        <div className="vl-wrap vl-pie-grid">
          <div className="vl-pie-marca">
            <img src={logo} alt="" width="64" height="64" />
            <div>
              <strong>Coro de Alabanza Vive y Canta</strong>
              <p>Parroquia Nuestro Señor de Esquipulas · El Triunfo, Choluteca</p>
            </div>
          </div>
          <div className="vl-pie-redes">
            <a href={TIKTOK} target="_blank" rel="noopener noreferrer" aria-label="TikTok del coro"><SiTiktok size={18} /></a>
            <a href={FACEBOOK} target="_blank" rel="noopener noreferrer" aria-label="Facebook del coro"><SiFacebook size={18} /></a>
            <a href={WA_GENERAL} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp del coro"><SiWhatsapp size={18} /></a>
          </div>
          <div className="vl-pie-admin">
            <Link to={admin.to} className="vl-btn vl-btn-vidrio">
              <LayoutDashboard size={16} aria-hidden="true" /> {conSesion ? "Ir al panel" : "Administración del coro"}
            </Link>
          </div>
        </div>
        <p className="vl-wrap vl-pie-legal">© {new Date().getFullYear()} Coro Vive y Canta. Hecho con fe en El Triunfo, Choluteca.</p>
      </footer>

      {/* Barra de acción en móvil */}
      <div className="vl-barra-movil" aria-label="Contacto rápido">
        <a href={TEL_LINK} className="vl-btn vl-btn-vidrio"><Phone size={18} aria-hidden="true" /> Llamar</a>
        <a href={WA_GENERAL} target="_blank" rel="noopener noreferrer" className="vl-btn vl-btn-oro"><SiWhatsapp size={18} aria-hidden="true" /> WhatsApp</a>
      </div>
    </div>
  )
}
