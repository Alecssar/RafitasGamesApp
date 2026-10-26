import { useEffect, useState } from 'react'
import { DemoButton } from '@/components/ui/desktop-ui'

const campo = 'flex h-10 w-full items-center rounded-xl bg-secondary px-3 text-xs outline-none'
const etiqueta = 'mb-1 text-[11px] text-muted-foreground'

export function PausarIncidenciaModal({
  consola,
  tiempo,
  onConfirmar,
  onCancelar
}: {
  consola: string
  tiempo: string
  onConfirmar: (motivo: string, observacion: string) => void
  onCancelar: () => void
}): React.JSX.Element {
  const [motivo, setMotivo] = useState('Falla de control')
  const [observacion, setObservacion] = useState('Control no responde correctamente')

  // Cierra la ventana con la tecla Escape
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
        aria-labelledby="titulo-pausa"
        className="w-full max-w-4xl rounded-2xl border border-border bg-background p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="titulo-pausa" className="text-2xl font-bold">
          Pausar por incidencia
        </h2>
        <p className="text-xs text-muted-foreground">Registra el motivo antes de pausar</p>
        <hr className="my-3 border-border" />

        <div className="grid gap-4 md:grid-cols-[1.7fr_1fr]">
          <div className="flex min-h-56 flex-col justify-between rounded-2xl border border-border bg-card p-5">
            <h3 className="text-xl font-bold">{consola}</h3>
            <p className="text-4xl font-extrabold tabular-nums">{tiempo} transcurrido</p>
            <p className="text-xs text-muted-foreground">
              La pausa detiene temporalmente el conteo mientras se atiende la incidencia.
            </p>
          </div>

          <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
            <div>
              <p className={etiqueta}>Motivo</p>
              <input
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                className={campo}
              />
            </div>
            <div>
              <p className={etiqueta}>Observación</p>
              <input
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
                className={campo}
              />
            </div>
            <div className="flex gap-3 pt-1">
              <DemoButton className="flex-1" onClick={() => onConfirmar(motivo, observacion)}>
                Pausar sesión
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