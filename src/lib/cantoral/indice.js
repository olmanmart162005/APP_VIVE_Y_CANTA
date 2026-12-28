import { supabase } from "../supabase"

const PAGINA = 500

export const normalizar = (texto = "") =>
  texto.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()

/** Lista de cantos sin letras, con el título listo para buscar sin tildes. */
export async function cargarIndice() {
  const todos = []
  for (let desde = 0; ; desde += PAGINA) {
    const { data, error } = await supabase
      .from("libro_cantos")
      .select("numero, titulo, categoria, tono")
      .order("numero")
      .range(desde, desde + PAGINA - 1)
    if (error) throw error
    todos.push(...data)
    if (data.length < PAGINA) break
  }
  return todos.map((c) => ({ ...c, indice: normalizar(c.titulo) }))
}

export function filtrarCantos(cantos, busqueda) {
  const q = normalizar(busqueda)
  if (!q) return cantos
  // "25" o "5, 12, 80": solo esos números exactos
  if (/^[\d\s,]+$/.test(q)) {
    const numeros = new Set(q.split(/[\s,]+/).filter(Boolean).map(Number))
    return cantos.filter((c) => numeros.has(c.numero))
  }
  const palabras = q.split(/\s+/)
  return cantos.filter((c) => palabras.every((p) => c.indice.includes(p)))
}
