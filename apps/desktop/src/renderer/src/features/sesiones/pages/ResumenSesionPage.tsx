import { DemoButton, PageHeader, Panel } from '@/components/ui/desktop-ui'

const resumen = {
  consola: 'Consola 03 · Series X',
  modalidad: 'Promoción',
  incluidos: 2,
  extras: 0,
  duracion: '3 horas',
  condicion: 'Pago previo requerido',
  total: 40
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }): React.JSX.Element {
  return (
    <div>
      <p className="mb-2 text-xs text-muted-foreground">{etiqueta}</p>
      <div className="flex h-12 w-full items-center rounded-xl bg-secondary px-4 text-sm">
        {valor}
      </div>
    </div>
  )
}

export function ResumenSesionPage({
  onEditar,
  onConfirmar,
  onVolver
}: {
  onEditar: () => void
  onConfirmar?: () => void
  onVolver?:() =>void 
}): React.JSX.Element {
  return (
    <>
      <PageHeader
        title="Resumen de sesión"
        subtitle="Confirmar en lectura la configuración seleccionada"
      />

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <Panel className="space-y-4 p-5">
          <Dato etiqueta="Consola" valor={resumen.consola} />
          <Dato etiqueta="Modalidad" valor={resumen.modalidad} />
          <Dato
            etiqueta="Cantidad de controles"
            valor={`${resumen.incluidos} incluidos y ${resumen.extras} extras`}
          />
          <Dato etiqueta="Duración" valor={resumen.duracion} />
          <Dato etiqueta="Condición" valor={resumen.condicion} />
          <Dato etiqueta="Total calculado" valor={`$${resumen.total}`} />
        </Panel>

        <Panel className="h-fit space-y-4 p-5">
          <h2 className="text-xs font-bold tracking-wide text-amber-500 uppercase">
            Acciones disponibles
          </h2>
          <DemoButton onClick={onEditar}>Editar configuración</DemoButton>
          <DemoButton secondary onClick={onConfirmar}>
            Confirmar inicio
          </DemoButton>
          <DemoButton onClick={onVolver}>Volver</DemoButton>
        </Panel>
      </div>
    </>
  )
}