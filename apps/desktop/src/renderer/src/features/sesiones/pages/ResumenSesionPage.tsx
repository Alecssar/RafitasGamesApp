import { useState } from 'react'
import { DemoButton, PageHeader, Panel } from '@/components/ui/desktop-ui'
import { mensajeError } from '@/lib/api'
import {
  dinero,
  nombreConsola,
  registrarSesion,
  type ConsolaDto,
  type CotizacionDto
} from '../services/sesionesApi'

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }): React.JSX.Element {
  return (
    <div>
      <p className="mb-2 text-xs text-muted-foreground">{etiqueta}</p>
      <div className="flex h-12 w-full items-center rounded-xl bg-secondary px-4 text-sm">{valor}</div>
    </div>
  )
}

export function ResumenSesionPage({
  cotizacion: c,
  consola,
  claveDesvelada,
  onEditar,
  onPagar,
  onIniciada,
  onVolver
}: {
  cotizacion: CotizacionDto
  consola: ConsolaDto
  claveDesvelada?: number
  onEditar: () => void
  onPagar: () => void
  onIniciada: (claveSesion: number) => void
  onVolver: () => void
}): React.JSX.Element {
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  // Fijo y Promoción se pagan antes; la desvelada ya viene pagada.
  const requierePago = c.requierePagoPrevio && !claveDesvelada

  const confirmar = async (): Promise<void> => {
    if (requierePago) return onPagar()
    if (guardando) return
    setGuardando(true)
    setError('')
    try {
      const r = await registrarSesion(c, { claveDesvelada: claveDesvelada ?? null })
      onIniciada(r.claveSesionJuego)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo iniciar la sesión.'))
    } finally {
      setGuardando(false)
    }
  }

  const total =
    c.modalidad === 'Abierto'
      ? `${dinero(c.precioHoraAplicado ?? 0)} por hora${c.controlesExtra > 0 ? ` + ${dinero(c.precioControlesExtra)} controles extra` : ''}`
      : dinero(c.montoAnticipo ?? c.precioBase ?? 0) +
        (c.controlesExtra > 0 ? ` + ${dinero(c.precioControlesExtra)} controles extra al finalizar` : '')

  return (
    <>
      <PageHeader title="Resumen de sesión" subtitle="Confirmar en lectura la configuración seleccionada" />

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <Panel className="space-y-4 p-5">
          <Dato etiqueta="Consola" valor={`${nombreConsola(consola.numeroConsola)} · ${consola.tipoConsola}`} />
          <Dato etiqueta="Modalidad" valor={c.modalidad === 'Abierto' ? 'Tiempo abierto' : c.modalidad} />
          <Dato
            etiqueta="Cantidad de controles"
            valor={`${Math.min(c.cantidadControles, c.controlesIncluidos)} incluidos y ${c.controlesExtra} extras`}
          />
          <Dato etiqueta="Duración" valor={c.duracionMinutos ? `${c.duracionMinutos / 60} horas` : 'Sin límite'} />
          <Dato
            etiqueta="Condición"
            valor={claveDesvelada ? 'Pagada con la desvelada' : requierePago ? 'Pago previo requerido' : 'Pago al terminar'}
          />
          <Dato etiqueta="Total calculado" valor={claveDesvelada ? '$0.00 · ya pagado' : total} />
        </Panel>

        <Panel className="h-fit space-y-4 p-5">
          <h2 className="text-xs font-bold tracking-wide text-amber-500 uppercase">Acciones disponibles</h2>
          <DemoButton onClick={onEditar}>Editar configuración</DemoButton>
          <DemoButton secondary onClick={() => void confirmar()}>
            {guardando ? 'Iniciando…' : requierePago ? 'Registrar pago' : 'Confirmar inicio'}
          </DemoButton>
          <DemoButton onClick={onVolver}>Volver</DemoButton>
          {error && <p className="text-sm text-red-500">{error}</p>}
        </Panel>
      </div>
    </>
  )
}
