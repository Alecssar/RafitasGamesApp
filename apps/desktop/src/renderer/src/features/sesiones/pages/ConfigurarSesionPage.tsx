import { useState } from 'react'
import { ChevronDown, Minus, Plus } from 'lucide-react'
import { DemoButton, PageHeader, Panel } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'

type Modalidad = 'fijo' | 'promocion' | 'abierto'

const CONSOLAS = ['Consola 01 · PS5', 'Consola 02 · PS5', 'Consola 03 · Series X']
const TARIFA = 40
const CONTROLES_INCLUIDOS = 2
const COSTO_CONTROL_EXTRA = 5

const modalidades: { id: Modalidad; label: string }[] = [
  { id: 'fijo', label: 'Tiempo fijo / normal' },
  { id: 'promocion', label: 'Promoción' },
  { id: 'abierto', label: 'Tiempo abierto' }
]

const campo = 'flex h-12 w-full items-center rounded-xl bg-secondary px-4 text-sm'
const etiqueta = 'mb-2 text-xs text-muted-foreground'

function Pill({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <span className="rounded-lg border border-amber-500/60 bg-amber-500/10 px-3 py-1 text-xs text-amber-500">
      {children}
    </span>
  )
}

export function ConfigurarSesionPage({
  onVolver,
  onContinuar,
  onRegistrarPago
}: {
  onVolver: () => void
  onContinuar?: () => void
  onRegistrarPago?: () => void
}): React.JSX.Element {
  const [consola, setConsola] = useState(CONSOLAS[2])
  const [modalidad, setModalidad] = useState<Modalidad>('fijo')
  const [controles, setControles] = useState(2)

  const extras = Math.max(0, controles - CONTROLES_INCLUIDOS)
  const pagoPrevio = modalidad !== 'abierto'

  return (
    <>
      <PageHeader title="Iniciar sesión / Configurar sesión" subtitle="Datos previos" />

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        {/* Formulario */}
        <Panel className="space-y-5 p-5">
          <div>
            <p className={etiqueta}>Consola</p>
            <div className="relative">
              <select
                value={consola}
                onChange={(e) => setConsola(e.target.value)}
                className={cn(campo, 'appearance-none outline-none')}
              >
                {CONSOLAS.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>

          <div>
            <p className={etiqueta}>Modalidad</p>
            <div className="grid grid-cols-3 gap-3">
              {modalidades.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setModalidad(m.id)}
                  className={cn(
                    'flex h-12 items-center justify-center gap-2 rounded-xl border text-sm font-semibold',
                    modalidad === m.id
                      ? 'border-primary bg-primary text-primary-foreground'
                      : 'border-border bg-secondary'
                  )}
                >
                  {m.label}
                  {m.id === 'promocion' && <ChevronDown className="size-4" />}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className={etiqueta}>Tarifa aplicada</p>
            <div className={campo}>${TARIFA}</div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className={etiqueta}>Cantidad de controles</p>
              <div className="rounded-xl bg-secondary p-2">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setControles(Math.max(1, controles - 1))}
                    className="flex size-9 items-center justify-center rounded-lg bg-background"
                  >
                    <Minus className="size-4" />
                  </button>
                  <span className="text-sm font-bold">{controles}</span>
                  <button
                    type="button"
                    onClick={() => setControles(controles + 1)}
                    className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground"
                  >
                    <Plus className="size-4" />
                  </button>
                </div>
              </div>
              <p className="mt-1 text-[11px] text-amber-500">
                Hasta {CONTROLES_INCLUIDOS} incluidos · ${COSTO_CONTROL_EXTRA} por control extra
              </p>
            </div>
            <div>
              <p className={etiqueta}>Duración</p>
              <div className={campo}>{modalidad === 'abierto' ? 'Sin límite' : '3 horas'}</div>
            </div>
          </div>

          <div>
            <p className={etiqueta}>Condición</p>
            <div className={campo}>{pagoPrevio ? 'Pago previo requerido' : 'Pago al terminar'}</div>
          </div>
        </Panel>

        {/* Columna derecha */}
        <div className="space-y-6">
          <Panel className="space-y-3 p-5">
            <span className="inline-block rounded-lg border border-emerald-500/60 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-500">
              Disponible
            </span>
            <h2 className="text-lg font-bold">Todo listo para continuar</h2>
            <p className="text-sm text-muted-foreground">
              La sesión aún no inicia. El pago se registra antes del inicio.
            </p>
            <DemoButton className="w-fit" onClick={onRegistrarPago}>
              Registrar pago
            </DemoButton>
          </Panel>

          <Panel className="space-y-4 p-5">
            <h2 className="text-lg font-bold uppercase">Cálculo automático</h2>
            {[
              ['Cargo base', 'Según tarifa vigente'],
              ['Controles extra', String(extras)],
              ['Cobro', pagoPrevio ? 'Previo si fijo/Promoción' : 'Al terminar']
            ].map(([titulo, valor]) => (
              <div key={titulo} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">{titulo}</span>
                <Pill>{valor}</Pill>
              </div>
            ))}
          </Panel>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-4">
        <DemoButton className="w-fit" onClick={onContinuar}>
          Continuar al resumen
        </DemoButton>
        <DemoButton secondary className="w-fit" onClick={onVolver}>
          Cancelar configuración
        </DemoButton>
      </div>
    </>
  )
}
      


