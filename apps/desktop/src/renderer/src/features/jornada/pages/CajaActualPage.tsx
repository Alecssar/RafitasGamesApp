import { useState } from 'react'
import { ChevronRight, Coins, Wallet } from 'lucide-react'
import { DemoButton, Field, PageHeader, Panel, StatCard } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'
import { AperturaJornadaPage } from './AperturaJornadaPage'
import { PrecortePage } from './PrecortePage'

type Vista = 'resumen' | 'apertura' | 'precorte'

const movements = [
  ['10:35', 'Cobro', 'Sesión Consola 08', '+$19'],
  ['12:30', 'Retiro', 'Compra de pilas', '-$100'],
  ['14:00', 'Retiro', 'Cambio para caja', '-$50'],
  ['14:00', 'Transferencia', 'Pago por transferencia', '-$50']
]

export function CajaActualPage(): React.JSX.Element {
  const [vista, setVista] = useState<Vista>('resumen')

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
        <DemoButton onClick={() => setVista('precorte')}>Pre corte</DemoButton>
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
          value="$150.00"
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
                {movements.map((row, index) => (
                  <tr key={index}>
                    {row.map((cell, col) => (
                      <td
                        key={col}
                        className={cn(
                          'rounded-xl bg-secondary px-3 py-3',
                          col === 0 && 'text-muted-foreground',
                          col === 3 && (index === 0 ? 'text-emerald-500' : 'text-primary')
                        )}
                      >
                        {cell}
                      </td>
                    ))}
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
                <p className="text-3xl font-bold">$1830.00</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Fondo inicial, cobros, tolerancias y demás
                </p>
              </div>
            </Panel>
            <Panel className="flex gap-3 p-3">
              <Coins className="mt-2 size-9 shrink-0 text-amber-500" />
              <div>
                <p className="text-xs text-muted-foreground">Efectivo en caja</p>
                <p className="text-3xl font-bold">$1430.00</p>
                <p className="mt-2 text-xs text-muted-foreground">Disponible actualmente</p>
              </div>
            </Panel>
          </Panel>
        </section>
        <section>
          <h2 className="text-2xl font-bold">Registrar retiro</h2>
          <p className="mt-2 mb-5 text-muted-foreground">Salida de efectivo durante la jornada</p>
          <Panel className="space-y-4 p-5 xl:p-5">
            <Field label="Monto" defaultValue="$100.00" />
            <Field label="Motivo" defaultValue="Compra de pilas" />
            <Field label="Observación" defaultValue="Proveedor local" />
            <Panel className="my-7 flex items-center justify-between gap-2 text-center">
              <div>
                <p className="text-sm text-muted-foreground">Efectivo actual</p>
                <p className="mt-2 text-2xl font-bold">$1,430.00</p>
              </div>
              <ChevronRight className="shrink-0 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Efectivo después del retiro</p>
                <p className="mt-2 text-2xl font-bold text-orange-500">$1,330.00</p>
              </div>
            </Panel>
            <DemoButton className="pb-7">Registrar retiro</DemoButton>
          </Panel>
        </section>
      </div>
    </>
  )
}