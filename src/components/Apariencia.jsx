import { useEffect, useMemo, useState } from "react"
import { VERSION_APP } from "../lib/version"
import { CalendarDays, Check, Home, Monitor, Moon, Music4, RotateCcw, Sun, Users } from "lucide-react"
import { toast } from "react-hot-toast"
import { useTheme } from "../context/ThemeContext"
import { COLOR_PREDETERMINADO, COLORES, construirTokens, esHex } from "../lib/apariencia"
import { IsotipoVyC } from "./acceso/MarcaVyC"

const MODOS = [
  { valor: "light", titulo: "Claro", icono: Sun },
  { valor: "dark", titulo: "Oscuro", icono: Moon },
  { valor: "auto", titulo: "Automático", icono: Monitor },
]

const sistemaOscuro = () => window.matchMedia?.("(prefers-color-scheme: dark)").matches

/** Configuración → Apariencia, igual que en REGA y DeereMax: modo, color, HEX y vista previa. */
export default function Apariencia() {
  const { modo, color, previsualizar, guardarApariencia } = useTheme()
  const [a, setA] = useState({ modo, color })
  const [hex, setHex] = useState(color)

  // Salir sin guardar deja la apariencia guardada.
  useEffect(() => () => previsualizar(modo, color), [modo, color, previsualizar])

  const sucio = a.modo !== modo || a.color.toUpperCase() !== color.toUpperCase()
  const enPreset = COLORES.some(([, c]) => c.toUpperCase() === a.color.toUpperCase())
  const oscuro = a.modo === "dark" || (a.modo === "auto" && sistemaOscuro())
  const tokens = useMemo(() => construirTokens(a.color), [a.color])

  const actualizar = (x) => {
    const n = { ...a, ...x }
    setA(n)
    if (x.color) setHex(x.color)
    previsualizar(n.modo, n.color)
  }
  const guardar = (n = a) => {
    guardarApariencia(n.modo, n.color)
    setA(n)
    setHex(n.color)
    toast.success("Apariencia guardada en este dispositivo")
  }
  const descartar = () => {
    setA({ modo, color })
    setHex(color)
    previsualizar(modo, color)
  }

  return (
    <div className="vyc-apariencia">
      <div className="card-premium p-5 sm:p-6">
        <h3 className="vyc-ap-h">Apariencia</h3>
        <p className="vyc-ap-sub">Solo cambia tu vista. Cada integrante guarda la suya en su dispositivo.</p>

        <fieldset className="vyc-ap-grupo">
          <legend>Modo</legend>
          <div role="radiogroup" aria-label="Modo de la interfaz" className="vyc-ap-modos">
            {MODOS.map(({ valor, titulo, icono: Icono }) => (
              <button key={valor} type="button" role="radio" aria-checked={a.modo === valor} className={`vyc-ap-modo ${a.modo === valor ? "activo" : ""}`} onClick={() => actualizar({ modo: valor })}>
                <Icono size={21} aria-hidden="true" />
                {titulo}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="vyc-ap-grupo">
          <legend>Color</legend>
          <div role="radiogroup" aria-label="Color de la interfaz" className="vyc-ap-colores">
            {COLORES.map(([nombre, c]) => {
              const activo = c.toUpperCase() === a.color.toUpperCase()
              return (
                <button key={c} type="button" role="radio" aria-checked={activo} className={`vyc-ap-color ${activo ? "activo" : ""}`} onClick={() => actualizar({ color: c })}>
                  <span className="vyc-ap-muestra" style={{ background: c }}>
                    {activo && <Check size={20} style={{ color: "#111" }} aria-hidden="true" />}
                  </span>
                  <span className="vyc-ap-nombre">{nombre}</span>
                </button>
              )
            })}
          </div>
        </fieldset>

        <div className="vyc-ap-grupo">
          <p className="vyc-ap-titulo">
            Color personalizado {!enPreset && <span className="vyc-ap-chip">En uso</span>}
          </p>
          <div className="vyc-ap-personalizado">
            <input type="color" aria-label="Elegir cualquier color" value={esHex(a.color) ? a.color : COLOR_PREDETERMINADO} onChange={(e) => actualizar({ color: e.target.value.toUpperCase() })} />
            <div className="vyc-ap-hex">
              <input
                className="input-premium"
                value={hex}
                maxLength={7}
                spellCheck={false}
                placeholder="#D4AF37"
                aria-label="Código HEX"
                aria-invalid={!esHex(hex) || undefined}
                onChange={(e) => {
                  let v = e.target.value.trim()
                  if (v && !v.startsWith("#")) v = "#" + v
                  setHex(v)
                  if (esHex(v)) actualizar({ color: v.toUpperCase() })
                }}
              />
              {hex && !esHex(hex) && <small className="text-red-500">Formato: #D4AF37</small>}
            </div>
          </div>
        </div>

        <div className="vyc-ap-acciones">
          <button type="button" className="btn-primary" onClick={() => guardar()} disabled={!sucio}>Guardar preferencias</button>
          {sucio && <button type="button" className="btn-secondary" onClick={descartar}>Descartar</button>}
          <button type="button" className="btn-secondary vyc-ap-restablecer" onClick={() => guardar({ modo: "auto", color: COLOR_PREDETERMINADO })}>
            <RotateCcw size={15} aria-hidden="true" /> Restablecer
          </button>
        </div>
      </div>

      <div className="vyc-ap-lateral">
        <div className="card-premium p-5">
          <h3 className="vyc-ap-h vyc-ap-h-sm">Vista previa {sucio && <small>· sin guardar</small>}</h3>
          <div className={`vyc-ap-preview ${oscuro ? "oscuro" : ""}`} style={tokens} aria-hidden="true">
            <div className="vyc-ap-preview-menu">
              <div className="vyc-ap-preview-marca"><IsotipoVyC /> <b>Vive y Canta</b></div>
              {[["Inicio", Home], ["Cantos", Music4], ["Actividades", CalendarDays], ["Integrantes", Users]].map(([t, I], i) => (
                <div key={t} className={`vyc-ap-preview-item ${i === 1 ? "activo" : ""}`}><I size={13} />{t}</div>
              ))}
            </div>
            <div className="vyc-ap-preview-cuerpo">
              <div className="vyc-ap-preview-cabecera">Próximo ensayo · Sábado 4:00 p. m.</div>
              <div className="vyc-ap-preview-kpi">
                <small>Integrantes activos</small>
                <strong>28</strong>
              </div>
              <div className="vyc-ap-preview-botones"><span className="primario">Guardar</span><span className="secundario">Cancelar</span></div>
              <div className="vyc-ap-preview-chips"><span>Misa</span><span>Concierto</span></div>
            </div>
          </div>
        </div>
        <div className="card-premium p-5 vyc-ap-nota">
          <IsotipoVyC />
          <p>Los carnets digitales y los PDF siempre salen con el dorado oficial del coro, sin importar el color que elijas.</p>
        </div>
        <p className="text-center text-xs text-[var(--text-muted)] tabular-nums">Coro Vive y Canta · Versión {VERSION_APP}</p>
      </div>
    </div>
  )
}
