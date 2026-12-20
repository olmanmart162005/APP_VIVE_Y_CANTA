import { useEffect, useRef } from "react"
import { motion } from "framer-motion"
import { MarcaVyC } from "./acceso/MarcaVyC"
import "./acceso/acceso.css"

/**
 * Pantalla de carga: el logo entra en el centro, en la misma posición en la que
 * arranca la pantalla de acceso, así el paso al login es continuo.
 */
function SplashScreen({ onFinish, duration = 1300 }) {
  const fin = useRef(onFinish)
  useEffect(() => {
    fin.current = onFinish
  }, [onFinish])

  useEffect(() => {
    const reducido = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    const t = setTimeout(() => fin.current?.(), reducido ? 200 : duration)
    return () => clearTimeout(t)
  }, [duration])

  return (
    <motion.div className="dml-splash" role="status" aria-live="polite" exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
      <div className="dml-splash-marca">
        <MarcaVyC animar />
      </div>
      <p className="dml-splash-texto">Coro de Alabanza · Parroquia Esquipulas</p>
      <span className="sr-only">Cargando Vive y Canta…</span>
    </motion.div>
  )
}

export default SplashScreen
