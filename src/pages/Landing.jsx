import { useEffect, useState } from "react"
import { Link, Navigate } from "react-router-dom"
import {
  ArrowRight,
  ArrowUpRight,
  CalendarHeart,
  Church,
  Gem,
  LayoutDashboard,
  MapPin,
  Menu,
  MessageCircle,
  Mic2,
  Moon,
  Music4,
  PartyPopper,
  Phone,
  Sparkles,
  Sun,
  X,
} from "lucide-react"
import { SiFacebook, SiTiktok, SiWhatsapp } from "react-icons/si"
import logo from "../assets/logo.png"
import { useTheme } from "../context/ThemeContext"
import "./landing.css"

const TELEFONO = "+504 9854-6476"
const TEL_LINK = "tel:+50498546476"
const WHATSAPP = "50498546476"
const TIKTOK = "https://www.tiktok.com/@vive_y_canta"
const FACEBOOK = "https://www.facebook.com/share/1Kbz4nqRho/"
const LUGAR = "Parroquia Nuestro Señor de Esquipulas, El Triunfo, Choluteca"
const MAPA = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(LUGAR + ", Honduras")}`

const wa = (texto) => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`
const WA_GENERAL = wa("¡Hola, Coro Vive y Canta! Me gustaría cotizar su participación en una celebración.")

const SERVICIOS = [
  {
    icono: Mic2,
    titulo: "Conciertos",
    texto: "Repertorio de alabanza y adoración para conciertos parroquiales, festivales y encuentros juveniles.",
    pedido: "un concierto",
  },
  {
    icono: Church,
    titulo: "Misas de acción de gracias",
    texto: "Cantos litúrgicos para cada momento de la misa, preparados según la ocasión y el tiempo litúrgico.",
    pedido: "una misa de acción de gracias",
  },
  {
    icono: Gem,
    titulo: "Bodas",
    texto: "Entrada, Ave María y salida: la música de su matrimonio, ensayada con los novios con anticipación.",
    pedido: "una boda",
  },
  {
    icono: PartyPopper,
    titulo: "Quinceaños y cumpleaños",
    texto: "Misa y celebración para una fecha especial, con cantos elegidos junto a la familia.",
    pedido: "unos quinceaños o un cumpleaños",
  },
  {
    icono: CalendarHeart,
    titulo: "Fiestas patronales",
    texto: "Novenas, procesiones y celebraciones de la parroquia y de las comunidades vecinas.",
    pedido: "una fiesta patronal o celebración parroquial",
  },
  {
    icono: Sparkles,
    titulo: "Lo que necesités",
    texto: "Bautizos, aniversarios, primeras comuniones o una despedida. Contanos tu idea y la preparamos.",
    pedido: "otra celebración",
  },
]

const PASOS = [
  { n: "01", titulo: "Escribinos", texto: "Contanos la fecha, el lugar y el tipo de celebración por WhatsApp o llamada." },
  { n: "02", titulo: "Elegimos el repertorio", texto: "Te proponemos los cantos y los ajustamos a lo que querés vivir ese día." },
  { n: "03", titulo: "Cantamos contigo", texto: "Llegamos a tiempo, preparados y con el corazón puesto en tu celebración." },
]

/** Bandas diagonales doradas (misma familia que el acceso). */
const banda = (o) =>
  `M-900 ${670 + o} L-40 ${210 + o} C 90 ${150 + o} 230 ${110 + o} 440 ${10 + o} L1400 ${-510 + o} L1400 1700 L-900 1700 Z`

