import { useState } from 'react'
import { ChevronRight, Coins, Wallet } from 'lucide-react'
import { DemoButton, PageHeader, Panel, StatCard } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'
import { AperturaJornadaPage } from './AperturaJornadaPage'
import { PrecortePage } from './PrecortePage'

type Vista = 'resumen' | 'apertura' | 'precorte'
type Movimiento = {
  hora: string
  tipo: 'Cobro' | 'Retiro' | 'Transferencia'
  motivo: string
  monto: number
  observacion?: string
}

// Datos de ejemplo. Con backend vendrían del sistema.
const MOVIMIENTOS_INICIALES: Movimiento[] = [
  { hora: '10:35', tipo: 'Cobro', motivo: 'Sesión Consola 08', monto: 19 },
  { hora: '12:30', tipo: 'Retiro', motivo: 'Compra de pilas', monto: -100 },
  { hora: '14:00', tipo: 'Retiro', motivo: 'Cambio para caja', monto: -50 },
  { hora: '14:00', tipo: 'Transferencia', motivo: 'Pago por transferencia', monto: -50 }
]
const EFECTIVO_INICIAL = 1430
const TOTAL_ESPERADO = 1830

const redondear = (n: number): number => Math.round(n * 100) / 100

const plano = (n: number): string => `$${n.toFixed(2)}`

const dinero = (n: number): string =>
  `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`

const formatoMonto = (n: number): string => {
  const abs = Math.abs(n)
  return `${n > 0 ? '+' : '-'}$${abs % 1 === 0 ? abs : abs.toFixed(2)}`
}

// Solo dígitos y un punto, con máximo 2 decimales
const limpiarMonto = (valor: string): string => {
  const limpio = valor.replace(/[^\d.]/g, '')
  const [entero, ...decimales] = limpio.split('.')
  return decimales.length ? `${entero}.${decimales.join('').slice(0, 2)}` : entero
}

const campo = 'h-12 w-full rounded-xl bg-secondary px-4 text-sm outline-none'
const etiqueta = 'mb-2 text-xs text-muted-foreground'

