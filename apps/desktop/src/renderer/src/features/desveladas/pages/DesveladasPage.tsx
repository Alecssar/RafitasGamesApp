import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { DemoButton, PageHeader, Panel, StatCard } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'
import { NuevaDesveladaPage } from './NuevaDesveladaPage'
import { DetalleDesveladaPage } from './DetalleDesveladaPage'
import { RegistrarPagoPage } from '../../sesiones/pages/RegistrarPagoPage'

type Vista = 'principal' | 'nueva' | 'pago' | 'detalle' | 'pagoRestante'

type Desvelada = {
  id: string
  folio: string
  detalle: string
  descripcion: string
  total: number
  anticipo: number
  pagado: number
  pendiente: boolean
}

// Datos de ejemplo. Con backend vendrían del sistema.
const DESVELADAS_EJEMPLO: Desvelada[] = [
  {
    id: 'DES - 001',
    folio: 'DV-001',
    detalle: '2 Consolas - 6 Personas - Fecha - Anticipo',
    descripcion: '6 personas · 2 consolas',
    total: 720,
    anticipo: 216,
    pagado: 216,
    pendiente: false
  },
  {
    id: 'DES - 002',
    folio: 'DV-002',
    detalle: '1 Consola - 4 Personas - Fecha - Saldo',
    descripcion: '4 personas · Xbox Series X',
    total: 600,
    anticipo: 180,
    pagado: 180,
    pendiente: true
  },
  {
    id: 'DES - 003',
    folio: 'DV-003',
    detalle: '1 Consola - 2 Personas - Fecha',
    descripcion: '2 personas · Xbox Series S',
    total: 240,
    anticipo: 72,
    pagado: 72,
    pendiente: false
  }
]

export function DesveladasPage(): React.JSX.Element {
  const [vista, setVista] = useState<Vista>('principal')
  const [totalNueva, setTotalNueva] = useState(0)
  const [lista, setLista] = useState(DESVELADAS_EJEMPLO)
  const [seleccionId, setSeleccionId] = useState<string | null>(null)

  const seleccion = lista.find((d) => d.id === seleccionId) ?? null

  if (vista === 'nueva')
    return (
      <NuevaDesveladaPage
        onCancelar={() => setVista('principal')}
        onContinuar={({ total }) => {
          setTotalNueva(total)
          setVista('pago')
        }}
      />
    )

  if (vista === 'pago')
    return (
      <RegistrarPagoPage
        modo="anticipo"
        total={totalNueva}
        textoCancelar="Cancelar · volver a desvelada"
        onCancelar={() => setVista('nueva')}
        onRegistrar={() => setVista('principal')}
      />
    )

  if (vista === 'detalle' && seleccion)
    return (
      <DetalleDesveladaPage
        folio={seleccion.folio}
        total={seleccion.total}
        pagado={seleccion.pagado}
        anticipo={seleccion.anticipo}
        descripcion={seleccion.descripcion}
        onSolicitarRestante={() => setVista('pagoRestante')}
        onRegistrarOtro={() => setVista('pagoRestante')}
        onVolver={() => setVista('principal')}
      />
    )

  if (vista === 'pagoRestante' && seleccion)
    return (
      <RegistrarPagoPage
        modo="restante"
        total={seleccion.total}
        pagado={seleccion.pagado}
        textoCancelar="Cancelar · volver al detalle"
        onCancelar={() => setVista('detalle')}
        onRegistrar={({ monto }) => {
         setLista(
         lista.map((d) => {
         if (d.id !== seleccion.id) return d
         const nuevoPagado = d.pagado + monto
         return { ...d, pagado: nuevoPagado, pendiente: nuevoPagado < d.total }
    })
  )
  setVista('detalle')
}}
      />
    )

  return (
    <>
      <PageHeader title="Desveladas" subtitle="Reservas nocturnas registradas" />
      <div className="mb-8 grid grid-cols-3 gap-5">
        <StatCard label="TARIFA S" value="$120" note="Por persona" tone="green" />
        <StatCard label="TARIFA X" value="$150" note="Por persona" tone="amber" />
        <StatCard label="ANTICIPO" value="≥30 %" note="Para formalizar" tone="orange" />
      </div>

      <h2 className="mb-5 text-xl font-bold">Próximas desveladas · Ejemplos</h2>
      <Panel className="space-y-2 p-4">
        <div className="grid grid-cols-[1fr_1.4fr_1fr] gap-2 px-1 pb-1 text-center text-xs font-semibold text-muted-foreground">
          <span className="text-left">Elemento/Folio</span>
          <span>Detalle registro</span>
          <span>Estado</span>
        </div>

        {lista.map((d) => {
          const activa = d.id === seleccionId
          return (
            <button
              key={d.id}
              type="button"
              aria-pressed={activa}
              onClick={() => setSeleccionId(activa ? null : d.id)}
              className={cn(
                'grid w-full grid-cols-[1fr_1.4fr_1fr] gap-2 rounded-xl border p-1 text-sm transition-colors',
                activa ? 'border-primary' : 'border-transparent hover:border-border'
              )}
            >
              <span className="flex h-12 items-center rounded-lg bg-secondary px-4 text-left text-muted-foreground">
                {d.id}
              </span>
              <span className="flex h-12 items-center justify-center rounded-lg bg-secondary px-3 text-center">
                {d.detalle}
              </span>
              <span
                className={cn(
                  'flex h-12 items-center justify-center rounded-lg border font-semibold',
                  d.pendiente
                    ? 'border-amber-500/70 bg-amber-500/15 text-amber-500'
                    : 'border-emerald-500/70 bg-emerald-500/15 text-emerald-500'
                )}
              >
                {d.pendiente ? 'Pendiente' : 'Vigente'}
              </span>
            </button>
          )
        })}
      </Panel>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          disabled={!seleccion}
          onClick={() => setVista('detalle')}
          className="h-12 min-w-48 rounded-xl px-4 font-bold"
        >
          Ver detalle
        </Button>
        <DemoButton onClick={() => setVista('nueva')}>Nueva desvelada</DemoButton>
        {!seleccion && (
          <p className="text-xs text-muted-foreground">
            Selecciona una desvelada para ver su detalle.
          </p>
        )}
      </div>
    </>
  )
}