import { useState } from 'react'
import { DemoButton, PageHeader, Panel } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'

export type ModoPago = 'completo' | 'anticipo' | 'restante'
type Metodo = 'efectivo' | 'transferencia'

const PORCENTAJE_ANTICIPO = 0.3
const PORCENTAJE_TEXTO = `${Math.round(PORCENTAJE_ANTICIPO * 100)} %`

const CONFIG = {
  completo: {
    titulo: 'pago completo',
    badge: 'Pago completo · sin anticipo',
    tipo: 'Pago completo',
    boton: 'Registrar pago completo'
  },
  anticipo: {
    titulo: 'anticipo inicial',
    badge: `Anticipo inicial · mínimo ${PORCENTAJE_TEXTO}`,
    tipo: 'Anticipo inicial',
    boton: 'Registrar anticipo'
  },
  restante: {
    titulo: 'pago restante',
    badge: 'Pago restante · con anticipo',
    tipo: 'Pago restante',
    boton: 'Registrar pago restante'
  }
} as const

const dinero = (n: number): string =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function Tarjeta({
  etiqueta,
  valor,
  color
}: {
  etiqueta: string
  valor: string
  color?: string
}): React.JSX.Element {
  return (
    <div className="rounded-xl border border-border bg-secondary p-4">
      <p className="text-[11px] tracking-wide text-muted-foreground uppercase">{etiqueta}</p>
      <p className={cn('mt-2 text-2xl font-bold', color)}>{valor}</p>
    </div>
  )
}

function Fila({
  etiqueta,
  valor,
  color
}: {
  etiqueta: string
  valor: string
  color: string
}): React.JSX.Element {
  return (
    <div className="flex items-center justify-between rounded-xl bg-secondary px-4 py-3 text-xs">
      <span className="text-muted-foreground">{etiqueta}</span>
      <span className={cn('font-semibold', color)}>{valor}</span>
    </div>
  )
}

