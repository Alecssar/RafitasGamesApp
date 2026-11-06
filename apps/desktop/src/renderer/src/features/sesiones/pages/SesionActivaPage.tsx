import { useCallback, useEffect, useState } from 'react'
import { DemoButton, PageHeader, Panel } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'
import { esCancelacion, mensajeError } from '@/lib/api'
import { PausarIncidenciaModal } from './PausarIncidenciaModal'
import { CambiarConsolaModal, type ConsolaDestino } from './CambiarConsolaModal'
import { FinalizarSesionModal } from './FinalizarSesionModal'
import { AgregarControlesModal } from './AgregarControlesModal'
import {
  agregarControles,
  cambiarConsola,
  cotizarCierre,
  cotizarControles,
  finalizarSesion,
  nombreConsola,
  obtenerMonitoreo,
  opcionesCambio,
  pausarSesion,
  reanudarSesion,
  reloj,
  serieDe,
  type CierreDto,
  type ConsolaDto,
  type MonitoreoDto,
  type OpcionesCambioDto
} from '../services/sesionesApi'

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
        {etiqueta && <p className="mb-2 text-[11px] tracking-wide text-muted-foreground uppercase">{etiqueta}</p>}
        <p className="text-2xl font-bold">{valor}</p>
        {extra && <p className="mt-2 text-xs text-muted-foreground">{extra}</p>}
      </div>
      <p className={cn('text-xs font-semibold', colorNota)}>{nota}</p>
    </Panel>
  )
}

