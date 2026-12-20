import { useCallback, useEffect, useState } from "react"

export const VERSION_APP = typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "dev"
export const BUILD_APP = typeof __APP_BUILD__ !== "undefined" ? __APP_BUILD__ : "dev"

const INTERVALO_MS = 5 * 60_000

/** Consulta /version.json sin caché. En desarrollo no existe: devuelve null. */
async function leerVersionPublicada() {
  try {
    const r = await fetch(`/version.json?t=${Date.now()}`, { cache: "no-store" })
    if (!r.ok) return null
    const d = await r.json()
    return typeof d?.version === "string" && typeof d?.build === "string" ? { version: d.version, build: d.build } : null
  } catch {
    return null
  }
}

/**
 * Detecta si se publicó una compilación nueva (al abrir, al volver a la app y cada 5 min).
 * `actualizar` descarga el service worker nuevo y recarga con la versión nueva.
 */
export function useNuevaVersion() {
  const [nueva, setNueva] = useState(null)
  const [actualizando, setActualizando] = useState(false)

  useEffect(() => {
    let vivo = true
    const revisar = async () => {
      if (document.visibilityState === "hidden") return
      const info = await leerVersionPublicada()
      if (vivo && info && info.build !== BUILD_APP) setNueva(info)
    }
    revisar()
    const t = window.setInterval(revisar, INTERVALO_MS)
    const alVolver = () => document.visibilityState === "visible" && revisar()
    document.addEventListener("visibilitychange", alVolver)
    window.addEventListener("focus", alVolver)
    return () => {
      vivo = false
      window.clearInterval(t)
      document.removeEventListener("visibilitychange", alVolver)
      window.removeEventListener("focus", alVolver)
    }
  }, [])

  const actualizar = useCallback(async () => {
    setActualizando(true)
    try {
      const reg = await navigator.serviceWorker?.getRegistration()
      if (reg) {
        await reg.update()
        const pendiente = reg.installing ?? reg.waiting
        if (pendiente) {
          // El service worker nuevo toma el control solo (skipWaiting); se espera un máximo de 6 s.
          await new Promise((resolve) => {
            const fin = window.setTimeout(resolve, 6000)
            navigator.serviceWorker.addEventListener(
              "controllerchange",
              () => {
                window.clearTimeout(fin)
                resolve()
              },
              { once: true }
            )
            pendiente.postMessage?.({ type: "SKIP_WAITING" })
          })
        }
      }
    } catch {
      // sin service worker: basta con recargar
    }
    window.location.reload()
  }, [])

  return { nueva, actualizando, actualizar, descartar: () => setNueva(null) }
}
