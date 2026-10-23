import { useEffect, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { DemoButton } from '@/components/ui/desktop-ui'

const INCLUIDOS = 2
const COSTO_EXTRA = 5
const MAXIMO = 5

export function AgregarControlesModal({
  consola,
  serie,
  controlesActuales,
  onGuardar,
  onCancelar
}: {
  consola: string
  serie: 'S' | 'X'
  controlesActuales: number
  onGuardar: (controles: number) => void
  onCancelar: () => void
}): React.JSX.Element {
  const [controles, setControles] = useState(controlesActuales)

  const extras = Math.max(0, controles - INCLUIDOS)
  const cargo = extras * COSTO_EXTRA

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
        aria-labelledby="titulo-controles"
        className="w-full max-w-5xl rounded-2xl border border-border bg-background p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="titulo-controles" className="text-2xl font-bold">
          Agregar controles
        </h2>
        <p className="text-xs text-muted-foreground">Actualiza controles sin salir de la sesión</p>
        <hr className="my-3 border-border" />

        <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
          {/* Panel izquierdo */}
          <div className="flex min-h-56 flex-col justify-between rounded-2xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold">
                  Sesión actual · {consola} · Series {serie}
                </h3>
                <p className="mt-1 text-xs text-muted-foreground">
                  Hasta {INCLUIDOS} incluidos · ${COSTO_EXTRA} por control extra
                </p>
              </div>
              <div className="flex items-center gap-4 rounded-xl border border-border bg-secondary p-2">
                <button
                  type="button"
                  aria-label="Quitar un control"
                  disabled={controles <= 1}
                  onClick={() => setControles(controles - 1)}
                  className="flex size-9 items-center justify-center rounded-lg bg-background disabled:opacity-40"
                >
                  <Minus className="size-4" />
                </button>
                <span className="w-4 text-center text-sm font-bold">{controles}</span>
                <button
                  type="button"
                  aria-label="Agregar un control"
                  disabled={controles >= MAXIMO}
                  onClick={() => setControles(controles + 1)}
                  className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground disabled:opacity-40"
                >
                  <Plus className="size-4" />
                </button>
              </div>
            </div>

            <div className="flex items-end justify-between gap-4">
              <div>
                <p className="text-[11px] text-muted-foreground">Cargo adicional</p>
                <p className="my-2 text-5xl font-extrabold">${cargo}</p>
                <p className="text-xs text-muted-foreground">Total actualizado automáticamente</p>
              </div>
              <div className="w-56 rounded-xl border border-border bg-secondary p-4">
                <p className="text-[11px] text-muted-foreground">Resumen</p>
                <p className="my-1 text-2xl font-bold">{controles} controles</p>
                <p className="text-xs text-muted-foreground">
                  {extras === 0
                    ? 'Sin controles extra'
                    : `${extras} ${extras === 1 ? 'control extra activo' : 'controles extra activos'}`}
                </p>
              </div>
            </div>
          </div>

          {/* Panel derecho */}
          <div className="flex flex-col rounded-2xl border border-border bg-card p-5">
            <p className="text-[11px] text-muted-foreground">Cargo adicional</p>
            <hr className="my-2 border-border" />
            <p className="text-xs text-muted-foreground">Monto con el cargo adicional</p>
            <p className="my-3 text-4xl font-extrabold">${cargo}</p>
            <p className="text-xs text-muted-foreground">
              Hasta {INCLUIDOS} incluidos · ${COSTO_EXTRA} por control extra
            </p>
            <div className="mt-auto flex gap-3 pt-4">
              <DemoButton className="flex-1" onClick={() => onGuardar(controles)}>
                Guardar cambios
              </DemoButton>
              <DemoButton className="flex-1" secondary onClick={onCancelar}>
                Cancelar
              </DemoButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}