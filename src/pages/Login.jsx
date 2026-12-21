import { useState, useEffect } from "react"
import BotonProgreso from "../components/fx/BotonProgreso"
import { useNavigate } from "react-router-dom"
import { Lock, User, Eye, EyeOff } from "lucide-react"
import { toast } from "react-hot-toast"

import { supabase } from "../lib/supabase"
import { AccesoOndas } from "../components/acceso/AccesoOndas"

function Login({ user }) {
  const [usuario, setUsuario] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [rememberLogin, setRememberLogin] = useState(true)
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    if (user && user.profileLoaded) {
      if (user.debe_cambiar_password !== false) {
        navigate("/actualizar-password", { replace: true })
      } else {
        navigate("/dashboard", { replace: true })
      }
    }
  }, [user, navigate])

  // Cargar usuario guardado previamente si la opción de recordar estaba activa
  useEffect(() => {
    try {
      const savedUser = localStorage.getItem("vyc_saved_usuario")
      const savedRemember = localStorage.getItem("vyc_remember_login")
      if (savedRemember !== null) {
        setRememberLogin(savedRemember === "true")
      }
      if (savedUser && savedRemember !== "false") {
        setUsuario(savedUser)
      }
    } catch (e) {
      console.warn("No se pudo leer localStorage:", e)
    }
  }, [])

  const handleLogin = async (e) => {
    e.preventDefault()
    if (!usuario.trim() || !password) {
      toast.error("Por favor completa tu usuario y contraseña")
      return
    }

    const cleanUser = usuario.trim().toLowerCase()
    const email = cleanUser.includes("@") ? cleanUser : `${cleanUser}@viveycanta.app`

    try {
      setLoading(true)

      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error("TIMEOUT")), 35000)
      )

      const { data, error } = await Promise.race([
        supabase.auth.signInWithPassword({ email, password }),
        timeoutPromise,
      ])

      if (error) {
        console.error("[LOGIN] Error retornado por Supabase:", error)
        toast.error("Usuario o contraseña incorrectos")
        return
      }

      // Guardar usuario en localStorage sólo si el usuario lo autorizó (sin guardar contraseña)
      try {
        if (rememberLogin) {
          localStorage.setItem("vyc_saved_usuario", cleanUser)
          localStorage.setItem("vyc_remember_login", "true")
        } else {
          localStorage.removeItem("vyc_saved_usuario")
          localStorage.setItem("vyc_remember_login", "false")
        }
      } catch (storageErr) {
        console.warn("No se pudo persistir en localStorage:", storageErr)
      }

      // Verificar el estado de la cuenta y si tiene pendiente el cambio obligatorio de contraseña
      const { data: profileData } = await supabase
        .from("profiles")
        .select("id, usuario, nombre_completo, role, estado, debe_cambiar_password")
        .eq("id", data.user.id)
        .maybeSingle()

      if (profileData?.estado === "retirado") {
        await supabase.auth.signOut()
        toast.error("Esta cuenta se encuentra desactivada. Consulta con la administración del coro.")
        return
      }

      if (!profileData || profileData.debe_cambiar_password !== false) {
        toast("Por seguridad, establece tu contraseña personal para continuar.", { icon: "🔐" })
        navigate("/actualizar-password", { replace: true })
        return
      }

      toast.success("¡Bienvenido al sistema!")
      navigate("/dashboard", { replace: true })
    } catch (err) {
      console.error("[LOGIN] Error en autenticación:", err)
      if (err.message === "TIMEOUT") {
        toast.error("Tiempo de espera agotado. Por favor verifica tu conexión a internet.")
      } else {
        toast.error("Error al conectar con el servidor. Inténtalo de nuevo.")
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <AccesoOndas
      etiqueta="Administración"
      encabezado={{ titulo: "Iniciar sesión", detalle: "Acceso para integrantes y administración del coro." }}
      titulos={{ login: { titulo: <>Bienvenido<br />de nuevo</>, subtitulo: "Plataforma del Coro de Alabanza Vive y Canta." } }}
    >
      <form className="login-form dml-panel" onSubmit={handleLogin}>
        <div className="dml-campo">
          <label htmlFor="vyc-usuario" className="dml-etiqueta">Usuario</label>
          <div className="dml-input-caja">
            <User size={18} aria-hidden="true" />
            <input
              id="vyc-usuario"
              className="dml-input"
              type="text"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              placeholder="tu.usuario"
              maxLength={80}
              required
            />
          </div>
        </div>

        <div className="dml-campo">
          <label htmlFor="vyc-clave" className="dml-etiqueta">Contraseña</label>
          <div className="dml-input-caja">
            <Lock size={18} aria-hidden="true" />
            <input
              id="vyc-clave"
              className="dml-input"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="••••••••"
              maxLength={128}
              required
            />
            <button
              type="button"
              className="dml-ojo"
              onClick={() => setShowPassword((v) => !v)}
              aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
              aria-pressed={showPassword}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <div className="dml-fila">
          <label className="dml-check">
            <input type="checkbox" checked={rememberLogin} onChange={(e) => setRememberLogin(e.target.checked)} />
            <span>Recordar mi usuario</span>
          </label>
        </div>

        <div className="dml-alerta" aria-live="polite" />

        <BotonProgreso type="submit" disabled={loading} estado={loading ? "cargando" : "listo"} className="dml-boton login-submit" aria-label={loading ? "Verificando" : "Iniciar sesión"}>
          Iniciar sesión
        </BotonProgreso>
        <p className="dml-ayuda dml-ayuda-pie">¿Olvidaste tu contraseña? Pídele a la administración del coro que la restablezca.</p>
      </form>
    </AccesoOndas>
  )
}

export default Login
