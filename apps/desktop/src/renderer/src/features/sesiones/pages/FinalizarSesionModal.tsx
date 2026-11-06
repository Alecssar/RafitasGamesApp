import { useEffect } from 'react'
import { DemoButton } from '@/components/ui/desktop-ui'

export function FinalizarSesionModal({
  consola,
  serie,
  tiempoTotal,
  total,
  onCobrar,
  onCancelar
}: {
  consola: string
  serie: 'S' | 'X'
  tiempoTotal: string
  total: number
  onCobrar: () => void
  onCancelar: () => void
}): React.JSX.Element {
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
        aria-labelledby="titulo-finalizar"
        className="w-full max-w-5xl rounded-2xl border border-border bg-background p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="titulo-finalizar" className="text-2xl font-bold">
          Finalizar sesión
        </h2>
        <p className="text-xs text-muted-foreground">
          {total > 0 ? 'Cierre con cobro pendiente' : 'La sesión ya está pagada: solo se libera la consola'}
        </p>
        <hr className="my-3 border-border" />

        <div className="grid gap-4 md:grid-cols-[2.2fr_1fr]">
          <div className="flex min-h-64 flex-col justify-between rounded-2xl border border-border bg-card p-5">
            <h3 className="text-base font-bold">
              {consola} · Series {serie}
            </h3>
            <p className="text-5xl font-extrabold tabular-nums">Tiempo total {tiempoTotal}</p>
            <p className="text-xs text-muted-foreground">
              Tarifa calculada según bloques de tiempo registrados.
            </p>
          </div>

          <div className="flex flex-col rounded-2xl border border-border bg-card p-5">
            <h3 className="text-base font-bold">Total</h3>
            <hr className="my-2 border-border" />
            <p className="text-xs text-muted-foreground">Monto final del servicio</p>
            <p className="my-3 text-4xl font-extrabold">${total.toFixed(2)}</p>
            <DemoButton className="mt-auto" onClick={onCobrar}>
              {total > 0 ? 'Cobrar y finalizar' : 'Finalizar (ya pagada)'}
            </DemoButton>
          </div>
        </div>
      </div>
    </div>
  )
}