export default function Landing({ user }) {
  const { theme, toggleTheme } = useTheme()
  const [menu, setMenu] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const conSesion = Boolean(user?.profileLoaded)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    document.title = "Coro Vive y Canta · Música para misas, bodas y conciertos · El Triunfo, Choluteca"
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
    ["#servicios", "Servicios"],
    ["#como-contratar", "Cómo contratar"],
    ["#redes", "Redes"],
    ["#contacto", "Contacto"],
  ]

  return (
    <div className="vl">
      <a href="#contenido" className="vl-saltar">Saltar al contenido</a>

      {/* ─── Navegación ─── */}
      <header className={`vl-nav ${scrolled ? "vl-nav-solida" : ""}`}>
        <div className="vl-wrap vl-nav-fila">
          <a href="#inicio" className="vl-marca" aria-label="Coro Vive y Canta, inicio">
            <img src={logo} alt="" width="44" height="42" />
            <span>
              <strong>Vive y Canta</strong>
              <small>Coro de alabanza</small>
            </span>
          </a>
          <nav className="vl-links" aria-label="Secciones">
            {enlaces.map(([href, t]) => (
              <a key={href} href={href}>{t}</a>
            ))}
          </nav>
          <div className="vl-nav-acciones">
            <button type="button" className="vl-icono-btn" onClick={toggleTheme} aria-label={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}>
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <Link to={admin.to} className="vl-btn vl-btn-vidrio vl-solo-escritorio">
              <LayoutDashboard size={16} aria-hidden="true" /> {admin.texto}
            </Link>
            <a href={WA_GENERAL} target="_blank" rel="noopener noreferrer" className="vl-btn vl-btn-oro vl-solo-escritorio">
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
        <div className="vl-menu-cabecera">
          <img src={logo} alt="" width="44" height="42" />
          <button type="button" className="vl-icono-btn" onClick={() => setMenu(false)} aria-label="Cerrar menú" tabIndex={menu ? 0 : -1}>
            <X size={22} />
          </button>
        </div>
        <nav className="vl-menu-links">
          {enlaces.map(([href, t]) => (
            <a key={href} href={href} onClick={() => setMenu(false)} tabIndex={menu ? 0 : -1}>
              {t} <ArrowRight size={20} aria-hidden="true" />
            </a>
          ))}
        </nav>
        <div className="vl-menu-acciones">
          <a href={WA_GENERAL} target="_blank" rel="noopener noreferrer" className="vl-btn vl-btn-oro" tabIndex={menu ? 0 : -1}>
            <SiWhatsapp size={18} aria-hidden="true" /> Cotizar por WhatsApp
          </a>
          <Link to={admin.to} className="vl-btn vl-btn-vidrio" tabIndex={menu ? 0 : -1}>
            <LayoutDashboard size={18} aria-hidden="true" /> {admin.texto}
          </Link>
        </div>
      </div>

      <main id="contenido">
        {/* ─── Hero ─── */}
        <section id="inicio" className="vl-hero">
          <div className="vl-hero-fondo" aria-hidden="true">
            <svg viewBox="0 0 400 860" preserveAspectRatio="none">
              <rect x="-900" y="-40" width="1400" height="1800" className="vl-b0" />
              {[0, 118, 236, 350, 458, 474].map((o, i) => (
                <path key={o} d={banda(o)} className={`vl-b${i + 1}`} />
              ))}
            </svg>
            <div className="vl-hero-luz" />
          </div>

          <div className="vl-wrap vl-hero-grid">
            <div className="vl-hero-texto">
              <p className="vl-eyebrow vl-entra" style={{ "--d": "0.05s" }}>
                <Music4 size={15} aria-hidden="true" /> Parroquia Nuestro Señor de Esquipulas
              </p>
              <h1 className="vl-entra" style={{ "--d": "0.12s" }}>
                Coro de alabanza para tu <em>misa, boda</em> o concierto
              </h1>
              <p className="vl-lead vl-entra" style={{ "--d": "0.2s" }}>
                Somos el Coro Vive y Canta, de El Triunfo, Choluteca. Llevamos música en vivo a celebraciones religiosas
                y familiares en toda la zona sur.
              </p>
              <div className="vl-hero-acciones vl-entra" style={{ "--d": "0.28s" }}>
                <a href={WA_GENERAL} target="_blank" rel="noopener noreferrer" className="vl-btn vl-btn-oro vl-btn-grande">
                  <SiWhatsapp size={19} aria-hidden="true" /> Cotizar por WhatsApp
                </a>
                <a href="#servicios" className="vl-btn vl-btn-vidrio vl-btn-grande">
                  Ver servicios <ArrowRight size={18} aria-hidden="true" />
                </a>
              </div>
              <ul className="vl-hero-datos vl-entra" style={{ "--d": "0.36s" }}>
                <li><Phone size={15} aria-hidden="true" /> <a href={TEL_LINK}>{TELEFONO}</a></li>
                <li><MapPin size={15} aria-hidden="true" /> El Triunfo, Choluteca</li>
              </ul>
            </div>

            <div className="vl-hero-logo vl-entra" style={{ "--d": "0.18s" }}>
              <div className="vl-halo" aria-hidden="true" />
              <img src={logo} alt="Logotipo del Coro de Alabanza Vive y Canta, Parroquia El Triunfo" width="512" height="485" fetchPriority="high" />
            </div>
          </div>
        </section>

        {/* ─── Servicios ─── */}
        <section id="servicios" className="vl-seccion">
          <div className="vl-wrap">
            <header className="vl-cabecera">
              <p className="vl-eyebrow">Servicios</p>
              <h2>Música en vivo para cada celebración</h2>
              <p>Conciertos, misas de acción de gracias, bodas y todo lo que tu comunidad necesite. Tocá una tarjeta para cotizar esa celebración.</p>
            </header>
            <ul className="vl-servicios">
              {SERVICIOS.map(({ icono: Icono, titulo, texto, pedido }) => (
                <li key={titulo}>
                  <a
                    className="vl-servicio"
                    href={wa(`¡Hola, Coro Vive y Canta! Quisiera cotizar su participación en ${pedido}.`)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <span className="vl-servicio-icono"><Icono size={22} aria-hidden="true" /></span>
                    <h3>{titulo}</h3>
                    <p>{texto}</p>
                    <span className="vl-servicio-cta">Cotizar <ArrowUpRight size={16} aria-hidden="true" /></span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ─── Frase ─── */}
        <section className="vl-frase" aria-label="Nuestra misión">
          <div className="vl-wrap">
            <p className="vl-frase-texto">
              Cantamos para que tu celebración <em>se viva</em> desde el corazón.
            </p>
            <p className="vl-frase-firma">Coro de Alabanza Vive y Canta · El Triunfo</p>
          </div>
        </section>

        {/* ─── Cómo contratar ─── */}
        <section id="como-contratar" className="vl-seccion">
          <div className="vl-wrap">
            <header className="vl-cabecera">
              <p className="vl-eyebrow">Cómo contratar</p>
              <h2>Tres pasos para tener coro en tu celebración</h2>
            </header>
            <ol className="vl-pasos">
              {PASOS.map((p) => (
                <li key={p.n} className="vl-paso">
                  <span className="vl-paso-n">{p.n}</span>
                  <h3>{p.titulo}</h3>
                  <p>{p.texto}</p>
                </li>
              ))}
            </ol>
            <div className="vl-centro">
              <a href={WA_GENERAL} target="_blank" rel="noopener noreferrer" className="vl-btn vl-btn-oro vl-btn-grande">
                <MessageCircle size={19} aria-hidden="true" /> Empezar la conversación
              </a>
            </div>
          </div>
        </section>

        {/* ─── Redes ─── */}
        <section id="redes" className="vl-seccion vl-seccion-oscura">
          <div className="vl-wrap">
            <header className="vl-cabecera">
              <p className="vl-eyebrow">Redes</p>
              <h2>Mirá cómo cantamos</h2>
              <p>Presentaciones, ensayos y celebraciones de la parroquia, publicadas en nuestras redes.</p>
            </header>
            <div className="vl-redes">
              <a href={TIKTOK} target="_blank" rel="noopener noreferrer" className="vl-red vl-red-tiktok">
                <span className="vl-red-icono"><SiTiktok size={30} aria-hidden="true" /></span>
                <span className="vl-red-texto">
                  <strong>TikTok</strong>
                  <small>@vive_y_canta</small>
                </span>
                <span className="vl-red-cta">Ver videos <ArrowUpRight size={17} aria-hidden="true" /></span>
              </a>
              <a href={FACEBOOK} target="_blank" rel="noopener noreferrer" className="vl-red vl-red-facebook">
                <span className="vl-red-icono"><SiFacebook size={30} aria-hidden="true" /></span>
                <span className="vl-red-texto">
                  <strong>Facebook</strong>
                  <small>Coro Vive y Canta</small>
                </span>
                <span className="vl-red-cta">Ver página <ArrowUpRight size={17} aria-hidden="true" /></span>
              </a>
            </div>
          </div>
        </section>

        {/* ─── Contacto ─── */}
        <section id="contacto" className="vl-seccion">
          <div className="vl-wrap">
            <header className="vl-cabecera">
              <p className="vl-eyebrow">Contacto</p>
              <h2>Cotizá tu fecha con el coro</h2>
              <p>Respondemos por WhatsApp y llamada. Mientras más pronto nos escribás, más tiempo tenemos para preparar tu repertorio.</p>
            </header>
            <div className="vl-contacto">
              <a href={WA_GENERAL} target="_blank" rel="noopener noreferrer" className="vl-contacto-tarjeta vl-contacto-principal">
                <span className="vl-contacto-icono vl-wa"><SiWhatsapp size={26} aria-hidden="true" /></span>
                <small>WhatsApp</small>
                <strong>{TELEFONO}</strong>
                <span className="vl-servicio-cta">Escribir ahora <ArrowUpRight size={16} aria-hidden="true" /></span>
              </a>
              <a href={TEL_LINK} className="vl-contacto-tarjeta">
                <span className="vl-contacto-icono"><Phone size={24} aria-hidden="true" /></span>
                <small>Llamada</small>
                <strong>{TELEFONO}</strong>
                <span className="vl-servicio-cta">Llamar <ArrowUpRight size={16} aria-hidden="true" /></span>
              </a>
              <a href={MAPA} target="_blank" rel="noopener noreferrer" className="vl-contacto-tarjeta">
                <span className="vl-contacto-icono"><MapPin size={24} aria-hidden="true" /></span>
                <small>Dónde estamos</small>
                <strong>Parroquia Nuestro Señor de Esquipulas</strong>
                <span className="vl-contacto-detalle">El Triunfo, Choluteca, Honduras</span>
                <span className="vl-servicio-cta">Ver en el mapa <ArrowUpRight size={16} aria-hidden="true" /></span>
              </a>
            </div>
          </div>
        </section>
      </main>

      {/* ─── Pie ─── */}
      <footer className="vl-pie">
        <div className="vl-wrap vl-pie-grid">
          <div className="vl-pie-marca">
            <img src={logo} alt="" width="64" height="61" />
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
