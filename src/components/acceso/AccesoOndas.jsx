import { useEffect, useLayoutEffect, useRef, useState } from "react"
import { ArrowLeft, Moon, Sun } from "lucide-react"
import { Link } from "react-router-dom"
import { IsotipoVyC, MarcaVyC } from "./MarcaVyC"
import logoCoro from "../../assets/logo.png"
import { useTheme } from "../../context/ThemeContext"
import "./acceso.css"

const CLAVE_INTRO = "vyc_intro_acceso"
const banda = (o) =>
  `M-900 ${670 + o} L-40 ${210 + o} C 90 ${150 + o} 230 ${110 + o} 440 ${10 + o} L1400 ${-510 + o} L1400 1700 L-900 1700 Z`
const BANDAS = [0, 118, 236, 350, 458, 474].map((o, i) => ({ d: banda(o), clave: `b${i + 1}` }))
const reducido = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches

/**
 * Pantallas de acceso con la misma estructura que DeereMax, Madrigales y ELIXPIX:
 * logo al centro que sube a la esquina, ondas diagonales y hoja de vidrio (abajo en móvil,
 * flotando a la derecha en escritorio).
 */
export function AccesoOndas({ vista = "login", titulos, onVolver, children, etiqueta, encabezado, volverInicio = true }) {
  const { theme, toggleTheme } = useTheme()
  const [fase, setFase] = useState(() => (reducido() ? "lista" : "intro"))
  const [primera] = useState(() => {
    try {
      return sessionStorage.getItem(CLAVE_INTRO) !== "1"
    } catch {
      return true
    }
  })
  const raizRef = useRef(null)
  const hojaRef = useRef(null)

  useEffect(() => {
    if (reducido()) return
    try {
      sessionStorage.setItem(CLAVE_INTRO, "1")
    } catch {
      /* sin almacenamiento */
    }
    const [a, b] = primera ? [700, 1450] : [40, 420]
    const t1 = setTimeout(() => setFase("barrido"), a)
    const t2 = setTimeout(() => setFase("lista"), b)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [primera])

  useLayoutEffect(() => {
    const hoja = hojaRef.current
    if (!hoja) return
    const actualizar = () => {
      const raiz = raizRef.current
      if (!raiz) return
      raiz.style.setProperty("--dml-hoja-h", `${hoja.offsetHeight}px`)
      raiz.dataset.compacto = window.innerWidth < 1024 && hoja.offsetHeight > window.innerHeight - 250 ? "1" : "0"
    }
    actualizar()
    const ro = new ResizeObserver(actualizar)
    ro.observe(hoja)
    window.addEventListener("resize", actualizar)
    return () => {
      ro.disconnect()
      window.removeEventListener("resize", actualizar)
    }
  }, [])

  return (
    <main ref={raizRef} className="dml" data-fase={fase} data-vista={vista}>
      <div className="dml-ondas" aria-hidden="true">
        <svg viewBox="0 0 400 860" preserveAspectRatio="none">
          <rect x="-900" y="-40" width="1400" height="1800" style={{ fill: "var(--dml-b0)" }} />
          {BANDAS.map((b) => (
            <g className="dml-banda" key={b.clave}>
              <path className="dml-banda-interior" d={b.d} style={{ fill: `var(--dml-${b.clave})` }} />
            </g>
          ))}
        </svg>
        <div className="dml-brillo" />
      </div>

      <div className="dml-logo-fondo" aria-hidden="true">
        <img src={logoCoro} alt="" decoding="async" draggable={false} />
      </div>

      <div className="dml-marca">
        <MarcaVyC animar={primera} />
      </div>

      {onVolver ? (
        <button type="button" className="dml-pastilla dml-volver" onClick={onVolver} tabIndex={vista !== "login" ? 0 : -1}>
          <ArrowLeft size={16} aria-hidden="true" /> Volver
        </button>
      ) : null}
      {volverInicio && vista === "login" && (
        <Link to="/" className="dml-pastilla dml-volver dml-volver-inicio">
          <ArrowLeft size={16} aria-hidden="true" /> Inicio
        </Link>
      )}
      <div className="dml-tema">
        <button type="button" className="dml-pastilla" onClick={toggleTheme} aria-label={theme === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}>
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
        </button>
      </div>

      <div className="dml-hero">
        {Object.entries(titulos).map(([clave, t]) => (
          <div key={clave} className={`dml-titulo dml-titulo-${clave}`} aria-hidden={vista !== clave}>
            <h1>{t.titulo}</h1>
            {t.subtitulo && <p>{t.subtitulo}</p>}
          </div>
        ))}
      </div>

      <section ref={hojaRef} className="dml-hoja" aria-label={etiqueta}>
        <header className="dml-hoja-cabecera">
          <IsotipoVyC />
          <div>
            <h2>{encabezado?.titulo ?? etiqueta}</h2>
            {encabezado?.detalle && <p>{encabezado.detalle}</p>}
          </div>
        </header>
        {children}
      </section>

      <p className="dml-pie">© {new Date().getFullYear()} Coro Vive y Canta · Parroquia Nuestro Señor de Esquipulas · El Triunfo, Choluteca</p>
    </main>
  )
}
