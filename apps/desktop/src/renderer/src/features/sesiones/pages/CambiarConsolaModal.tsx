import { useEffect, useState } from 'react'
import { DemoButton } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'

type Serie = 'S' | 'X'
export type ConsolaDestino = { nombre: string; serie: Serie }


// Permitido: S→S, X→X, X→S. Nunca S→X.
const esCompatible = (actual: Serie, destino: Serie): boolean =>
  !(actual === 'S' && destino === 'X')

export function CambiarConsolaModal({
  actual,
  serieActual,
  disponibles,
  onConfirmar,
  onCancelar
}: {
  actual: string
  serieActual: Serie
  disponibles: ConsolaDestino[]
  onConfirmar: (destino: ConsolaDestino) => void
  onCancelar: () => void
}): React.JSX.Element {
  const [seleccion, setSeleccion] = useState<ConsolaDestino | null>(null)

  useEffect(() => {
    const alPresionar = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') onCancelar()
    }
    window.addEventListener('keydown', alPresionar)
    return () => window.removeEventListener('keydown', alPresionar)
  }, [onCancelar])

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6"
      onClick={onCancelar}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="titulo-cambio"
        className="w-full max-w-5xl rounded-2xl border border-border bg-background p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="titulo-cambio" className="text-2xl font-bold">
          Cambiar consola
        </h2>
        <p className="text-xs text-muted-foreground">
          Selecciona una consola de destino compatible
        </p>
        <hr className="my-3 border-border" />

        <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3">
          <span className="rounded-lg border border-emerald-500/60 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-500">
            Tiempo preservado
          </span>
          <p className="font-semibold">
            Sesión actual: {actual} · Series {serieActual}
          </p>
        </div>

        <p className="my-3 text-xs text-muted-foreground">Consolas disponibles</p>

        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          {disponibles.map((c) => {
            const compatible = esCompatible(serieActual, c.serie)
            const elegida = seleccion?.nombre === c.nombre
            return (
              <button
                key={c.nombre}
                type="button"
                disabled={!compatible}
                onClick={() => setSeleccion(c)}
                className={cn(
                  'flex h-36 flex-col rounded-2xl border bg-card p-4 text-left',
                  elegida ? 'border-primary' : 'border-border',
                  !compatible && 'cursor-not-allowed opacity-40'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold">{c.nombre}</span>
                  <span className="rounded-lg border border-emerald-500/60 bg-emerald-500/10 px-2 py-0.5 text-[11px] text-emerald-500">
                    Disponible
                  </span>
                </div>
                <span className="mt-2 text-xs text-muted-foreground">Series {c.serie}</span>
              </button>
            )
          })}
        </div>

        <p className="mt-2 text-right text-[11px] text-muted-foreground">
          Permitido: S+S / X+X / X+S. Nunca S+X.
        </p>

        <div className="mt-4 flex gap-4">
          <DemoButton
            className="w-fit"
            onClick={() => {
              if (seleccion) onConfirmar(seleccion)
            }}
          >
            {seleccion ? `Cambiar a ${seleccion.nombre}` : 'Cambiar a Consola'}
          </DemoButton>
          <DemoButton secondary className="w-fit" onClick={onCancelar}>
            Cancelar
          </DemoButton>
        </div>
      </div>
    </div>
  )
}