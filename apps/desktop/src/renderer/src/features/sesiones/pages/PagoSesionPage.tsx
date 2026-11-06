import { useState } from 'react'
import { DemoButton, PageHeader, Panel } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'
import { mensajeError } from '@/lib/api'
import {
  dinero,
  finalizarSesion,
  nombreConsola,
  registrarSesion,
  reloj,
  type CierreDto,
  type ConsolaDto,
  type CotizacionDto,
  type MetodoPago
} from '../services/sesionesApi'

type Modo =
  | { tipo: 'previo'; cotizacion: CotizacionDto }
  | { tipo: 'cierre'; claveSesion: number; cierre: CierreDto }

function Cifra({ etiqueta, valor, color }: { etiqueta: string; valor: string; color?: string }): React.JSX.Element {
  return (
    <div className="rounded-xl bg-secondary p-4">
      <p className="mb-2 text-[11px] tracking-wide text-muted-foreground uppercase">{etiqueta}</p>
      <p className={cn('text-2xl font-bold', color)}>{valor}</p>
    </div>
  )
}

/**
 * Registrar pago de una sesión.
 * - previo: Tiempo fijo / Promoción. Cobra y arranca la sesión en una sola llamada.
 * - cierre: Tiempo abierto (o controles extra). Cobra y libera la consola.
 */
export function PagoSesionPage({
  modo,
  consola,
  onCancelar,
  onListo
}: {
  modo: Modo
  consola: ConsolaDto
  onCancelar: () => void
  onListo: (claveSesion?: number) => void
}): React.JSX.Element {
  const importe =
    modo.tipo === 'previo' ? (modo.cotizacion.montoAnticipo ?? modo.cotizacion.precioBase ?? 0) : modo.cierre.total
  const [metodo, setMetodo] = useState<MetodoPago>('Efectivo')
  const [recibidoTexto, setRecibidoTexto] = useState(String(importe))
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')

  const recibido = metodo === 'Transferencia' ? importe : Number(recibidoTexto) || 0
  const cambio = Math.max(0, recibido - importe)
  // Una sesión cerrada por transferencia queda pendiente de verificación del Dueño.
  const metodos: MetodoPago[] = ['Efectivo', 'Transferencia']

  const registrar = async (): Promise<void> => {
    if (guardando) return
    if (metodo === 'Efectivo' && recibido < importe) return setError(`El cobro es de ${dinero(importe)}.`)
    setGuardando(true)
    setError('')
    try {
      if (modo.tipo === 'previo') {
        const r = await registrarSesion(modo.cotizacion, { metodoPago: metodo })
        if (r.estadoSesion === 'PendientePago') {
          setAviso('Transferencia registrada. La sesión inicia cuando el Dueño la verifique.')
          setTimeout(() => onListo(), 1800)
          return
        }
        onListo(r.claveSesionJuego)
      } else {
        await finalizarSesion(modo.claveSesion, {
          metodoPago: metodo,
          totalConfirmado: importe,
          montoRecibido: recibido
        })
        onListo()
      }
    } catch (e) {
      setError(mensajeError(e, 'No se pudo registrar el pago.'))
    } finally {
      setGuardando(false)
    }
  }

  const c = modo.tipo === 'previo' ? modo.cotizacion : null
  const subtitulo =
    modo.tipo === 'previo'
      ? `${c!.modalidad}${c!.duracionMinutos ? ` · ${c!.duracionMinutos / 60} horas` : ''} · ${c!.cantidadControles} controles`
      : `Tiempo total ${reloj(modo.cierre.tiempoEfectivoSegundos)} · ${modo.cierre.horasCobradas} h cobradas`

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <PageHeader
          title={modo.tipo === 'previo' ? 'Registrar pago · pago previo' : 'Registrar pago · cierre de sesión'}
          subtitle="Mismo módulo de cobro; datos asociados de solo lectura"
        />
        <Panel className="p-4">
          <p className="text-[11px] tracking-wide text-muted-foreground uppercase">Operación: sesión</p>
          <p className="text-sm font-semibold text-amber-500">
            {modo.tipo === 'previo' ? 'Pago previo · fijo / promoción' : 'Cobro al finalizar'}
          </p>
        </Panel>
      </div>

      <Panel className="mb-6 space-y-4 p-5">
        <p className="text-sm font-semibold">
          {nombreConsola(consola.numeroConsola)} · {consola.tipoConsola} · {subtitulo}
        </p>
        <div className="grid gap-3 sm:grid-cols-3">
          {modo.tipo === 'cierre' ? (
            <>
              <Cifra etiqueta="Importe por horas" valor={dinero(modo.cierre.importeHoras)} />
              <Cifra etiqueta="Controles extra" valor={dinero(modo.cierre.importeControlesExtra)} />
            </>
          ) : (
            <>
              <Cifra etiqueta="Cargo base" valor={dinero(c!.precioBase ?? 0)} />
              <Cifra
                etiqueta="Controles extra"
                valor={c!.controlesExtra > 0 ? `${c!.controlesExtra} · ${dinero(c!.precioControlesExtra)}` : '0'}
              />
            </>
          )}
          <Cifra etiqueta="Pago actual" valor={dinero(importe)} color="text-emerald-500" />
        </div>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-[1.5fr_1fr]">
        <Panel className="space-y-4 p-5">
          <h2 className="text-sm font-bold uppercase">Datos del movimiento</h2>
          <div>
            <p className="mb-2 text-xs text-muted-foreground">Monto recibido</p>
            <input
              inputMode="decimal"
              disabled={metodo === 'Transferencia'}
              value={metodo === 'Transferencia' ? String(importe) : recibidoTexto}
              onChange={(e) => {
                setRecibidoTexto(e.target.value.replace(/[^\d.]/g, ''))
                setError('')
              }}
              className="h-14 w-full rounded-xl bg-secondary px-4 text-2xl font-bold outline-none"
            />
          </div>
          <p className="text-xs text-muted-foreground">Método de pago · elegir uno por movimiento</p>
          <div className="grid grid-cols-2 gap-3">
            {metodos.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMetodo(m)}
                className={cn(
                  'h-12 rounded-xl border text-left text-sm font-semibold px-4',
                  metodo === m ? 'border-primary bg-primary/15 text-primary' : 'border-border bg-secondary'
                )}
              >
                {m}
              </button>
            ))}
          </div>
          <p className="text-xs text-amber-500">Transferencia: verificación exclusiva del Dueño</p>
        </Panel>

        <Panel className="h-fit space-y-4 p-5">
          <h2 className="text-sm font-bold uppercase">Estado y resultado</h2>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Cambio a entregar</span>
            <span className="font-semibold">{dinero(cambio)}</span>
          </div>
          <div className="rounded-xl border border-emerald-500/60 bg-emerald-500/10 p-4">
            <p className="text-xs text-emerald-500 uppercase">Saldo posterior al registro</p>
            <p className="text-3xl font-bold text-emerald-500">$0.00</p>
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          {aviso && <p className="text-sm text-amber-500">{aviso}</p>}
        </Panel>
      </div>

      <div className="mt-6 flex flex-wrap gap-4">
        <DemoButton className="w-fit" onClick={() => void registrar()}>
          {guardando
            ? 'Registrando…'
            : modo.tipo === 'previo'
              ? 'Registrar pago e iniciar'
              : 'Cobrar y finalizar'}
        </DemoButton>
        <DemoButton secondary className="w-fit" onClick={onCancelar}>
          {modo.tipo === 'previo' ? 'Cancelar · volver al resumen' : 'Cancelar · volver a la sesión'}
        </DemoButton>
      </div>
    </>
  )
}
