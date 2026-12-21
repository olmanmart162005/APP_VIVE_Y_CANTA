import { useEffect, useState } from "react"
import { supabase } from "./supabase"

/** Valores de respaldo de la landing (se usan mientras carga o si no hay conexión). */
export const LANDING_DEFAULTS = {
  telefono: "+504 9854-6476",
  whatsapp: "50498546476",
  mensaje_whatsapp: "¡Hola, Coro Vive y Canta! Me gustaría cotizar su participación en una celebración.",
  tiktok_url: "https://www.tiktok.com/@vive_y_canta",
  tiktok_usuario: "@vive_y_canta",
  facebook_url: "https://www.facebook.com/share/1Kbz4nqRho/",
  instagram_url: "",
  youtube_url: "",
  parroquia_nombre: "Parroquia Nuestro Señor de Esquipulas",
  ubicacion_texto: "El Triunfo, Choluteca, Honduras",
  mapa_busqueda: "42C4+MR4, El Triunfo, Choluteca, Honduras",
  mapa_url: "https://maps.google.com/?cid=1411453581992597446",
  hero_texto:
    "Voces e instrumentos en vivo para que tu celebración suene como se siente. Cantamos en El Triunfo y en toda la zona sur de Choluteca.",
  nosotros_parrafo1:
    "Somos el Coro de Alabanza Vive y Canta, de la Parroquia Nuestro Señor de Esquipulas, en El Triunfo, Choluteca. Ponemos nuestra voz al servicio de la liturgia y de la comunidad, para que cada celebración se viva con alegría y fe.",
  nosotros_parrafo2:
    "Ensayamos cada semana, preparamos el repertorio según el tiempo litúrgico y acompañamos las misas de la parroquia, los conciertos de alabanza y las fechas especiales de las familias que nos invitan.",
}

const CLAVE_CACHE = "vyc_landing_config"

const limpiar = (fila) => {
  const r = { ...LANDING_DEFAULTS }
  for (const k of Object.keys(LANDING_DEFAULTS)) {
    const v = fila?.[k]
    if (typeof v === "string" && (v.trim() || k.endsWith("_url"))) r[k] = v.trim()
  }
  return r
}

/** Lee los datos de la landing (con caché local para que no parpadee al abrir). */
export function useLandingConfig() {
  const [cfg, setCfg] = useState(() => {
    try {
      const c = JSON.parse(localStorage.getItem(CLAVE_CACHE) || "null")
      return c ? limpiar(c) : LANDING_DEFAULTS
    } catch {
      return LANDING_DEFAULTS
    }
  })
  useEffect(() => {
    let vivo = true
    supabase
      .from("landing_config")
      .select("*")
      .eq("id", 1)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!vivo || error || !data) return
        const limpio = limpiar(data)
        setCfg(limpio)
        try {
          localStorage.setItem(CLAVE_CACHE, JSON.stringify(limpio))
        } catch {
          /* sin almacenamiento */
        }
      })
    return () => {
      vivo = false
    }
  }, [])
  return cfg
}

/** Enlaces listos para usar a partir de los datos. */
export function enlacesLanding(cfg) {
  const digitos = String(cfg.whatsapp || "").replace(/\D/g, "")
  const telDigitos = String(cfg.telefono || "").replace(/[^\d+]/g, "")
  const wa = (texto) => `https://wa.me/${digitos}?text=${encodeURIComponent(texto)}`
  const busqueda = cfg.mapa_busqueda || cfg.parroquia_nombre
  return {
    telLink: `tel:${telDigitos}`,
    wa,
    waGeneral: wa(cfg.mensaje_whatsapp),
    mapaEmbed: `https://maps.google.com/maps?q=${encodeURIComponent(busqueda)}&z=16&hl=es&output=embed`,
    mapaRuta: `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(busqueda)}`,
    mapaAbrir: cfg.mapa_url || `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(busqueda)}`,
  }
}
