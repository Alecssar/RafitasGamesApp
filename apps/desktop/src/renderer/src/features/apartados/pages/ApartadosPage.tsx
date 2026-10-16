import { DemoButton, PageHeader, RecordsTable, StatCard } from '@/components/ui/desktop-ui'

export function ApartadosPage(): React.JSX.Element {
  return (
    <>
      <PageHeader title="Apartados" subtitle="Reservas normales del día" />
      <p className="mb-5 text-lg font-semibold">Hoy · 2 apartados</p>
      <div className="mb-8 grid grid-cols-3 gap-4">
        <StatCard label="HOY" value="2" note="Mismo día" tone="amber" />
        <StatCard label="TOLERANCIA" value="10 min" note="Parámetro configurable" tone="orange" />
        <StatCard label="ANTICIPO" value="$0" note="Sin cambios" tone="green" />
      </div>
      <h2 className="mb-5 text-xl font-bold">Registro de apartados</h2>
      <RecordsTable
        rows={[
          { id: 'AP-001', detail: 'Consola 04 - 18:30 - Cliente ejemplo' },
          { id: 'AP-002', detail: 'Consola 05 - 20:20 - Cliente ejemplo' }
        ]}
      />
      <div className="mt-8 flex gap-6">
        <DemoButton secondary>Ver detalle</DemoButton>
        <DemoButton>Nuevo apartado</DemoButton>
      </div>
    </>
  )
}
