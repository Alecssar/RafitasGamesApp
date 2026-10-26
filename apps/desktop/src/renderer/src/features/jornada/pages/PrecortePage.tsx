import { useState } from 'react'
import { Bell, Boxes, FileText } from 'lucide-react'
import { DemoButton, PageHeader, Panel, StatCard } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'

const ESPERADO = 1830
const TRANSFERENCIAS = 350
const RETIROS = 150

const equipos = [
  { nombre: 'Controles', sistema: 10, fisico: 9 },
  { nombre: 'Astros A10', sistema: 6, fisico: 6 },
  { nombre: 'Pilas', sistema: 24, fisico: 24 },
  { nombre: 'Cargadores', sistema: 4, fisico: 4 }
]

const dinero = (n: number): string =>
  `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2 })}`

const celda = 'flex h-11 items-center justify-center rounded-xl bg-secondary px-3 text-sm'

function Fila({
  titulo,
  detalle,
  valor,
  className
}: {
  titulo: string
  detalle: string
  valor: string
  className?: string
}): React.JSX.Element {
  return (
    <div>
      <p className="mb-2 text-xs text-muted-foreground">{titulo}</p>
      <div
        className={cn('flex items-center justify-between rounded-xl bg-secondary px-4 py-3', className)}
      >
        <span className="text-sm text-muted-foreground">{detalle}</span>
        <span className="text-2xl font-bold">{valor}</span>
      </div>
    </div>
  )
}

export function PrecortePage({ onVolver }: { onVolver: () => void }): React.JSX.Element {
  const [contado, setContado] = useState(1330)
  const [fisicos, setFisicos] = useState(equipos.map((e) => e.fisico))

  const diferencia = contado - ESPERADO
  const diferencias = equipos.map((e, i) => fisicos[i] - e.sistema)
  const equiposConDiferencia = diferencias.filter((d) => d !== 0).length

  return (
    <>
      <PageHeader
        title="Precorte"
        subtitle="Diferencia de efectivo y entrega a revisión del Dueño"
      />

      {/* Tarjetas de resumen */}
      <div className="mb-6 grid grid-cols-2 gap-5 xl:grid-cols-4">
        <StatCard
          label="Efectivo esperado"
          value={dinero(ESPERADO)}
          note="Fondo inicial + Cobros + Transferencias"
        />
        <StatCard
          label="Efectivo contado"
          value={dinero(contado)}
          note="Captura manual del encargado"
          tone="green"
        />
        <StatCard
          label="Diferencias"
          value={dinero(diferencia)}
          note="Cálculo automático"
          tone="red"
        />
        <StatCard
          label="Equipo con diferencia"
          value={String(equiposConDiferencia)}
          note="Equipo con faltantes o sobrantes"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        {/* Columna izquierda */}
        <div className="space-y-6">
          <Panel className="p-5">
            <div className="mb-4 flex items-start gap-3">
              <div className="rounded-xl bg-secondary p-3">
                <FileText className="size-6 text-muted-foreground" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Preparación del precorte</h2>
                <p className="text-sm text-muted-foreground">
                  Captura el efectivo contado y realiza el conteo final del equipo de la sucursal
                </p>
              </div>
            </div>
            <Panel className="grid gap-4 p-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs text-muted-foreground">Efectivo contado</p>
                <input
                  type="number"
                  value={contado}
                  onChange={(e) => setContado(Number(e.target.value))}
                  className="h-14 w-full rounded-xl bg-secondary px-4 text-2xl font-bold outline-none"
                />
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-secondary p-4">
                <Bell className="size-5 shrink-0 text-primary" />
                <p className="text-xs text-muted-foreground">
                  Ingresa el total de efectivo contado en caja al momento de realizar el precorte.
                  Este monto no incluye todo tipo de efectivo.
                </p>
              </div>
            </Panel>
          </Panel>

          <Panel className="p-5">
            <div className="mb-4 flex items-start gap-3">
              <div className="rounded-xl bg-secondary p-3">
                <Boxes className="size-6 text-muted-foreground" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Conteo final de equipo</h2>
                <p className="text-sm text-muted-foreground">
                  Verifica el conteo físico de cada tipo de equipo contra el sistema
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-4 gap-2 pb-1 text-center text-xs text-muted-foreground">
                <span>Tipo de Equipo</span>
                <span>Existentes en Sistema</span>
                <span>Existentes en físico</span>
                <span>Equipo Faltante</span>
              </div>
              {equipos.map((equipo, i) => {
                const d = diferencias[i]
                return (
                  <div key={equipo.nombre} className="grid grid-cols-4 gap-2">
                    <div className={cn(celda, 'justify-start text-muted-foreground')}>
                      {equipo.nombre}
                    </div>
                    <div className={celda}>{equipo.sistema} Sistema</div>
                    <input
                      type="number"
                      min={0}
                      value={fisicos[i]}
                      onChange={(e) =>
                        setFisicos(fisicos.map((v, j) => (j === i ? Number(e.target.value) : v)))
                      }
                      className={cn(celda, 'w-full text-center outline-none')}
                    />
                    <div
                      className={cn(
                        celda,
                        'border font-bold',
                        d === 0 && 'border-emerald-500/60 bg-emerald-500/10 text-emerald-500',
                        d < 0 && 'border-red-500/60 bg-red-500/10 text-red-500',
                        d > 0 && 'border-amber-500/60 bg-amber-500/10 text-amber-500'
                      )}
                    >
                      {d}
                    </div>
                  </div>
                )
              })}
            </div>
          </Panel>
        </div>

        {/* Columna derecha */}
        <Panel className="h-fit space-y-4 p-5">
          <Fila
            titulo="Efectivo esperado"
            detalle="Fondo inicial + Cobros + Transferencias"
            valor={dinero(ESPERADO)}
          />
          <Fila titulo="Efectivo contado" detalle="Total capturado" valor={dinero(contado)} />
          <Fila
            titulo="Transferencias"
            detalle="Pagos por transferencia (Registro por separado)"
            valor={dinero(TRANSFERENCIAS)}
          />
          <Fila
            titulo="Retiros"
            detalle="Total de retiros de la jornada"
            valor={dinero(RETIROS)}
          />
          <Fila
            titulo="Diferencia final"
            detalle="Esperado - Contado"
            valor={dinero(diferencia)}
            className={cn(
              diferencia < 0 && 'border border-red-500/60 bg-red-500/10 text-red-500'
            )}
          />
          <div className="flex justify-end">
            <span className="rounded-xl border border-red-500/60 px-4 py-2 text-xs text-red-500">
              {diferencia === 0 ? 'Sin diferencias' : 'Con diferencias'}
            </span>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-border p-4">
            <Bell className="mt-1 size-5 shrink-0 text-primary" />
            <ul className="list-disc pl-4 text-xs text-muted-foreground">
              <li>Las transferencias se registran por separado y no forman parte del efectivo en caja.</li>
              <li>El cierre oficial de la jornada es exclusivo del dueño.</li>
            </ul>
          </div>
        </Panel>
      </div>

      {/* Barra inferior */}
      <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-[1fr_auto_auto]">
        <DemoButton secondary className="w-fit" onClick={onVolver}>
          Volver a caja
        </DemoButton>
        <DemoButton secondary className="xl:col-start-2 xl:w-56">
          Guardar conteo
        </DemoButton>
        <DemoButton className="xl:w-72">Generar precorte</DemoButton>
      </div>
        
    </>
  )
}