export function SesionActivaPage({
  claveSesion,
  consola: consolaInicial,
  onCobrarCierre,
  onFinalizada,
  onVolver
}: {
  claveSesion: number
  consola: ConsolaDto
  onCobrarCierre: (cierre: CierreDto, consola: ConsolaDto) => void
  onFinalizada: () => void
  onVolver: () => void
}): React.JSX.Element {
  const [consola, setConsola] = useState(consolaInicial)
  const [datos, setDatos] = useState<MonitoreoDto | null>(null)
  const [segundos, setSegundos] = useState(0)
  const [error, setError] = useState('')
  const [ocupado, setOcupado] = useState(false)
  const [modalPausa, setModalPausa] = useState(false)
  const [modalControles, setModalControles] = useState(false)
  const [cambio, setCambio] = useState<OpcionesCambioDto | null>(null)
  const [cierre, setCierre] = useState<CierreDto | null>(null)
  const [aviso, setAviso] = useState('')
  // Fijo / Promoción: cobro de controles extra antes de agregarlos.
  const [cobroControles, setCobroControles] = useState<{ agregar: number; importe: number } | null>(null)

  const abierto = datos?.modalidad === 'Abierto'
  const pausada = datos?.estadoSesion === 'Pausada'
  // En fijo/promoción el reloj muestra el tiempo restante; en abierto, el transcurrido.
  const cuentaRegresiva = datos?.tiempoRestanteSegundos !== null && datos?.tiempoRestanteSegundos !== undefined

  const refrescar = useCallback(
    async (signal?: AbortSignal): Promise<void> => {
      try {
        const m = await obtenerMonitoreo(claveSesion, signal)
        setDatos(m)
        setSegundos(m.tiempoRestanteSegundos ?? m.tiempoEfectivoSegundos)
        setError('')
      } catch (e) {
        if (!esCancelacion(e)) setError(mensajeError(e, 'No se pudo consultar la sesión.'))
      }
    },
    [claveSesion]
  )

  // Datos reales cada 20 s; entre consultas el reloj avanza localmente.
  useEffect(() => {
    const control = new AbortController()
    void refrescar(control.signal)
    const id = setInterval(() => void refrescar(control.signal), 20000)
    return () => {
      control.abort()
      clearInterval(id)
    }
  }, [refrescar])

  useEffect(() => {
    if (!datos || pausada || datos.estadoSesion !== 'Activa') return
    const id = setInterval(() => setSegundos((s) => (cuentaRegresiva ? Math.max(0, s - 1) : s + 1)), 1000)
    return () => clearInterval(id)
  }, [datos, pausada, cuentaRegresiva])

  const ejecutar = async (accion: () => Promise<unknown>, mensaje: string): Promise<boolean> => {
    if (ocupado) return false
    setOcupado(true)
    setError('')
    try {
      await accion()
      await refrescar()
      return true
    } catch (e) {
      setError(mensajeError(e, mensaje))
      return false
    } finally {
      setOcupado(false)
    }
  }

  const abrirCambio = async (): Promise<void> => {
    try {
      setCambio(await opcionesCambio(claveSesion))
    } catch (e) {
      setError(mensajeError(e, 'No se pudieron consultar las consolas disponibles.'))
    }
  }

  const confirmarCambio = async (destino: ConsolaDestino): Promise<void> => {
    const elegida = cambio?.consolasDisponibles.find((c) => nombreConsola(c.numeroConsola) === destino.nombre)
    if (!cambio || !elegida) return
    const ok = await ejecutar(
      () => cambiarConsola(claveSesion, cambio.claveConsolaActual, elegida.claveConsola),
      'No se pudo cambiar la consola.'
    )
    if (ok)
      setConsola({
        claveConsola: elegida.claveConsola,
        numeroConsola: elegida.numeroConsola,
        tipoConsola: elegida.tipoConsola,
        estadoConsola: 'Ocupada'
      })
    setCambio(null)
  }

  const guardarControles = async (total: number): Promise<void> => {
    setModalControles(false)
    if (!datos) return
    const agregar = total - datos.cantidadControles
    if (agregar <= 0) return
    if (!abierto) {
      // Primero se cobra; el tiempo sigue corriendo.
      try {
        const cot = await cotizarControles(claveSesion, agregar)
        if (cot.importeAdicional > 0) {
          setCobroControles({ agregar, importe: cot.importeAdicional })
          return
        }
      } catch (e) {
        setError(mensajeError(e, 'No se pudo cotizar los controles.'))
        return
      }
    }
    await confirmarControles(agregar)
  }

  const confirmarControles = async (agregar: number, metodoPago?: 'Efectivo' | 'Transferencia'): Promise<void> => {
    if (!datos) return
    setCobroControles(null)
    let importe = 0
    const ok = await ejecutar(async () => {
      const cot = await cotizarControles(claveSesion, agregar)
      importe = cot.importeAdicional
      await agregarControles(claveSesion, {
        cantidadEsperada: datos.cantidadControles,
        cantidadAgregar: agregar,
        importeAdicionalConfirmado: cot.importeAdicional,
        metodoPago
      })
    }, 'No se pudieron agregar los controles.')
    if (ok && metodoPago)
      setAviso(
        `Controles agregados. Cobro de $${importe.toFixed(2)} ${metodoPago === 'Efectivo' ? 'en efectivo registrado en caja' : 'por transferencia (pendiente de verificar)'}.`
      )
  }

  const abrirFinalizar = async (): Promise<void> => {
    try {
      setCierre(await cotizarCierre(claveSesion))
    } catch (e) {
      setError(mensajeError(e, 'No se pudo calcular el cierre.'))
    }
  }

  // Si ya está pagada (fijo, promoción o desvelada) solo se cierra; si hay saldo, se cobra.
  const confirmarFinalizar = async (): Promise<void> => {
    if (!cierre) return
    if (cierre.total > 0) {
      onCobrarCierre(cierre, consola)
      return
    }
    setCierre(null)
    const ok = await ejecutar(
      () => finalizarSesion(claveSesion, { metodoPago: 'Efectivo', totalConfirmado: 0, montoRecibido: 0 }),
      'No se pudo finalizar la sesión.'
    )
    if (ok) onFinalizada()
  }

  const nombre = nombreConsola(consola.numeroConsola)
  const serie = serieDe(consola.tipoConsola)

  return (
    <>
      <PageHeader title="Detalle de sesión activa" subtitle="Control del tiempo" />

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <div className="space-y-6">
          <div className="rounded-2xl border border-red-500/60 bg-red-500/10 p-5">
            <div className="flex gap-3">
              <span className="rounded-lg border border-red-500/60 px-3 py-1 text-xs text-red-500">
                {datos?.estadoSesion === 'PendientePago' ? 'Pago pendiente' : pausada ? 'En pausa' : 'En uso'}
              </span>
              <button
                type="button"
                disabled={!datos || ocupado}
                onClick={() =>
                  pausada
                    ? void ejecutar(() => reanudarSesion(claveSesion), 'No se pudo reanudar.')
                    : setModalPausa(true)
                }
                className="rounded-lg border border-amber-500/60 bg-amber-500/10 px-6 py-1 text-xs font-semibold disabled:opacity-40"
              >
                {pausada ? 'Reanudar' : 'Pausar'}
              </button>
            </div>
            <p className="my-6 text-6xl font-extrabold tabular-nums">
              {datos?.claveDesvelada ? 'Desvelada' : datos ? reloj(segundos) : '--:--:--'}
            </p>
            <p className="text-xs text-muted-foreground">
              {datos?.claveDesvelada
                ? `Se libera sola a las ${datos.liberacionDesvelada ? new Date(datos.liberacionDesvelada).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }) : '9:00'} · ya pagada`
                : `${cuentaRegresiva ? 'Tiempo restante' : 'Tiempo transcurrido'} · Pausa detiene el tiempo`}
            </p>
          </div>

          <div>
            <p className="mb-3 text-xs text-muted-foreground">Detalles específicos</p>
            <div className="grid gap-6 sm:grid-cols-2">
              <Detalle valor={nombre} extra={consola.tipoConsola} nota="Asignación actual" colorNota="text-emerald-500" />
              <Detalle
                etiqueta="Controles"
                valor={String(datos?.cantidadControles ?? '—')}
                nota={abierto ? 'Agregar hasta 5 · extra al cierre' : 'Agregar hasta 5 · extra se cobra al momento'}
                colorNota="text-emerald-500"
              />
              <Detalle
                etiqueta="Modalidad"
                valor={datos ? (abierto ? 'Tiempo abierto' : datos.modalidad) : '—'}
                nota="No editable"
                colorNota="text-amber-500"
              />
              <Detalle
                etiqueta="Pago"
                valor={abierto ? 'Al finalizar' : 'Registrado'}
                nota={abierto ? 'Se cobra al terminar' : 'Cobro previo'}
                colorNota={abierto ? 'text-amber-500' : 'text-emerald-500'}
              />
            </div>
          </div>

          <p className="text-xs font-semibold text-amber-500">
            Se puede cambiar a cualquier consola libre (conserva tiempo y tarifa). Tiempo abierto cobra al terminar.
          </p>
          {error && <p className="text-sm text-red-500">{error}</p>}
          {aviso && <p className="text-sm text-emerald-500">{aviso}</p>}
        </div>

        <div>
          <p className="mb-3 text-xs text-muted-foreground">Configuraciones permitidas de sesión activa</p>
          <Panel className="space-y-3 p-5">
            <DemoButton secondary onClick={() => (pausada ? undefined : setModalPausa(true))}>
              Pausa por incidencia ocurrida
            </DemoButton>
            <DemoButton secondary onClick={() => setModalControles(true)}>
              Agregar controles {abierto ? '' : '· se cobra al momento'}
            </DemoButton>
            <DemoButton secondary onClick={() => void abrirCambio()}>
              Cambiar consola
            </DemoButton>
            <DemoButton onClick={() => void abrirFinalizar()}>{ocupado ? 'Procesando…' : 'Finalizar sesión'}</DemoButton>
            <DemoButton secondary onClick={onVolver}>
              Volver a consolas
            </DemoButton>
          </Panel>
        </div>
      </div>

      {modalPausa && (
        <PausarIncidenciaModal
          consola={nombre}
          tiempo={reloj(segundos)}
          onConfirmar={() => {
            setModalPausa(false)
            void ejecutar(() => pausarSesion(claveSesion), 'No se pudo pausar.')
          }}
          onCancelar={() => setModalPausa(false)}
        />
      )}

      {cambio && (
        <CambiarConsolaModal
          actual={nombre}
          serieActual={serie}
          disponibles={cambio.consolasDisponibles.map((c) => ({
            nombre: nombreConsola(c.numeroConsola),
            serie: serieDe(c.tipoConsola)
          }))}
          onConfirmar={(d) => void confirmarCambio(d)}
          onCancelar={() => setCambio(null)}
        />
      )}

      {cierre && (
        <FinalizarSesionModal
          consola={nombre}
          serie={serie}
          tiempoTotal={reloj(cierre.tiempoEfectivoSegundos)}
          total={cierre.total}
          onCobrar={() => void confirmarFinalizar()}
          onCancelar={() => setCierre(null)}
        />
      )}

      {cobroControles && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-6" onClick={() => setCobroControles(null)}>
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-background p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="text-2xl font-bold">Cobrar controles extra</h2>
            <p className="text-sm text-muted-foreground">
              {cobroControles.agregar} control(es) extra · el tiempo sigue corriendo.
            </p>
            <p className="text-4xl font-extrabold">${cobroControles.importe.toFixed(2)}</p>
            <div className="grid grid-cols-2 gap-3">
              <DemoButton onClick={() => void confirmarControles(cobroControles.agregar, 'Efectivo')}>Efectivo</DemoButton>
              <DemoButton secondary onClick={() => void confirmarControles(cobroControles.agregar, 'Transferencia')}>
                Transferencia
              </DemoButton>
            </div>
            <DemoButton secondary onClick={() => setCobroControles(null)}>
              Cancelar
            </DemoButton>
          </div>
        </div>
      )}

      {modalControles && datos && (
        <AgregarControlesModal
          consola={nombre}
          serie={serie}
          controlesActuales={datos.cantidadControles}
          onGuardar={(n) => void guardarControles(n)}
          onCancelar={() => setModalControles(false)}
        />
      )}
    </>
  )
}
