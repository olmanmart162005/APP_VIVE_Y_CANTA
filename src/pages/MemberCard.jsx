import { useCallback, useEffect, useState, useRef } from "react"
import { useParams, useNavigate } from "react-router-dom"
import { ArrowLeft, Download, FileText, Loader2, Share, X } from "lucide-react"
import html2canvas from "html2canvas"
import jsPDF from "jspdf"
import { toast } from "react-hot-toast"

import { supabase } from "../lib/supabase"
import logo from "../assets/logo.png"
import signaturePadre from "../assets/firmaPadre.png"
import sealPastoral from "../assets/selloCorosIglesia.png"
import sealVYC from "../assets/selloVYC.jpg"

async function toBase64(url) {
  try {
    const res = await fetch(url, { mode: "cors", cache: "no-store" })
    if (!res.ok) return null
    const blob = await res.blob()
    // Si la respuesta no es una imagen (por ejemplo un error en JSON), no sirve: en iPhone sale un "?".
    if (!blob.type.startsWith("image/") || blob.type.includes("heic") || blob.type.includes("heif")) {
      return await convertirAJpeg(blob)
    }
    return await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

/** Convierte cualquier imagen que el navegador pueda leer a JPEG en base64 (null si no se puede). */
async function convertirAJpeg(blob) {
  try {
    const bmp = await createImageBitmap(blob)
    const c = document.createElement("canvas")
    c.width = bmp.width
    c.height = bmp.height
    c.getContext("2d").drawImage(bmp, 0, 0)
    return c.toDataURL("image/jpeg", 0.92)
  } catch {
    return null
  }
}

const esIOS = () =>
  typeof navigator !== "undefined" &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1))

const nombreArchivo = (nombre = "integrante", ext = "png") =>
  `Carnet ${nombre}`.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-zA-Z0-9 _-]/g, "").trim() + `.${ext}`

