import { useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faEye, faEyeSlash } from '@fortawesome/free-solid-svg-icons'
import { Button } from '@/components/ui/button'
import logoRafita from "@/assets/logo.png";
import fondoLogin from "@/assets/portada.jpg";

export function LoginPage({ onEnter }: { onEnter: () => void }): React.JSX.Element {
  // Controla vista de contraseña
  const [visible, setVisible] = useState(false)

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
              onEnter()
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

            <Button type="submit" className="h-12 w-full rounded-xl text-sm font-bold">
              Iniciar sesión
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