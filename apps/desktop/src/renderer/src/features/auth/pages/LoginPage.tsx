import { useState } from 'react'
import { Eye, EyeOff, Gamepad2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function LoginPage({ onEnter }: { onEnter: () => void }): React.JSX.Element {
  const [visible, setVisible] = useState(false)
  return (
    <div className="grid min-h-screen md:grid-cols-[53%_47%]">
      <section className="flex items-center justify-center px-8 py-16">
        <div className="w-full max-w-md">
          <div className="mb-16 flex justify-center">
            <Gamepad2
              className="size-40 text-orange-500"
              strokeWidth={1}
              aria-label="Rafitas Games"
            />
          </div>
          <h1 className="mb-12 text-center text-4xl font-extrabold tracking-tight text-primary xl:text-5xl">
            RAFITA GAMES
          </h1>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              onEnter()
            }}
          >
            <label htmlFor="access-code" className="text-lg font-semibold text-foreground/80">
              Ingresa el código, para avanzar
            </label>
            <div className="mt-5 mb-12 flex border-b border-muted-foreground/60 focus-within:border-primary">
              <input
                id="access-code"
                aria-label="Código de acceso"
                type={visible ? 'text' : 'password'}
                placeholder="Password"
                autoComplete="off"
                className="h-12 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={visible ? 'Ocultar código' : 'Mostrar código'}
                onClick={() => setVisible(!visible)}
                className="self-center text-muted-foreground"
              >
                {visible ? <Eye /> : <EyeOff />}
              </Button>
            </div>
            <Button type="submit" className="h-14 w-full rounded-xl text-lg font-bold">
              Iniciar sesión
            </Button>
            <p className="mt-4 text-center text-xs text-muted-foreground">
              Acceso de demostración · sin autenticación
            </p>
          </form>
        </div>
      </section>
      <div
        aria-hidden="true"
        className="relative hidden overflow-hidden bg-[radial-gradient(ellipse_at_80%_20%,#1547b5,transparent_60%),linear-gradient(140deg,#080a12,#111643_65%,#050609)] md:flex md:items-center md:justify-center"
      >
        <div className="absolute top-[12%] right-[-15%] h-[42%] w-[85%] rotate-[-8deg] rounded-3xl border-8 border-blue-950 bg-blue-600/15 shadow-[0_0_90px_#123cfc55]" />
        <div className="relative h-[65vh] w-[40%] -skew-y-6 rounded-lg border border-white/10 bg-gradient-to-r from-[#111317] to-[#24272c] shadow-2xl">
          <div className="m-6 size-7 rounded-full border-2 border-blue-300 shadow-[0_0_20px_#146aff]" />
        </div>
        <Gamepad2
          className="absolute right-[8%] bottom-[10%] size-64 -rotate-12 text-[#868178] drop-shadow-2xl"
          strokeWidth={1.1}
        />
      </div>
    </div>
  )
}
