/** 1) Interruptor elástico: la perilla se estira al moverse y rebota al llegar. */
export default function Interruptor({ activo, onChange, disabled, etiqueta }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={activo}
      aria-label={etiqueta}
      disabled={disabled}
      onClick={() => onChange?.(!activo)}
      className={`fx-switch ${activo ? "on" : ""}`}
    >
      <span className="fx-switch-perilla" />
    </button>
  )
}
