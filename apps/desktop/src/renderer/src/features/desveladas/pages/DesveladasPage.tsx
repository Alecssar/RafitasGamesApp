import { DemoButton, PageHeader, RecordsTable, StatCard } from '@/components/ui/desktop-ui'

export function DesveladasPage(): React.JSX.Element {
  return (
    <>
      <PageHeader title="Desveladas" subtitle="Reservas nocturnas registradas" />
      <div className="mb-8 grid grid-cols-3 gap-5">
        <StatCard label="TARIFA S" value="$120" note="Por persona" tone="green" />
        <StatCard label="TARIFA X" value="$150" note="Por persona" tone="amber" />
        <StatCard label="ANTICIPO" value="≥30 %" note="Para formalizar" tone="orange" />
      </div>
      <h2 className="mb-5 text-xl font-bold">Próximas desveladas · Ejemplos</h2>
      <RecordsTable
        rows={[
          { id: 'DES - 001', detail: '2 Consolas - 6 Personas - Fecha - Anticipo' },
          { id: 'DES - 002', detail: '1 Consola - 4 Personas - Fecha - Saldo', pending: true },
          { id: 'DES - 003', detail: '1 Consola - 2 Personas - Fecha' }
        ]}
      />
      <div className="mt-8 flex gap-3">
        <DemoButton secondary>Ver detalle</DemoButton>
        <DemoButton>Nueva desvelada</DemoButton>
      </div>
    </>
  )
}