export function RegistrarPagoPage({
  modo = 'completo',
  total,
  pagado = 0,
  textoCancelar = 'Cancelar · volver a desvelada',
  onCancelar,
  onRegistrar
}: {
  modo?: ModoPago
  total: number
  pagado?: number
  textoCancelar?: string
  onCancelar: () => void
  onRegistrar?: (datos: { metodo: Metodo; monto: number; observacion: string }) => void
}): React.JSX.Element {
  const cfg = CONFIG[modo]
  const saldoAntes = total - pagado
  const minimoAnticipo = Math.round(total * PORCENTAJE_ANTICIPO * 100) / 100

  const [montoAnticipo, setMontoAnticipo] = useState(minimoAnticipo)
  const [metodo, setMetodo] = useState<Metodo>('efectivo')
  const [observacion, setObservacion] = useState('')
  const [registrado, setRegistrado] = useState(false)

  const monto = modo === 'anticipo' ? montoAnticipo : saldoAntes
  const saldoPosterior = Math.max(0, saldoAntes - monto)
  const bajoMinimo = modo === 'anticipo' && monto < minimoAnticipo

  const condicion =
    modo === 'anticipo'
      ? `Anticipo mínimo ${dinero(minimoAnticipo)}`
      : modo === 'restante'
        ? 'Liquidación del saldo'
        : 'Pago previo / total'

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <PageHeader
          title={`Registrar pago · ${cfg.titulo}`}
          subtitle="Mismo módulo de cobro; datos asociados de solo lectura."
        />
        <Panel className="w-72 shrink-0 p-4">
          <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
            Operación: Desvelada
          </p>
          <p className="mt-2 text-sm font-bold text-amber-500">{cfg.badge}</p>
        </Panel>
      </div>

      {/* Resumen de la desvelada */}
      <Panel className="mb-5 p-5">
        <div className="mb-4 flex items-center justify-between text-xs">
          <span className="font-semibold">Desvelada #DV-0045 · 4 personas · 1 Xbox Series S</span>
          <span className="text-muted-foreground">Tarifa $120 / persona</span>
        </div>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <Tarjeta etiqueta="Total de la desvelada" valor={dinero(total)} />
          <Tarjeta etiqueta="Pagado registrado" valor={dinero(pagado)} color="text-emerald-500" />
          <Tarjeta
            etiqueta="Saldo antes del pago"
            valor={dinero(saldoAntes)}
            color="text-amber-500"
          />
          {modo === 'anticipo' ? (
            <Tarjeta
              etiqueta={`Anticipo mínimo (${PORCENTAJE_TEXTO})`}
              valor={dinero(minimoAnticipo)}
              color="text-amber-500"
            />
          ) : (
            <Tarjeta etiqueta="Pago actual" valor={dinero(monto)} color="text-emerald-500" />
          )}
        </div>
      </Panel>

      <div className="mb-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        {/* Datos del movimiento */}
        <Panel className="space-y-4 p-5">
          <div>
            <h2 className="text-sm font-bold uppercase">Datos del movimiento</h2>
            <p className="mt-2 text-xs text-muted-foreground">
              Origen: Desveladas → Nueva desvelada
            </p>
          </div>

          <div className="rounded-xl bg-secondary p-4">
            <p className="text-xs text-muted-foreground">Monto recibido</p>
            {modo === 'anticipo' ? (
              <input
                type="number"
                min={0}
                max={total}
                value={montoAnticipo}
                onChange={(e) => setMontoAnticipo(Math.min(total, Number(e.target.value)))}
                className="mt-1 w-full bg-transparent text-2xl font-bold outline-none"
              />
            ) : (
              <p className="mt-1 text-2xl font-bold">{dinero(monto)}</p>
            )}
            {bajoMinimo && (
              <p role="alert" className="mt-2 text-[11px] text-red-500">
                El anticipo no puede ser menor a {dinero(minimoAnticipo)} ({PORCENTAJE_TEXTO}).
              </p>
            )}
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold">
              Método de pago · elegir uno por movimiento
            </p>
            <div className="grid grid-cols-2 gap-3">
              {(['efectivo', 'transferencia'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMetodo(m)}
                  className={cn(
                    'h-12 rounded-xl border px-4 text-left text-sm font-semibold capitalize',
                    metodo === m
                      ? 'border-red-500/70 bg-red-500/15'
                      : 'border-border bg-secondary'
                  )}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-secondary p-3">
            <p className="text-[11px] text-muted-foreground">Observación opcional</p>
            <input
              value={observacion}
              onChange={(e) => setObservacion(e.target.value)}
              placeholder="Sin observaciones"
              className="mt-1 w-full bg-transparent text-sm outline-none"
            />
          </div>

          <p className="text-[11px] text-amber-500">
            Pago mixto: registrar efectivo y transferencia en movimientos separados.
          </p>
        </Panel>

        {/* Estado y resultado */}
        <Panel className="space-y-3 p-5">
          <h2 className="text-sm font-bold uppercase">Estado y resultado</h2>
          <Fila etiqueta="Verificación" valor="Solo Dueño" color="text-amber-500" />
          <Fila
            etiqueta="Movimiento nuevo"
            valor={registrado ? 'Registrado' : 'Aún sin registrar'}
            color={registrado ? 'text-emerald-500' : 'text-amber-500'}
          />
          {modo === 'anticipo' ? (
            <Fila
              etiqueta="Anticipo mínimo"
              valor={`${dinero(minimoAnticipo)} (${PORCENTAJE_TEXTO})`}
              color="text-amber-500"
            />
          ) : (
            <Fila etiqueta="Tipo de cobro" valor={cfg.tipo} color="text-emerald-500" />
          )}
          <div
            className={cn(
              'rounded-xl border p-4',
              saldoPosterior === 0
                ? 'border-emerald-500/60 bg-emerald-500/10'
                : 'border-amber-500/60 bg-amber-500/10'
            )}
          >
            <p className="text-[11px] tracking-wide text-muted-foreground uppercase">
              Saldo posterior al registro
            </p>
            <p
              className={cn(
                'mt-2 text-3xl font-bold',
                saldoPosterior === 0 ? 'text-emerald-500' : 'text-amber-500'
              )}
            >
              {dinero(saldoPosterior)}
            </p>
          </div>
          <p className="text-[11px] text-muted-foreground">
            Las transferencias quedan pendientes de verificación del Dueño; el registro no equivale
            a su confirmación.
          </p>
        </Panel>
      </div>

      {/* Movimientos registrados */}
      <Panel className="mb-5 p-5">
        <div className="mb-3 flex items-center justify-between text-xs">
          <h2 className="font-bold uppercase">Movimientos registrados</h2>
          <span className="text-muted-foreground">Solo lectura</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <Fila
            etiqueta="Movimientos anteriores"
            valor={pagado === 0 ? 'Sin pagos registrados' : `Anticipo ${dinero(pagado)}`}
            color="text-foreground"
          />
          <Fila etiqueta="Condición" valor={condicion} color="text-amber-500" />
        </div>
      </Panel>

      <div className="flex flex-wrap gap-4">
        <DemoButton
          className="w-fit min-w-64"
          onClick={() => {
            if (monto <= 0 || bajoMinimo) return
            setRegistrado(true)
            onRegistrar?.({ metodo, monto, observacion })
          }}
        >
          {cfg.boton}
        </DemoButton>
        <DemoButton secondary className="w-fit min-w-64" onClick={onCancelar}>
          {textoCancelar}
        </DemoButton>
      </div>
    </>
  )
}