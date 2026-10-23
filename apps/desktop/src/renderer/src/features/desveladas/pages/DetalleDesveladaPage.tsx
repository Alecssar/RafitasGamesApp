import { Check } from 'lucide-react'
import { DemoButton, PageHeader, Panel } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'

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
    <Panel className="p-5">
      <p className="text-xs text-muted-foreground">{etiqueta}</p>
      <p className={cn('mt-2 text-3xl font-extrabold', color)}>{valor}</p>
    </Panel>
  )
}

function Fila({
  etiqueta,
  valor,
  color
}: {
  etiqueta: string
  valor: string
  color?: string
}): React.JSX.Element {
  return (
    <div className="grid grid-cols-2 items-center gap-4 rounded-xl bg-secondary px-4 py-3 text-xs">
      <span className="text-muted-foreground">{etiqueta}</span>
      <span className={cn('font-semibold', color)}>{valor}</span>
    </div>
  )
}

export function DetalleDesveladaPage({
  folio = 'DV-0045',
  total = 480,
  pagado = 144,
  anticipo = 144,
  descripcion = '4 personas · Xbox Series S',
  onSolicitarRestante,
  onRegistrarOtro,
  onVolver
}: {
  folio?: string
  total?: number
  pagado?: number
  anticipo?: number
  descripcion?: string
  onSolicitarRestante?: () => void
  onRegistrarOtro?: () => void
  onVolver: () => void
}): React.JSX.Element {
  const saldo = Math.max(0, total - pagado)
  const liquidada = saldo === 0

  return (
    <>
      <PageHeader
        title="Detalle de desvelada"
        subtitle="Información registrada, pagos y acciones válidas"
      />

      {/* Totales */}
      <div className="mb-6 grid gap-5 md:grid-cols-3">
        <Tarjeta etiqueta="Total de desvelada" valor={dinero(total)} />
        <Tarjeta etiqueta="Pagado acumulado" valor={dinero(pagado)} color="text-emerald-500" />
        <Tarjeta
          etiqueta="Saldo pendiente"
          valor={dinero(saldo)}
          color={liquidada ? 'text-emerald-500' : 'text-amber-500'}
        />
      </div>

      {/* Datos de la reserva */}
      <Panel className="mb-6 space-y-3 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Desvelada #{folio} · Confirmada</h2>
          <span
            className={cn(
              'rounded-lg border px-3 py-1 text-[11px]',
              liquidada
                ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-500'
                : 'border-amber-500/60 bg-amber-500/10 text-amber-500'
            )}
          >
            {liquidada ? 'Confirmada' : 'Pendiente'}
          </span>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-secondary px-4 py-3 text-xs text-muted-foreground">
            Personas / Consola
          </div>
          <div className="rounded-xl bg-secondary px-4 py-3 text-xs font-semibold">
            {descripcion}
          </div>
        </div>
        <p className="text-[11px] text-muted-foreground">Fecha y hora registradas · Solo lectura</p>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        {/* Pagos registrados */}
        <Panel className="space-y-3 p-5">
          <h2 className="text-sm font-bold uppercase">Pagos registrados · Solo lectura</h2>
          <Fila
            etiqueta="Anticipo inicial"
            valor={`${dinero(anticipo)} · Efectivo`}
            color="text-emerald-500"
          />
          <Fila
            etiqueta="Pago restante"
            valor={liquidada ? `${dinero(total - anticipo)} · Efectivo` : 'Pendiente'}
            color={liquidada ? 'text-emerald-500' : 'text-amber-500'}
          />
          <p className="pt-1 text-[11px] text-muted-foreground">
            Los movimientos por transferencia mantienen su verificación exclusiva del Dueño.
          </p>
        </Panel>

        {/* Acciones */}
        <Panel className="h-fit space-y-3 p-5">
          <h2 className="text-sm font-bold tracking-wide text-amber-500 uppercase">
            Acciones disponibles
          </h2>
          <p
            className={cn(
              'text-xs font-semibold',
              liquidada ? 'text-emerald-500' : 'text-amber-500'
            )}
          >
            {liquidada ? 'Pagada · sin saldo pendiente' : 'Anticipo registrado · saldo pendiente'}
          </p>

          {liquidada ? (
            <div className="rounded-xl border border-emerald-500/60 bg-emerald-500/10 p-4">
              <p className="flex items-center gap-2 text-lg font-bold text-emerald-500">
                <Check className="size-5" />
                Pago completo
              </p>
              <p className="mt-2 text-xs text-muted-foreground">
                Ya no se solicita ningún pago restante.
              </p>
            </div>
          ) : (
            <>
              <DemoButton onClick={onSolicitarRestante}>Solicitar pago restante</DemoButton>
              <DemoButton secondary onClick={onRegistrarOtro}>
                Registrar otro pago
              </DemoButton>
            </>
          )}

          <DemoButton secondary onClick={onVolver}>
            Volver a Desveladas
          </DemoButton>
          {!liquidada && (
            <p className="text-[11px] text-muted-foreground">Sin edición general de la reserva</p>
          )}
        </Panel>
      </div>
    </>
  )
}