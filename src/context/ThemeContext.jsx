import { createContext, useCallback, useContext, useEffect, useState } from "react"
import { aplicarColor, guardarColor, leerColor } from "../lib/apariencia"

/**
 * Apariencia de la app: modo (claro / oscuro / automático) + color de acento.
 * `theme` es siempre el tema efectivo ("dark" | "light") para no romper los componentes existentes.
 */
const ThemeContext = createContext({
  theme: "dark",
  modo: "auto",
  color: "#D4AF37",
  toggleTheme: () => {},
  setTheme: () => {},
  setModo: () => {},
  previsualizar: () => {},
  guardarApariencia: () => {},
})

const sistemaOscuro = () => {
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches
  } catch {
    return true
  }
}

const leerModo = () => {
  try {
    const m = window.localStorage.getItem("vyc_modo")
    if (m === "dark" || m === "light" || m === "auto") return m
    const legado = window.localStorage.getItem("theme")
    if (legado === "dark" || legado === "light") return legado
  } catch {
    /* sin almacenamiento */
  }
  return "auto"
}

const resolver = (modo) => (modo === "auto" ? (sistemaOscuro() ? "dark" : "light") : modo)

function pintar(theme, color) {
  const root = document.documentElement
  root.setAttribute("data-theme", theme)
  root.classList.toggle("dark", theme === "dark")
  root.classList.toggle("light", theme !== "dark")
  root.style.colorScheme = theme
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute("content", theme === "dark" ? "#0d0b08" : "#f5f0e6")
  aplicarColor(color)
}

export function ThemeProvider({ children }) {
  const [modo, setModoEstado] = useState(leerModo)
  const [color, setColor] = useState(leerColor)
  const [theme, setThemeEstado] = useState(() => resolver(leerModo()))

  useEffect(() => {
    pintar(theme, color)
  }, [theme, color])

  // En automático sigue al sistema en vivo.
  useEffect(() => {
    if (modo !== "auto") return
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)")
    if (!mq) return
    const cambio = () => setThemeEstado(mq.matches ? "dark" : "light")
    mq.addEventListener?.("change", cambio)
    return () => mq.removeEventListener?.("change", cambio)
  }, [modo])

  const setModo = useCallback((m) => {
    setModoEstado(m)
    setThemeEstado(resolver(m))
    try {
      window.localStorage.setItem("vyc_modo", m)
      window.localStorage.setItem("theme", resolver(m))
    } catch {
      /* sin almacenamiento */
    }
  }, [])

  const setTheme = useCallback((t) => setModo(t), [setModo])
  const toggleTheme = useCallback(() => setModo(theme === "dark" ? "light" : "dark"), [setModo, theme])

  /** Vista previa sin guardar (Configuración → Apariencia). */
  const previsualizar = useCallback((m, c) => pintar(resolver(m), c), [])

  const guardarApariencia = useCallback(
    (m, c) => {
      guardarColor(c)
      setColor(c)
      setModo(m)
    },
    [setModo],
  )

  return (
    <ThemeContext.Provider value={{ theme, modo, color, toggleTheme, setTheme, setModo, previsualizar, guardarApariencia }}>
      {children}
    </ThemeContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useTheme = () => useContext(ThemeContext)
export default ThemeContext
