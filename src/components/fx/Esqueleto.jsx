/** 5) Esqueleto que revela: tarjetas con brillo mientras carga; el contenido entra con un barrido. */
export function TarjetasEsqueleto({ cantidad = 4, className = "grid grid-cols-1 md:grid-cols-2 gap-4" }) {
  return (
    <div className={className} aria-busy="true" aria-label="Cargando">
      {Array.from({ length: cantidad }, (_, i) => (
        <div key={i} className="fx-esq-tarjeta" style={{ "--i": i }}>
          <div className="flex items-center gap-3">
            <span className="fx-esq fx-esq-circulo" />
            <div className="flex-1 space-y-2">
              <span className="fx-esq fx-esq-linea" style={{ width: "62%" }} />
              <span className="fx-esq fx-esq-linea fina" style={{ width: "38%" }} />
            </div>
          </div>
          <span className="fx-esq fx-esq-linea" style={{ width: "92%", marginTop: 18 }} />
          <span className="fx-esq fx-esq-linea" style={{ width: "74%" }} />
        </div>
      ))}
    </div>
  )
}

export function Revelar({ children, className = "" }) {
  return <div className={`fx-revelar ${className}`}>{children}</div>
}
