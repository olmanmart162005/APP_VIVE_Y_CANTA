/**
 * Color de acento de la app (misma lógica que la Apariencia de REGA y DeereMax).
 * Desde un HEX se derivan en OKLCH los tonos dorados del sistema (--gold, --gold-soft,
 * --gold-dark y --gold-rgb para Tailwind). El acento se mantiene lo bastante claro para que
 * el texto negro de los botones siga siendo legible (contraste AA).
 * Los carnets y PDF conservan siempre el dorado oficial.
 */
export const COLOR_PREDETERMINADO = "#D4AF37"
export const COLORES = [
  ["Dorado", COLOR_PREDETERMINADO],
  ["Champán", "#E3C77D"],
  ["Bronce", "#C08A3E"],
  ["Plata", "#B8BDC6"],
  ["Azul mariano", "#4A7FD4"],
  ["Celeste", "#4CB8E6"],
  ["Verde litúrgico", "#3FA45B"],
  ["Morado", "#9B6BD8"],
  ["Vino", "#C2475E"],
  ["Rosa", "#E07AA6"],
  ["Naranja", "#E8893A"],
  ["Turquesa", "#2BB3A4"],
]

const CLAVE = "vyc_color_acento"
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
const gam = (v) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
const rgbLineal = (hex) => [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255))
export const esHex = (v) => /^#[0-9a-f]{6}$/i.test(v || "")

function aLch(hex) {
  const [r, g, b] = rgbLineal(hex)
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, Math.hypot(A, B), ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360]
}

function deLch([L, C, H]) {
  L = Math.min(1, Math.max(0, L))
  for (let c = Math.max(0, C); ; c -= 0.004) {
    const a = Math.max(0, c) * Math.cos((H * Math.PI) / 180)
    const b = Math.max(0, c) * Math.sin((H * Math.PI) / 180)
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
    const out = [
      4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
      -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
      -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ]
    if (c <= 0 || out.every((v) => v >= -0.0005 && v <= 1.0005)) {
      return "#" + out.map((v) => Math.round(gam(Math.min(1, Math.max(0, v))) * 255).toString(16).padStart(2, "0")).join("")
    }
  }
}

export function contraste(a, b) {
  const y = (h) => {
    const [r, g, bl] = rgbLineal(h)
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl
  }
  const [p, q] = [y(a), y(b)].sort((m, n) => n - m)
  return (p + 0.05) / (q + 0.05)
}

const rgbTexto = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(" ")

/** Tokens de acento para un color. */
export function construirTokens(color) {
  const base = esHex(color) ? color : COLOR_PREDETERMINADO
  const [l, c, h] = aLch(base)
  // Aclara hasta que el texto negro carbón (#111) sobre el acento tenga contraste AA.
  let L = l
  let gold = base
  while (contraste(gold, "#111111") < 7 && L < 0.92) {
    L += 0.01
    gold = deLch([L, c, h])
  }
  return {
    "--gold": gold,
    "--gold-rgb": rgbTexto(gold),
    "--gold-soft": deLch([Math.max(L - 0.06, 0.3), c * 0.7, h]),
    "--gold-dark": deLch([Math.max(L - 0.2, 0.3), c, h]),
    "--header-gold-from": gold,
    "--header-gold-to": deLch([Math.max(L - 0.12, 0.3), c, h]),
    "--brillo-acento": `rgba(${rgbTexto(gold).replaceAll(" ", ", ")}, 0.22)`,
  }
}

const NOMBRES = Object.keys(construirTokens(COLOR_PREDETERMINADO))

export function leerColor() {
  try {
    const v = localStorage.getItem(CLAVE)
    return esHex(v) ? v.toUpperCase() : COLOR_PREDETERMINADO
  } catch {
    return COLOR_PREDETERMINADO
  }
}

export function aplicarColor(color) {
  const root = document.documentElement
  if (!esHex(color) || color.toUpperCase() === COLOR_PREDETERMINADO) {
    for (const k of NOMBRES) root.style.removeProperty(k)
    return
  }
  for (const [k, v] of Object.entries(construirTokens(color))) root.style.setProperty(k, v)
}

export function guardarColor(color) {
  try {
    if (color.toUpperCase() === COLOR_PREDETERMINADO) localStorage.removeItem(CLAVE)
    else localStorage.setItem(CLAVE, color.toUpperCase())
  } catch {
    /* almacenamiento no disponible */
  }
}
