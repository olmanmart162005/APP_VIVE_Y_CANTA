import { useEffect } from "react"

/**
 * 3) Botón magnético: los elementos con [data-magnetico] dentro de `raiz` siguen un poco al cursor.
 * Solo en dispositivos con mouse y sin "reducir movimiento".
 */
export default function useMagnetico(raiz) {
  useEffect(() => {
    const el = raiz?.current ?? document
    if (!window.matchMedia?.("(hover: hover) and (pointer: fine)").matches) return
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return
    const mover = (e) => {
      const b = e.target.closest?.("[data-magnetico]")
      el.querySelectorAll?.("[data-magnetico].fx-atraido").forEach((x) => {
        if (x !== b) {
          x.classList.remove("fx-atraido")
          x.style.transform = ""
        }
      })
      if (!b) return
      const r = b.getBoundingClientRect()
      const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2)
      const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2)
      const fuerza = Number(b.dataset.magnetico) || 10
      b.classList.add("fx-atraido")
      b.style.transform = `translate(${dx * fuerza}px, ${dy * fuerza * 0.7}px)`
    }
    const salir = () =>
      el.querySelectorAll?.("[data-magnetico].fx-atraido").forEach((x) => {
        x.classList.remove("fx-atraido")
        x.style.transform = ""
      })
    el.addEventListener("pointermove", mover)
    el.addEventListener("pointerleave", salir)
    return () => {
      el.removeEventListener("pointermove", mover)
      el.removeEventListener("pointerleave", salir)
    }
  }, [raiz])
}
