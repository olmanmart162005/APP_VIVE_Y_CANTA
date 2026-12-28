import { jsPDF } from "jspdf"

/** PDF sencillo y legible con las letras de los cantos elegidos. */
export function descargarSeleccionPdf(cantos) {
  const pdf = new jsPDF({ unit: "mm", format: "letter" })
  const margen = 18
  const ancho = pdf.internal.pageSize.getWidth() - margen * 2
  const limite = pdf.internal.pageSize.getHeight() - margen
  let y = margen

  const escribir = (texto, { tamano = 11, negrita = false, alto = 5.4 } = {}) => {
    pdf.setFont("times", negrita ? "bold" : "normal")
    pdf.setFontSize(tamano)
    for (const linea of pdf.splitTextToSize(texto, ancho)) {
      if (y > limite) {
        pdf.addPage()
        y = margen
      }
      pdf.text(linea, margen, y)
      y += alto
    }
  }

  for (const canto of cantos) {
    if (y > limite - 30) {
      pdf.addPage()
      y = margen
    }
    escribir(`${canto.numero}. ${canto.titulo}`, { tamano: 14, negrita: true, alto: 7 })
    let negrita = false
    const lineas = String(canto.letra_markdown || canto.letra || "")
      .replace(/\r/g, "")
      .replace(/^# .*$/m, "")
      .trim()
      .split("\n")
    for (const linea of lineas) {
      const esCoro = negrita || linea.includes("**")
      if ((linea.split("**").length - 1) % 2) negrita = !negrita
      const limpia = linea.replaceAll("**", "")
      if (limpia.trim()) escribir(limpia, { negrita: esCoro })
      else y += 3
    }
    y += 8
  }

  pdf.save("Mis cantos.pdf")
}
