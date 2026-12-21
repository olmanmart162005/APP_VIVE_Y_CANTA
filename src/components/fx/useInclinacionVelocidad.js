import { useEffect } from "react"

/**
 * 9) Inclinación por velocidad: según qué tan rápido se hace scroll, escribe --fx-sesgo (grados)
 * en el elemento raíz; el CSS lo usa para inclinar levemente tarjetas y cintas. Vuelve a 0 al parar.
 */
export default function useInclinacionVelocidad(raiz, max = 4) {
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return
    const el = raiz?.current ?? document.documentElement
    let ultimaY = window.scrollY
    let ultimaT = performance.now()
    let sesgo = 0
    let objetivo = 0
    let raf = 0
    const animar = () => {
      sesgo += (objetivo - sesgo) * 0.14
      objetivo *= 0.9
      el.style.setProperty("--fx-sesgo", `${sesgo.toFixed(3)}deg`)
      if (Math.abs(sesgo) > 0.01 || Math.abs(objetivo) > 0.01) raf = requestAnimationFrame(animar)
      else {
        el.style.setProperty("--fx-sesgo", "0deg")
        raf = 0
      }
    }
    const alMover = () => {
      const t = performance.now()
      const v = (window.scrollY - ultimaY) / Math.max(1, t - ultimaT)
      ultimaY = window.scrollY
      ultimaT = t
      objetivo = Math.max(-max, Math.min(max, v * 2.2))
      if (!raf) raf = requestAnimationFrame(animar)
    }
    window.addEventListener("scroll", alMover, { passive: true })
    return () => {
      window.removeEventListener("scroll", alMover)
      cancelAnimationFrame(raf)
      el.style.removeProperty("--fx-sesgo")
    }
  }, [raiz, max])
}
