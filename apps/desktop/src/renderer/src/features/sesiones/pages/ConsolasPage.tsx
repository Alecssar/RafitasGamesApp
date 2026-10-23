import { DemoButton, PageHeader, Panel, StatCard, StatusBadge } from '@/components/ui/desktop-ui'
import { Button } from '@/components/ui/button'
import { useState } from 'react'
import { cn } from '@/lib/utils'
import { ConfigurarSesionPage } from './ConfigurarSesionPage'
import { ResumenSesionPage } from './ResumenSesionPage'
import { SesionActivaPage } from './SesionActivaPage'
import { RegistrarPagoPage, type ModoPago } from './RegistrarPagoPage'

type Vista = 'principal' | 'configurar' | 'resumen' | 'activa' | 'tipoPago' | 'pago'

const states = [
  'Disponible',
  'En uso',
  'Pausada',
  'Apartada',
  'Disponible',
  'En uso',
  'Disponible',
  'En uso',
  'Apartada',
  'Disponible',
  'En uso',
  'Disponible',
  'En uso'
] as const
const tones = {
  Disponible: 'green',
  'En uso': 'red',
  Pausada: 'amber',
  Apartada: 'orange'
} as const
const colors = {
  Disponible: 'text-emerald-500',
  'En uso': 'text-primary',
  Pausada: 'text-amber-500',
  Apartada: 'text-orange-500'
}

export function ConsolasPage(): React.JSX.Element {
  const [selected, setSelected] = useState<string | null>(null)
  const [vista, setVista] = useState<Vista>('principal')
  const [modoPago, setModoPago] = useState<ModoPago>('completo')
  const [pagado, setPagado] = useState(0)

  // Si ya hay anticipo, el modo siempre es "restante"
   const modoReal: ModoPago = pagado > 0 ? 'restante' : modoPago


  if (vista === 'configurar')
    return (
      <ConfigurarSesionPage
        onVolver={() => setVista('principal')}
        onContinuar={() => setVista('resumen')}
        onRegistrarPago={() => setVista(pagado > 0 ? 'pago' : 'tipoPago')}

      />
    )

  if (vista === 'resumen')
    return (
      <ResumenSesionPage
        onEditar={() => setVista('configurar')}
        onConfirmar={() => setVista('activa')}
        onVolver={()=>setVista('principal')}
      />
    )

  if (vista === 'activa')
  return (
    <SesionActivaPage
      onFinalizar={() => {
        setPagado(0)
        setVista('principal')
      }}
      onVolver={() => setVista('principal')}
    />
  )
  
  if (vista === 'pago')
  return (
    <RegistrarPagoPage
      modo={modoReal}
      total={480}
      pagado={pagado}
      textoCancelar="Cancelar · volver a configuración"
      onCancelar={() => setVista('configurar')}
      onRegistrar={({ monto }) => {
        if (modoReal === 'anticipo') setPagado(monto)
        setVista('resumen')
      }}
    />
  )


  if (vista === 'tipoPago')
  return (
    <>
      <PageHeader title="Registrar pago" subtitle="Elige cómo se va a cobrar la sesión" />
      <Panel className="max-w-xl space-y-4 p-5">
        <DemoButton
          onClick={() => {
            setModoPago('completo')
            setVista('pago')
          }}
        >
          Pago completo
        </DemoButton>
        <DemoButton
          secondary
          onClick={() => {
            setModoPago('anticipo')
            setVista('pago')
          }}
        >
          Pago con anticipo inicial
        </DemoButton>
        <DemoButton secondary onClick={() => setVista('configurar')}>
          Cancelar
        </DemoButton>
      </Panel>
    </>
  )
  

  return (
    <>
      <PageHeader title="Consolas" subtitle="Estado operativo de las 13 consolas" />
      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Disponibles" value="5" note="Nueva sesión" tone="green" />
        <StatCard label="En uso" value="5" note="En ejecución" tone="red" />
        <StatCard label="Apartadas" value="2" note="Reservas vigentes" tone="orange" />
        <StatCard label="Pausadas" value="1" note="Reloj detenido" tone="amber" />
      </div>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {states.map((status, index) => {
          const name = 'Consola ' + String(index + 1).padStart(2, '0')
          return (
            <Panel key={name} className="flex min-h-38 flex-col p-3 xl:p-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">{name}</h2>
                <StatusBadge tone={tones[status]}>{status}</StatusBadge>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                Series {index >= 4 && index <= 7 ? 'S' : 'X'}
              </p>
              <p className="mt-2 min-h-7 text-2xl font-bold">
                {status === 'En uso' ? (
                  '01:24:18'
                ) : status === 'Apartada' ? (
                  '18:30'
                ) : index === 4 ? (
                  <span className="text-base font-normal text-muted-foreground">
                    Lista para iniciar
                  </span>
                ) : (
                  ''
                )}
              </p>
              <Button
                variant="ghost"
                onClick={() => {
                  if (status === 'Disponible') setVista('configurar')
                  else if (status === 'En uso' || status === 'Pausada') setVista('activa')
                  else setSelected(name)
                }}
                className={cn('mt-auto h-7 self-end px-0 text-xs', colors[status])}
              >
                {status === 'Disponible'
                  ? 'Nueva sesión'
                  : status === 'Apartada'
                    ? 'Detalle de apartado'
                    : 'Detalle activo'}{' '}
                →
              </Button>
            </Panel>
          )
        })}
      </div>
      {selected && (
        <p role="status" className="mt-4 text-sm text-muted-foreground">
          {selected} seleccionada · Vista de demostración, sin operación real.
        </p>
      )}
      <div className="mt-7 flex gap-8">
        <DemoButton secondary>Actualizar lista</DemoButton>
        <DemoButton onClick={() => setVista('configurar')}>
          Iniciar o configurar una sesión
        </DemoButton>
      </div>
    
    </>

  
  )
}