function MemberCard() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [member, setMember] = useState(null)
  const [fotoBase64, setFotoBase64] = useState(null)
  const [logoB64, setLogoB64] = useState(null)
  const [sealPastoralB64, setSealPastoralB64] = useState(null)
  const [sealVYCB64, setSealVYCB64] = useState(null)
  const [signatureB64, setSignatureB64] = useState(null)
  const [downloading, setDownloading] = useState(false)
  const [listo, setListo] = useState(false)
  const [archivoPng, setArchivoPng] = useState(null)
  const [vistaImagen, setVistaImagen] = useState(null)
  const [fotoRota, setFotoRota] = useState(false)

  const cardRef = useRef(null)

  const loadMember = async () => {
    try {
      const { data, error } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", id)
        .single()

      if (error) throw error
      if (data) {
        setMember(data)
        
        // Cargar fotos y recursos estáticos en base64 para evitar errores de CORS y fallas de render en html2canvas
        const fotoUrl = data.foto || data.foto_url
        if (fotoUrl) {
          const b64 = await toBase64(fotoUrl)
          setFotoBase64(b64)
        }
        
        const [logoData, sealPastoralData, sealVYCData, signatureData] = await Promise.all([
          toBase64(logo),
          toBase64(sealPastoral),
          toBase64(sealVYC),
          toBase64(signaturePadre)
        ])
        
        setLogoB64(logoData)
        setSealPastoralB64(sealPastoralData)
        setSealVYCB64(sealVYCData)
        setSignatureB64(signatureData)
        setListo(true)
      }
    } catch (err) {
      console.error(err)
      toast.error("Error al cargar la información para el carnet")
    }
  }

  useEffect(() => { loadMember() }, [])

  const carnetId = member
    ? (() => {
        const digits = String(member.id).replace(/[^0-9]/g, "")
        const num = digits ? String(parseInt(digits.slice(0, 8), 10) % 9000 + 1000) : "0001"
        return `CVC-${num}`
      })()
    : ""

  const fechaEmision = new Date().toLocaleDateString("es-HN", {
    day: "2-digit", month: "long", year: "numeric",
  })

  const captureCard = async () => {
    const originalNode = cardRef.current
    if (!originalNode) return null

    // Create off-screen container to isolate the card from responsive constraints
    const container = document.createElement("div")
    container.style.position = "absolute"
    container.style.top = "-9999px"
    container.style.left = "-9999px"
    container.style.width = "330px"
    container.style.overflow = "hidden"

    // Clone the card element
    const clone = originalNode.cloneNode(true)
    clone.style.width = "330px"
    clone.style.margin = "0"
    clone.style.padding = "0"
    clone.style.transform = "none"
    clone.style.boxShadow = "none"
    clone.style.borderRadius = "24px" // Keep rounded corners in the download

    container.appendChild(clone)
    document.body.appendChild(container)

    try {
      // Allow browser to render/paint the cloned node
      await new Promise((resolve) => setTimeout(resolve, 150))

      const canvas = await html2canvas(clone, {
        scale: 4, // High resolution for crisp print quality
        useCORS: true,
        allowTaint: true,
        backgroundColor: "#FFFDF6",
        logging: false,
        width: 330,
        height: clone.offsetHeight,
      })
      return canvas
    } finally {
      document.body.removeChild(container)
    }
  }

  const generarPng = useCallback(async () => {
    const canvas = await captureCard()
    if (!canvas) throw new Error("No se pudo capturar el carnet")
    const blob = await new Promise((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No se pudo crear la imagen"))), "image/png")
    )
    return new File([blob], nombreArchivo(member?.nombre_completo, "png"), { type: "image/png" })
  }, [member])

  // La imagen se prepara apenas carga el carnet: así el botón abre el menú de compartir de inmediato
  // (iPhone solo lo permite si se llama justo después del toque).
  useEffect(() => {
    if (!listo) return
    let vivo = true
    const t = setTimeout(async () => {
      try {
        const f = await generarPng()
        if (vivo) setArchivoPng(f)
      } catch (err) {
        console.warn("No se pudo preparar la imagen del carnet:", err)
      }
    }, 400)
    return () => {
      vivo = false
      clearTimeout(t)
    }
  }, [listo, generarPng])

  const descargarArchivo = (file) => {
    const url = URL.createObjectURL(file)
    const a = document.createElement("a")
    a.href = url
    a.download = file.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
  }

  /** Abre el menú de compartir del teléfono (Guardar imagen, WhatsApp, Facebook…); en computadora descarga el PNG. */
  const compartirImagen = async () => {
    setDownloading(true)
    try {
      const file = archivoPng || (await generarPng())
      if (!archivoPng) setArchivoPng(file)
      const puedeCompartir = typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })
      if (puedeCompartir) {
        try {
          await navigator.share({ files: [file], title: `Carnet de ${member.nombre_completo}` })
        } catch (err) {
          if (err?.name === "AbortError") return
          // El navegador no dejó abrir el menú (por ejemplo, tardó mucho en prepararse): mostrar la imagen.
          setVistaImagen(URL.createObjectURL(file))
        }
        return
      }
      if (esIOS()) {
        setVistaImagen(URL.createObjectURL(file))
        return
      }
      descargarArchivo(file)
      toast.success("Carnet descargado")
    } catch (err) {
      console.error(err)
      toast.error("No se pudo generar el carnet")
    } finally {
      setDownloading(false)
    }
  }

  const cerrarVista = () => {
    if (vistaImagen) URL.revokeObjectURL(vistaImagen)
    setVistaImagen(null)
  }

  const downloadPDF = async () => {
    setDownloading(true)
    const toastId = toast.loading("Generando carnet...")
    try {
      const canvas = await captureCard()
      if (!canvas) throw new Error("No se pudo capturar el carnet")
      
      const imgData = canvas.toDataURL("image/png")
      const widthMm = 55
      const heightMm = (canvas.height * widthMm) / canvas.width

      const pdf = new jsPDF({ 
        orientation: "portrait", 
        unit: "mm", 
        format: [widthMm, heightMm] 
      })
      pdf.addImage(imgData, "PNG", 0, 0, widthMm, heightMm)
      const pdfFile = new File([pdf.output("blob")], nombreArchivo(member.nombre_completo, "pdf"), { type: "application/pdf" })
      if (esIOS() && typeof navigator.canShare === "function" && navigator.canShare({ files: [pdfFile] })) {
        toast.dismiss(toastId)
        try {
          await navigator.share({ files: [pdfFile], title: `Carnet de ${member.nombre_completo}` })
        } catch (err) {
          if (err?.name !== "AbortError") descargarArchivo(pdfFile)
        }
        return
      }
      descargarArchivo(pdfFile)
      toast.success("Carnet descargado correctamente", { id: toastId })
    } catch (err) {
      console.error(err)
      toast.error("Fallo al descargar carnet", { id: toastId })
    } finally {
      setDownloading(false)
    }
  }

  if (!member)
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0E0C09]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-10 h-10 text-[#D4AF37] animate-spin" />
          <p className="text-[#D4AF37] font-medium text-xs tracking-widest uppercase">
            Cargando carnet…
          </p>
        </div>
      </div>
    )

  const fotoRemota = member.foto || member.foto_url
  const fotoSrc = fotoBase64 || fotoRemota
  const iniciales = (member.nombre_completo || "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join("")

  return (
    <div className="min-h-screen bg-[var(--bg-app)] pb-24 text-[var(--text-primary)] transition-colors duration-200">
      {/* Topbar */}
      <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--border-color)] bg-[var(--bg-card)]/95 backdrop-blur-md sticky top-0 z-45">
        <button onClick={() => navigate(-1)} className="p-2 rounded-full hover:bg-[var(--bg-muted)] transition text-[#D4AF37] cursor-pointer">
          <ArrowLeft size={20} />
        </button>
        <h1 className="title-professional title-gold-black font-bold tracking-[0.15em] text-sm uppercase">
          Carnet Oficial
        </h1>
        <div className="w-9" />
      </div>

      {/* Carnet */}
      <div className="flex justify-center mt-8 px-4">
        <div
          ref={cardRef}
          style={{
            width: "330px",
            minHeight: "510px",
            fontFamily: "'Palatino Linotype', Palatino, Georgia, serif",
            background: "#FFFDF6",
            position: "relative",
            overflow: "hidden",
            color: "#000000"
          }}
          className="carnet-vyc rounded-3xl shadow-2xl border-2 border-[#D4AF37]"
        >
          {/* Línea top */}
          <div style={{ height: "6px", background: "linear-gradient(90deg,#D4AF37,#F0D060,#B8860B)" }} />

          {/* Header dorado */}
          <div style={{
            background: "linear-gradient(135deg,#C8961A 0%,#E8C84A 50%,#B8780A 100%)",
            padding: "18px 20px",
            position: "relative",
            overflow: "hidden",
          }}>
            <div className="flex items-center gap-3 relative z-10">
              <img src={logoB64 || logo} alt="Logo" style={{ width: "54px", height: "54px", objectFit: "contain" }} />
              <div className="text-left">
                <p style={{ color: "#fff", fontWeight: 900, fontSize: "14px", lineHeight: 1.1, letterSpacing: "0.03em" }}>
                  Carnet Oficial
                </p>
                <p style={{ color: "rgba(255,255,255,0.9)", fontSize: "8px", fontWeight: 700, letterSpacing: "0.05em", textTransform: "uppercase", marginTop: "1px" }}>
                  Coro de Alabanza Vive y Canta
                </p>
              </div>
            </div>
          </div>

          {/* Foto */}
          <div style={{ display: "flex", justifyContent: "center", marginTop: "16px" }}>
            <div style={{
              width: "104px", height: "104px", borderRadius: "50%",
              border: "5px solid #D4AF37", overflow: "hidden",
              background: "#f0e8d0", boxShadow: "0 4px 20px rgba(180,140,0,0.3)",
              display: "flex", alignItems: "center", justifyContent: "center"
            }}>
              {fotoSrc && !fotoRota ? (
                <img src={fotoSrc} alt={member.nombre_completo} {...(fotoBase64 ? {} : { crossOrigin: "anonymous" })}
                  onError={() => setFotoRota(true)}
                  style={{ width: "100%", height: "100%", objectFit: "cover", aspectRatio: "1/1" }} />
              ) : (
                <span style={{ fontSize: "34px", fontWeight: 700, color: "#8B6300", letterSpacing: "0.02em" }}>{iniciales}</span>
              )}
            </div>
          </div>

          {/* Cuerpo */}
          <div style={{ padding: "14px 22px 0", textAlign: "center" }}>
            {/* Nombre */}
            <p style={{ fontWeight: 900, fontSize: "17px", color: "#8B6300",
                        lineHeight: 1.2, letterSpacing: "0.03em", marginBottom: "4px" }}>
              {member.nombre_completo}
            </p>

            {/* ID */}
            <p style={{ fontSize: "9px", color: "#B8860B", letterSpacing: "0.2em",
                        fontWeight: 600, marginBottom: "12px" }}>
              {carnetId}
            </p>

            {/* Divisor */}
            <div style={{ height: "1px", background: "linear-gradient(90deg,transparent,#D4AF37,transparent)", marginBottom: "10px" }} />

            {/* Texto oficial */}
            <p style={{ fontSize: "8px", color: "#6B5520", lineHeight: 1.6, marginBottom: "10px" }}>
              El portador de este carnet es miembro activo de la Pastoral de Coros de la{" "}
              <strong>Parroquia Nuestro Señor de Esquipulas.</strong>
            </p>

            {/* Datos */}
            <div style={{
              background: "linear-gradient(135deg,#FDF8EC,#F5EDD0)",
              border: "1px solid #E8D080", borderRadius: "12px",
              padding: "10px 14px", textAlign: "left", marginBottom: "10px",
            }}>
              {[
                ["Identidad", member.dni || "Pendiente"],
                ["Teléfono",  member.telefono || "Pendiente"],
                ["Emisión",   fechaEmision],
              ].map(([label, value]) => (
                <div key={label} style={{ display: "flex", justifyContent: "space-between", marginBottom: "4px" }}>
                  <span style={{ fontSize: "8px", color: "#9B7A30", fontWeight: 700 }}>{label}</span>
                  <span style={{ fontSize: "8px", color: "#4A3800", fontWeight: 600 }}>{value}</span>
                </div>
              ))}
            </div>

            {/* Versículo */}
            <p style={{ fontStyle: "italic", fontSize: "8px", color: "#9B7A30", lineHeight: 1.5, marginBottom: "4px" }}>
              "Canten al Señor un cántico nuevo, cante al Señor toda la tierra."
            </p>
            <p style={{ fontSize: "7px", color: "#B8860B", letterSpacing: "0.1em", fontWeight: 700, marginBottom: "10px" }}>
              — SALMO 96:1
            </p>

            {/* Divisor */}
            <div style={{ height: "1px", background: "linear-gradient(90deg,transparent,#D4AF37,transparent)", marginBottom: "10px" }} />

            {/* Sellos y firma */}
            <div style={{ display: "flex", justifyContent: "space-around", alignItems: "flex-end", marginBottom: "12px" }}>
              <div style={{ textAlign: "center" }}>
                <div style={{
                  width: "64px",
                  height: "64px",
                  borderRadius: "50%",
                  border: "2px solid #D4AF37",
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "#ffffff",
                  margin: "0 auto"
                }}>
                  <img src={sealPastoralB64 || sealPastoral} alt="Sello"
                    style={{ width: "52px", height: "52px", objectFit: "contain" }} />
                </div>
                <p style={{ fontSize: "6px", color: "#7A5C20", marginTop: "4px", lineHeight: 1.3 }}>
                  Sello Pastoral<br />de Coros
                </p>
              </div>

              <div style={{ textAlign: "center" }}>
                <img src={signatureB64 || signaturePadre} alt="Firma"
                  style={{ width: "72px", objectFit: "contain", marginBottom: "2px" }} />
                <div style={{ height: "1px", background: "#D4AF37", width: "72px", margin: "0 auto 3px" }} />
                <p style={{ fontSize: "6px", color: "#4A3800", fontWeight: 700 }}>
                  P. Florentino Hernández
                </p>
                <p style={{ fontSize: "6px", color: "#9B7A30" }}>Firma autorizada</p>
              </div>

              <div style={{ textAlign: "center" }}>
                <div style={{
                  width: "64px",
                  height: "64px",
                  borderRadius: "50%",
                  border: "2px solid #D4AF37",
                  overflow: "hidden",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  background: "#ffffff",
                  margin: "0 auto"
                }}>
                  <img src={sealVYCB64 || sealVYC} alt="Sello VYC"
                    style={{ width: "52px", height: "52px", objectFit: "contain" }} />
                </div>
                <p style={{ fontSize: "6px", color: "#7A5C20", marginTop: "4px", lineHeight: 1.3 }}>
                  Sello<br />del Coro
                </p>
              </div>
            </div>

            {/* Bendición */}
            <div style={{
              background: "linear-gradient(135deg,#FDF8EC,#F5EDD0)",
              border: "1px solid #E8D080", borderRadius: "10px",
              padding: "8px 12px", marginBottom: "16px",
            }}>
              <p style={{ fontSize: "7px", color: "#6B5520", fontStyle: "italic", lineHeight: 1.6 }}>
                "Que tu voz continúe alabando a Dios y llevando esperanza a través del canto."
              </p>
            </div>
          </div>

          {/* Línea bottom */}
          <div style={{ height: "6px", background: "linear-gradient(90deg,#B8780A,#E8C84A,#C8961A)" }} />
        </div>
      </div>

      {/* Botones */}
      <div className="flex flex-col gap-3 justify-center mt-8 px-6 max-w-sm mx-auto">
        <button onClick={compartirImagen} disabled={downloading || !listo}
          className="btn-primary w-full flex items-center justify-center gap-2">
          {downloading || !listo ? <Loader2 size={16} className="animate-spin" /> : esIOS() ? <Share size={16} /> : <Download size={16} />}
          {!listo ? "Preparando carnet…" : downloading ? "Generando…" : esIOS() ? "Guardar o compartir imagen" : "Descargar imagen"}
        </button>

        <button onClick={downloadPDF} disabled={downloading}
          className="btn-secondary w-full flex items-center justify-center gap-2">
          <FileText size={16} />
          {downloading ? "Generando…" : "Descargar PDF"}
        </button>
        {esIOS() && (
          <p className="text-center text-xs text-[var(--text-secondary)]">
            En el menú que se abre tocá <strong>Guardar imagen</strong> para tenerlo en Fotos, o elegí WhatsApp o Facebook.
          </p>
        )}
      </div>

      {vistaImagen && (
        <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center gap-4 bg-black/85 p-6 backdrop-blur-md" role="dialog" aria-modal="true" aria-label="Imagen del carnet">
          <button type="button" onClick={cerrarVista} aria-label="Cerrar"
            className="absolute right-4 top-[calc(env(safe-area-inset-top,0px)+16px)] grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white">
            <X size={20} />
          </button>
          <img src={vistaImagen} alt={`Carnet de ${member.nombre_completo}`} className="max-h-[72vh] w-auto rounded-2xl shadow-2xl" />
          <p className="max-w-xs text-center text-sm text-white/85">
            Mantené presionada la imagen y tocá <strong>Guardar en Fotos</strong>.
          </p>
        </div>
      )}
    </div>
  )
}

export default MemberCard