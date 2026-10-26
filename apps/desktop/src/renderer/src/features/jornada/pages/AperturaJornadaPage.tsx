import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { DemoButton, PageHeader, Panel } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'

const equipos = [
  { nombre: 'Astro A10', sistema: 6, fisico: 6 },
  { nombre: 'Pilas', sistema: 24, fisico: 24 },
  { nombre: 'Cargadores', sistema: 4, fisico: 4 },
  { nombre: 'Controles', sistema: 10, fisico: 18 }
]

const celda = 'flex h-11 items-center justify-center rounded-xl bg-secondary px-3 text-sm'

export function AperturaJornadaPage({ onVolver }: { onVolver: () => void }): React.JSX.Element {
  const [fisicos, setFisicos] = useState(equipos.map((e) => e.fisico))

  return (
    <>
      <PageHeader
        title="Apertura de jornada / Conteo inicial"
        subtitle="Registrar fondo inicial para habilitar la operación"
      />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        {/* Panel izquierdo */}
        <Panel className="space-y-5 p-5">
          <h2 className="text-xl font-bold">Datos de la Jornada</h2>

          <div>
            <p className="mb-2 text-xs text-muted-foreground">Fondo inicial</p>
            <input
              placeholder="Ejemplo: $500.00"
              className="h-11 w-full rounded-xl bg-secondary px-3 text-sm outline-none"
            />
          </div>

          <div>
            <p className="mb-2 text-xs text-muted-foreground">Fecha y hora</p>
            <div className="flex h-11 items-center justify-between rounded-xl bg-secondary px-3 text-sm">
              <span>Automáticas · solo lectura</span>
              <ChevronDown className="size-4 text-muted-foreground" />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              Conteo inicial de equipo
            </p>
            <Panel className="space-y-2 p-4">
              <div className="grid grid-cols-4 gap-2 pb-1 text-center text-xs text-muted-foreground">
                <span>Tipo de Equipo</span>
                <span>Existentes en Sistema</span>
                <span>Existentes en físico</span>
                <span>Equipo Faltante</span>
              </div>

              {equipos.map((equipo, i) => {
                const faltante = Math.max(0, equipo.sistema - fisicos[i])
                return (
                  <div key={equipo.nombre} className="grid grid-cols-4 gap-2">
                    <div className={cn(celda, 'text-muted-foreground')}>{equipo.nombre}</div>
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
                        faltante === 0
                          ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-500'
                          : 'border-red-500/60 bg-red-500/10 text-red-500'
                      )}
                    >
                      {faltante}
                    </div>
                  </div>
                )
              })}
            </Panel>
          </div>

          <DemoButton className="w-fit">Guardar conteo inicial</DemoButton>
        </Panel>

        {/* Panel derecho */}
        <Panel className="h-fit space-y-4 p-5">
          <h2 className="text-xl font-bold">Jornada sin abrir</h2>
          <p className="text-sm text-muted-foreground">
            Al abrir se habilitará el registro de movimientos y el seguimiento de efectivo.
          </p>
          <div className="flex gap-3">
            <DemoButton className="flex-1" onClick={onVolver}>
              Abrir jornada
            </DemoButton>
            <DemoButton className="flex-1" secondary onClick={onVolver}>
              Cancelar
            </DemoButton>
          </div>
        </Panel>
      </div>
      <div className= "mt-6">
        <DemoButton secondary className="w-fit" onClick={onVolver}>Volver a caja</DemoButton>
      </div>
    </>
  )
}