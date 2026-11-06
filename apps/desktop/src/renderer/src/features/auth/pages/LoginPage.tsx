import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons'
import { Button } from '@/components/ui/button'
import logoRafita from "@/assets/logo.png";
import fondoLogin from "@/assets/portada.jpg";
import { mensajeError, pedir } from '@/lib/api'

export function LoginPage({ onEnter }: { onEnter: () => void }): React.JSX.Element {
  // Controla vista de contraseña
  const [visible, setVisible] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  const [validando, setValidando] = useState(false)

  // El escritorio es del Encargado: solo entra con la clave del Encargado.
  const entrar = async (): Promise<void> => {
    if (validando) return
    if (!codigo.trim()) return setError('Ingresa el código de acceso.')
    setValidando(true)
    setError('')
    try {
      const estado = await pedir<{ claveEncargadoConfigurada: boolean }>('/api/seguridad/claves')
      if (!estado.claveEncargadoConfigurada) {
        // Aún no hay clave: el dueño la registra desde la app móvil (Seguridad).
        onEnter()
        return
      }
      const valida = await pedir<boolean>('/api/seguridad/verificar', {
        method: 'POST',
        body: { rol: 'Encargado', clave: codigo.trim() }
      })
      if (valida) onEnter()
      else setError('Código incorrecto.')
    } catch (e) {
      setError(mensajeError(e, 'No se pudo validar el código.'))
    } finally {
      setValidando(false)
    }
  }

  return (
    <div className="grid min-h-screen md:grid-cols-[53%_47%]">
      {/* Lado izquierdo: logo, título y formulario */}
      <section className="flex items-center justify-center px-8 py-16">
        <div className="w-full max-w-md">
          {/* Logo del emblema */}
          <div className="mb-14 flex justify-center">
            <img
              src={logoRafita}
              alt="Rafita Games"
              className="w-60 max-w-full object-contain"
            />
          </div>

          <h1 className="mb-12 text-center text-4xl font-extrabold tracking-tight text-primary xl:text-5xl">
            RAFITA GAMES
          </h1>

          {/* Al enviar el formulario, entra a la aplicación */}
          <form
            onSubmit={(event) => {
              event.preventDefault()
              void entrar()
            }}
          >
            <label htmlFor="access-code" className="text-sm font-semibold text-foreground/80">
              Ingresa el código, para avanzar
            </label>

            {/* Campo de código con botón para mostrar/ocultar */}
            <div className="mt-5 mb-10 flex border-b border-muted-foreground/60 focus-within:border-primary">
              <input
                id="access-code"
                aria-label="Código de acceso"
                type={visible ? 'text' : 'password'}
                placeholder="Password"
                autoComplete="off"
                value={codigo}
                onChange={(e) => {
                  setCodigo(e.target.value)
                  setError('')
                }}
                className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={visible ? 'Ocultar código' : 'Mostrar código'}
                onClick={() => setVisible(!visible)}
                className="self-center text-muted-foreground"
              >
                <FontAwesomeIcon icon={visible ? faEyeSlash : faEye} />
              </Button>
            </div>

            {error && <p className="-mt-6 mb-6 text-sm text-red-500">{error}</p>}
            <Button type="submit" className="h-12 w-full rounded-xl text-sm font-bold">
              {validando ? 'Validando…' : 'Iniciar sesión'}
            </Button>
          </form>
        </div>
      </section>

      {/* foto de fondo */}
      <div aria-hidden="true" className="relative hidden overflow-hidden md:block">
        <img src={fondoLogin} alt="" className="absolute inset-0 size-full object-cover" />
      </div>
    </div>
  )
}