export function CajaActualPage(): React.JSX.Element {
  const [vista, setVista] = useState<Vista>('resumen')
  const [movimientos, setMovimientos] = useState<Movimiento[]>(MOVIMIENTOS_INICIALES)
  const [efectivo, setEfectivo] = useState(EFECTIVO_INICIAL)
  const [monto, setMonto] = useState('')
  const [motivo, setMotivo] = useState('')
  const [observacion, setObservacion] = useState('')
  const [intento, setIntento] = useState(false)
  const [registrado, setRegistrado] = useState(false)

  const montoNum = Number(monto) || 0
  const retiros = movimientos
    .filter((m) => m.tipo === 'Retiro')
    .reduce((suma, m) => suma - m.monto, 0)
  const despues = redondear(efectivo - montoNum)

  const error =
    montoNum <= 0
      ? 'Ingresa un monto mayor a $0.'
      : montoNum > efectivo
        ? 'El retiro no puede ser mayor al efectivo en caja.'
        : motivo.trim() === ''
          ? 'Escribe el motivo del retiro.'
          : null

  const registrarRetiro = (): void => {
    setRegistrado(false)
    if (error) {
      setIntento(true)
      return
    }
    const hora = new Date().toLocaleTimeString('es-MX', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    })
    setMovimientos([
      ...movimientos,
      {
        hora,
        tipo: 'Retiro',
        motivo: motivo.trim(),
        monto: -montoNum,
        observacion: observacion.trim() || undefined
      }
    ])
    setEfectivo(redondear(efectivo - montoNum))
    setMonto('')
    setMotivo('')
    setObservacion('')
    setIntento(false)
    setRegistrado(true)
  }

  if (vista === 'apertura') return <AperturaJornadaPage onVolver={() => setVista('resumen')} />
  if (vista === 'precorte') return <PrecortePage onVolver={() => setVista('resumen')} />

  return (
    <>
      <PageHeader
        title="Jornada / Caja actual"
        subtitle="Resumen de fondos, ingresos, transferencias y retiros"
      />
      <div className="mb-4 flex gap-3">
        <DemoButton onClick={() => setVista('apertura')}>Apertura de jornada</DemoButton>
        <DemoButton onClick={() => setVista('precorte')}>Precorte</DemoButton>
      </div>
      <div className="mb-7 grid grid-cols-2 gap-5 xl:mt-14 xl:grid-cols-4">
        <StatCard label="Fondo inicial" value="$ 500.00" note="Efectivo al inicio de la jornada" />
        <StatCard
          label="Cobros en efectivo"
          value="$980.00"
          note="Ingresos por uso de consolas"
          tone="green"
        />
        <StatCard
          label="TRANSFERENCIAS"
          value="$350.00"
          note="Pagos por transferencias"
          tone="amber"
        />
        <StatCard
          label="Retiros acumulados"
          value={plano(retiros)}
          note="Total de retiros de la jornada"
          tone="red"
        />
      </div>
      <div className="grid gap-7 xl:grid-cols-[1.2fr_1fr] 2xl:grid-cols-[1.3fr_1fr]">
        <section>
          <h2 className="text-2xl font-bold">Movimientos recientes</h2>
          <p className="mt-2 mb-5 text-muted-foreground">Cobros y retiros de la jornada</p>
          <Panel className="overflow-x-auto p-2 xl:p-2">
            <table className="w-full min-w-[440px] border-separate border-spacing-2 text-center text-sm">
              <thead className="text-muted-foreground">
                <tr>
                  {['Hora de registro', 'Tipo de operación', 'Motivo o razón', 'Monto'].map(
                    (label) => (
                      <th key={label} className="pb-2">
                        {label}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {movimientos.map((m, index) => (
                  <tr key={index}>
                    <td className="rounded-xl bg-secondary px-3 py-3 text-muted-foreground">
                      {m.hora}
                    </td>
                    <td className="rounded-xl bg-secondary px-3 py-3">{m.tipo}</td>
                    <td className="rounded-xl bg-secondary px-3 py-3">{m.motivo}</td>
                    <td
                      className={cn(
                        'rounded-xl bg-secondary px-3 py-3',
                        m.monto > 0 ? 'text-emerald-500' : 'text-primary'
                      )}
                    >
                      {formatoMonto(m.monto)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          <h2 className="mt-5 text-2xl font-bold">Movimientos recientes</h2>
          <p className="mt-1 mb-4 text-muted-foreground">Resumen de la jornada</p>
          <Panel className="grid gap-4 sm:grid-cols-2">
            <Panel className="flex gap-3 p-3">
              <Wallet className="mt-2 size-9 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Total esperado</p>
                <p className="text-3xl font-bold">{plano(TOTAL_ESPERADO)}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Fondo inicial, cobros, tolerancias y demás
                </p>
              </div>
            </Panel>
            <Panel className="flex gap-3 p-3">
              <Coins className="mt-2 size-9 shrink-0 text-amber-500" />
              <div>
                <p className="text-xs text-muted-foreground">Efectivo en caja</p>
                <p className="text-3xl font-bold">{plano(efectivo)}</p>
                <p className="mt-2 text-xs text-muted-foreground">Disponible actualmente</p>
              </div>
            </Panel>
          </Panel>
        </section>
        <section>
          <h2 className="text-2xl font-bold">Registrar retiro</h2>
          <p className="mt-2 mb-5 text-muted-foreground">Salida de efectivo durante la jornada</p>
          <Panel className="space-y-4 p-5 xl:p-5">
            <div>
              <p className={etiqueta}>Monto</p>
              <input
                inputMode="decimal"
                value={monto}
                onChange={(e) => {
                  setMonto(limpiarMonto(e.target.value))
                  setRegistrado(false)
                }}
                placeholder="$0.00"
                className={campo}
              />
            </div>
            <div>
              <p className={etiqueta}>Motivo</p>
              <input
                value={motivo}
                onChange={(e) => {
                  setMotivo(e.target.value)
                  setRegistrado(false)
                }}
                placeholder="Ej. Compra de pilas"
                className={campo}
              />
            </div>
            <div>
              <p className={etiqueta}>Observación</p>
              <input
                value={observacion}
                onChange={(e) => setObservacion(e.target.value)}
                placeholder="Opcional"
                className={campo}
              />
            </div>
            <Panel className="my-7 flex items-center justify-between gap-2 text-center">
              <div>
                <p className="text-sm text-muted-foreground">Efectivo actual</p>
                <p className="mt-2 text-2xl font-bold">{dinero(efectivo)}</p>
              </div>
              <ChevronRight className="shrink-0 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Efectivo después del retiro</p>
                <p
                  className={cn(
                    'mt-2 text-2xl font-bold',
                    despues < 0 ? 'text-red-500' : 'text-orange-500'
                  )}
                >
                  {dinero(despues)}
                </p>
              </div>
            </Panel>
            {intento && error && (
              <p role="alert" className="text-xs text-red-500">
                {error}
              </p>
            )}
            {registrado && (
              <p role="status" className="text-xs text-emerald-500">
                Retiro registrado correctamente.
              </p>
            )}
            <DemoButton className="pb-7" onClick={registrarRetiro}>
              Registrar retiro
            </DemoButton>
          </Panel>
        </section>
      </div>
    </>
  )
}