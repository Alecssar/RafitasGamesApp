import { useEffect, useState } from 'react'
import { DemoButton, PageHeader, Panel } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'
import { PausarIncidenciaModal } from './PausarIncidenciaModal'
import { CambiarConsolaModal } from './CambiarConsolaModal'
import { FinalizarSesionModal } from './FinalizarSesionModal'
import { AgregarControlesModal } from './AgregarControlesModal'


const TIEMPO_INICIAL = 1 * 3600 + 24 * 60 + 18 // 01:24:18 en segundos

const consolasLibres = [
  { nombre: 'Consola 01', serie: 'X' as const },
  { nombre: 'Consola 02', serie: 'X' as const },
  { nombre: 'Consola 05', serie: 'S' as const },
  { nombre: 'Consola 06', serie: 'S' as const }
]

const formatear = (total: number): string => {
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':')
}

function Detalle({
  etiqueta,
  valor,
  extra,
  nota,
  colorNota
}: {
  etiqueta?: string
  valor: string
  extra?: string
  nota: string
  colorNota: string
}): React.JSX.Element {
  return (
    <Panel className="flex h-40 flex-col justify-between p-5">
      <div>
        {etiqueta && (
          <p className="mb-2 text-[11px] tracking-wide text-muted-foreground uppercase">
            {etiqueta}
          </p>
        )}
        <p className="text-2xl font-bold">{valor}</p>
        {extra && <p className="mt-2 text-xs text-muted-foreground">{extra}</p>}
      </div>
      <p className={cn('text-xs font-semibold', colorNota)}>{nota}</p>
    </Panel>
  )
}

export function SesionActivaPage({
  onFinalizar,
  onVolver
}: {
  onFinalizar?: () => void
  onVolver?: () => void
}): React.JSX.Element {
  const [segundos, setSegundos] = useState(TIEMPO_INICIAL)
  const [pausada, setPausada] = useState(false)
  const [modalPausa, setModalPausa] = useState(false)
  const [modalCambio, setModalCambio] = useState(false)
  const [modalFinalizar , setModalFinalizar]= useState(false)
  const [modalControles, setModalControles] = useState(false)
  const [controles, setControles] = useState(2)
  const [consola, setConsola] = useState<{ nombre: string; serie: 'S' | 'X' }>({
    nombre: 'Consola 03',
    serie: 'X'
  })

  useEffect(() => {
    if (pausada) return
    const intervalo = setInterval(() => {
      setSegundos((s) => Math.max(0, s - 1))
    }, 1000)
    return () => clearInterval(intervalo)
  }, [pausada])

  return (
    <>
      <PageHeader title="Detalle de sesión activa" subtitle="Control del tiempo" />

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        {/* Columna izquierda */}
        <div className="space-y-6">
          <div className="rounded-2xl border border-red-500/60 bg-red-500/10 p-5">
            <div className="flex gap-3">
              <span className="rounded-lg border border-red-500/60 px-3 py-1 text-xs text-red-500">
                {pausada ? 'En pausa' : 'En uso'}
              </span>
              <button
                type="button"
                onClick={() => setPausada(!pausada)}
                className="rounded-lg border border-amber-500/60 bg-amber-500/10 px-6 py-1 text-xs font-semibold"
              >
                Pausar / Reanudar
              </button>
            </div>
            <p className="my-6 text-6xl font-extrabold tabular-nums">{formatear(segundos)}</p>
            <p className="text-xs text-muted-foreground">
              Tiempo restante · Pausa detiene el tiempo
            </p>
          </div>

          <div>
            <p className="mb-3 text-xs text-muted-foreground">Detalles específicos</p>
            <div className="grid gap-6 sm:grid-cols-2">
            <Detalle
             valor={consola.nombre}
             extra={`Series ${consola.serie}`}
             nota="Asignación actual"
             colorNota="text-emerald-500"
             />
              <Detalle
              etiqueta="Controles"
              valor={String(controles)}
             nota="Agregar hasta 5"
            colorNota="text-emerald-500"
            />
  <Detalle
    etiqueta="Modalidad"
    valor="Promoción"
    nota="No editable"
    colorNota="text-amber-500"
  />
  <Detalle
    etiqueta="Pago"
    valor="Registrado"
    nota="Cobro previo"
    colorNota="text-emerald-500"
  />
</div>
          </div>

          <p className="text-xs font-semibold text-amber-500">
            Cambio permitido S+S / X+X / X+S; nunca S+X. Tiempo abierto cobra al terminar.
          </p>
        </div>

        {/* Columna derecha */}
        <div>
          <p className="mb-3 text-xs text-muted-foreground">
            Configuraciones permitidas de sesión activa
          </p>
          <Panel className="space-y-3 p-5">
            <DemoButton secondary onClick={() => setModalPausa(true)}>
              Pausa por incidencia ocurrida
            </DemoButton>
            <DemoButton secondary>Solicitar cancelación por error</DemoButton>
             <DemoButton secondary onClick={() => setModalControles(true)}>Agregar controles</DemoButton>
            <DemoButton secondary onClick={() => setModalCambio(true)}>
              Cambiar consola
            </DemoButton>
            <DemoButton onClick={() => setModalFinalizar(true)}>Finalizar sesión</DemoButton>
            <DemoButton onClick={onVolver}>Volver</DemoButton>
          </Panel>
        </div>
      </div>

      {modalPausa && (
        <PausarIncidenciaModal
          consola={consola.nombre}
          tiempo={formatear(segundos)}
          onConfirmar={() => {
            setPausada(true)
            setModalPausa(false)
          }}
          onCancelar={() => setModalPausa(false)}
        />
      )}

      {modalCambio && (
        <CambiarConsolaModal
          actual={consola.nombre}
          serieActual={consola.serie}
          disponibles={consolasLibres}
          onConfirmar={(destino) => {
            setConsola(destino)
            setModalCambio(false)
          }}
          onCancelar={() => setModalCambio(false)}
        />
      )}


      {modalFinalizar && (
       <FinalizarSesionModal
       consola={consola.nombre}
       serie={consola.serie}
       tiempoTotal="02:32"
       total={48}
       onCobrar={() => {
         setModalFinalizar(false)
         onFinalizar?.()
    }}
    onCancelar={() => setModalFinalizar(false)}
   />
   )}

   {modalControles && (
  <AgregarControlesModal
    consola={consola.nombre}
    serie={consola.serie}
    controlesActuales={controles}
    onGuardar={(n) => {
      setControles(n)
      setModalControles(false)
    }}
    onCancelar={() => setModalControles(false)}
  />
)}


    </>
  )
}