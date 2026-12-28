import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useSearchParams } from "react-router-dom"
import { AArrowDown, AArrowUp, ArrowLeft, Bookmark, BookmarkCheck, ChevronRight, Download, Loader2, Search } from "lucide-react"
import { toast } from "react-hot-toast"
import { supabase } from "../lib/supabase"
import { cargarIndice, filtrarCantos } from "../lib/cantoral/indice"
import cantoralDocx from "../../CANTORAL LITÚRGICO.docx?url"

function Letra({ markdown, tamano }) {
  // Los "**" abren y cierran el coro, que suele ocupar varias líneas
  let negrita = false
  const estrofas = markdown
    .replace(/\r/g, "")
    .replace(/^# .*$/m, "")
    .trim()
    .split(/\n\s*\n/)
    .filter(Boolean)
    .map((estrofa) =>
      estrofa.split("\n").map((linea) =>
        linea.split("**").map((texto, k) => {
          if (k > 0) negrita = !negrita
          return { texto, negrita }
        })
      )
    )

  if (estrofas.length === 0) return <p className="text-[var(--text-muted)]">Este canto todavía no tiene letra.</p>

  return (
    <div className="break-words leading-relaxed text-[var(--text-primary)]" style={{ fontSize: tamano }}>
      {estrofas.map((lineas, i) =>
        lineas.length === 1 && lineas[0].map((p) => p.texto).join("").trim() === "---" ? (
          <hr key={i} className="my-5 border-[var(--border-color)]" />
        ) : (
          <p key={i} className="mb-5">
            {lineas.map((partes, j) => (
              <span key={j} className="block">
                {partes.map((p, k) => (
                  <span key={k} style={{ fontWeight: p.negrita ? 700 : 400 }}>{p.texto}</span>
                ))}
              </span>
            ))}
          </p>
        )
      )}
    </div>
  )
}

function Cantoral() {
  const [cantos, setCantos] = useState([])
  const [estado, setEstado] = useState("cargando")
  const [busqueda, setBusqueda] = useState("")
  const [letra, setLetra] = useState({ numero: null, texto: "", error: false })
  const [tamano, setTamano] = useState(18)
  const [seleccion, setSeleccion] = useState(() => new Set())
  const [soloMios, setSoloMios] = useState(false)
  const [generando, setGenerando] = useState(false)
  const [params, setParams] = useSearchParams()
  const inicio = useRef(null)

  const numeroAbierto = Number(params.get("canto")) || null
  const abierto = cantos.find((c) => c.numero === numeroAbierto)

  // Índice completo sin letras, para que cargue rápido en el celular
  const cargar = useCallback(async () => {
    setEstado("cargando")
    try {
      setCantos(await cargarIndice())
      setEstado("listo")
    } catch (error) {
      console.error(error)
      setEstado("error")
    }
  }, [])

  // La selección es personal: las reglas de la base solo devuelven la propia
  useEffect(() => {
    supabase
      .from("cantoral_seleccion")
      .select("numero")
      .then(({ data, error }) => {
        if (error) return toast.error("No se pudo cargar tu selección")
        setSeleccion(new Set(data.map((f) => f.numero)))
      })
  }, [])

  const alternar = async (numero) => {
    const estaba = seleccion.has(numero)
    const marcar = (poner) =>
      setSeleccion((previa) => {
        const nueva = new Set(previa)
        if (poner) nueva.add(numero)
        else nueva.delete(numero)
        return nueva
      })
    marcar(!estaba)
    const tabla = supabase.from("cantoral_seleccion")
    const { error } = estaba ? await tabla.delete().eq("numero", numero) : await tabla.insert({ numero })
    if (error) {
      marcar(estaba)
      toast.error("No se pudo guardar tu selección")
    }
  }

  const descargarMios = async () => {
    setGenerando(true)
    try {
      const { data, error } = await supabase
        .from("libro_cantos")
        .select("numero, titulo, letra, letra_markdown")
        .in("numero", [...seleccion])
        .order("numero")
      if (error) throw error
      const { descargarSeleccionPdf } = await import("../lib/cantoral/seleccionPdf")
      descargarSeleccionPdf(data)
    } catch (error) {
      console.error(error)
      toast.error("No se pudo generar el PDF")
    } finally {
      setGenerando(false)
    }
  }

  useEffect(() => {
    cargar()
  }, [cargar])

  // La letra se pide solo al abrir un canto
  useEffect(() => {
    if (!numeroAbierto) return
    let vigente = true
    inicio.current?.scrollIntoView()
    setLetra({ numero: null, texto: "", error: false })
    supabase
      .from("libro_cantos")
      .select("letra, letra_markdown")
      .eq("numero", numeroAbierto)
      .single()
      .then(({ data, error }) => {
        if (!vigente) return
        setLetra({ numero: numeroAbierto, texto: data?.letra_markdown || data?.letra || "", error: Boolean(error) })
      })
    return () => {
      vigente = false
    }
  }, [numeroAbierto])

  const visibles = useMemo(
    () => filtrarCantos(soloMios ? cantos.filter((c) => seleccion.has(c.numero)) : cantos, busqueda),
    [cantos, busqueda, soloMios, seleccion]
  )

  return (
    <div ref={inicio} className="scroll-mt-24 min-h-screen bg-[var(--bg-app)] p-4 md:p-8 pb-32 text-[var(--text-primary)]">
      {abierto ? (
        <article className="mx-auto max-w-2xl">
          <div className="flex items-center justify-between gap-2">
            <button type="button" className="btn-secondary inline-flex items-center gap-2 cursor-pointer" onClick={() => setParams({})}>
              <ArrowLeft size={18} aria-hidden="true" /> Volver
            </button>
            <div className="flex gap-2">
              <button type="button" className="btn-secondary cursor-pointer" aria-pressed={seleccion.has(abierto.numero)}
                aria-label={seleccion.has(abierto.numero) ? "Quitar de mis cantos" : "Guardar en mis cantos"}
                onClick={() => alternar(abierto.numero)}>
                {seleccion.has(abierto.numero) ? <BookmarkCheck size={20} className="text-gold" /> : <Bookmark size={20} />}
              </button>
              <button type="button" className="btn-secondary cursor-pointer" aria-label="Letra más pequeña"
                onClick={() => setTamano((t) => Math.max(14, t - 2))}>
                <AArrowDown size={20} aria-hidden="true" />
              </button>
              <button type="button" className="btn-secondary cursor-pointer" aria-label="Letra más grande"
                onClick={() => setTamano((t) => Math.min(30, t + 2))}>
                <AArrowUp size={20} aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="card-premium mt-4 p-5 sm:p-8">
            <p className="title-professional text-5xl font-bold text-gold">{abierto.numero}</p>
            <h1 className="title-professional mt-1 text-2xl font-bold">{abierto.titulo}</h1>
            {abierto.tono && <p className="mt-1 text-sm text-[var(--text-secondary)]">Tono: {abierto.tono}</p>}
            <div className="mt-6">
              {letra.numero !== abierto.numero ? (
                <Loader2 className="animate-spin text-gold" size={24} aria-label="Cargando letra" />
              ) : letra.error ? (
                <p className="text-[var(--text-secondary)]">No se pudo cargar la letra. Volvé e intentá otra vez.</p>
              ) : (
                <Letra markdown={letra.texto} tamano={tamano} />
              )}
            </div>
          </div>
        </article>
      ) : (
        <div className="mx-auto max-w-3xl">
          <div className="page-header-gold rounded-3xl px-5 py-5">
            <h1 className="title-professional title-gold-black text-3xl tracking-tight">Cantoral</h1>
            <p className="header-text-secondary text-sm mt-0.5">Buscá un canto por nombre o número</p>
          </div>

          <a href={cantoralDocx} download="Cantoral Liturgico.docx" className="btn-secondary mt-4 inline-flex w-full items-center justify-center gap-2 sm:w-auto">
            <Download size={18} aria-hidden="true" /> Descargar cantoral completo (Word)
          </a>

          <div className="mt-4 flex gap-2">
            {[[false, "Todos"], [true, `Mis cantos (${seleccion.size})`]].map(([valor, texto]) => (
              <button key={texto} type="button" aria-pressed={soloMios === valor} onClick={() => setSoloMios(valor)}
                className={`${soloMios === valor ? "btn-primary" : "btn-secondary"} flex-1 cursor-pointer`}>
                {texto}
              </button>
            ))}
          </div>

          {soloMios && seleccion.size > 0 && (
            <button type="button" className="btn-secondary mt-3 inline-flex w-full items-center justify-center gap-2 cursor-pointer" onClick={descargarMios} disabled={generando}>
              {generando ? <Loader2 size={18} className="animate-spin" /> : <Download size={18} />} Descargar mis cantos (PDF)
            </button>
          )}

          {/* Fija debajo de la barra superior mientras se baja por la lista */}
          <div className="sticky z-30 -mx-2 mt-2 bg-[var(--bg-app)] px-2 py-2" style={{ top: "calc(65px + env(safe-area-inset-top, 0px))" }}>
          <label className="relative block">
            <Search size={18} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              placeholder="Nombre o número (ej. 5, 12, 80)"
              aria-label="Buscar canto por nombre o número"
              style={{ paddingLeft: 44 }}
              className="input-premium w-full border border-[var(--border-color)] py-3 pl-11 pr-4 text-base text-[var(--text-primary)] outline-none"
            />
          </label>
          </div>

          {estado === "cargando" && (
            <div className="flex justify-center py-10">
              <Loader2 className="animate-spin text-gold" size={26} aria-label="Cargando cantoral" />
            </div>
          )}
          {estado === "error" && (
            <div className="mt-6 space-y-3">
              <p>No se pudo cargar el cantoral. Revisá tu conexión.</p>
              <button type="button" className="btn-secondary cursor-pointer" onClick={cargar}>Reintentar</button>
            </div>
          )}

          {estado === "listo" && (
            <>
              <p className="my-3 text-sm text-[var(--text-secondary)]" aria-live="polite">
                {visibles.length} de {cantos.length} cantos
              </p>
              {visibles.length === 0 ? (
                <p>
                  {soloMios && seleccion.size === 0
                    ? "Todavía no has guardado cantos. En Todos, tocá el marcador de los que querás."
                    : "No hay cantos con esa búsqueda. Probá con otra palabra o número."}
                </p>
              ) : (
                <ul className="card-premium overflow-hidden divide-y divide-[var(--border-color)]">
                  {visibles.map((c) => (
                    <li key={c.numero} className="flex items-center" style={{ contentVisibility: "auto", containIntrinsicSize: "auto 68px" }}>
                      <button
                        type="button"
                        onClick={() => setParams({ canto: c.numero })}
                        className="flex min-h-[68px] min-w-0 flex-1 items-center gap-4 px-4 py-3 text-left cursor-pointer hover:bg-[var(--bg-muted)] focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2"
                      >
                        <span className="title-professional w-12 shrink-0 text-right text-xl font-bold tabular-nums text-gold">{c.numero}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold">{c.titulo}</span>
                          {c.categoria && <span className="block text-sm text-[var(--text-secondary)]">{c.categoria}</span>}
                        </span>
                        <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-[var(--text-muted)]" />
                      </button>
                      <button type="button" onClick={() => alternar(c.numero)} aria-pressed={seleccion.has(c.numero)}
                        aria-label={`${seleccion.has(c.numero) ? "Quitar de" : "Guardar en"} mis cantos: ${c.numero}`}
                        className="mr-2 grid h-11 w-11 shrink-0 place-items-center rounded-xl cursor-pointer hover:bg-[var(--bg-muted)]">
                        {seleccion.has(c.numero) ? <BookmarkCheck size={20} className="text-gold" /> : <Bookmark size={20} className="text-[var(--text-muted)]" />}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}

export default Cantoral
