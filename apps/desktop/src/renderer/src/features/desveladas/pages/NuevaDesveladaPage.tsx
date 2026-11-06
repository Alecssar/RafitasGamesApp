import { useEffect, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { DemoButton, PageHeader, Panel } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'
import { esCancelacion, mensajeError } from '@/lib/api'
import {
  dinero,
  nombreConsola,
  obtenerConsolas,
  obtenerTiposConsola,
  tipoCorto,
  type ConsolaDto,
  type TipoConsolaDto
} from '../../sesiones/services/sesionesApi'
import {
  cotizarDesvelada,
  fechaDesveladaHoy,
  registrarDesvelada,
  type CotizacionDesveladaDto,
  type FilaDesvelada
} from '../services/desveladasApi'

const MIN_PERSONAS = 1
const MAX_PERSONAS = 4

function Caja({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }): React.JSX.Element {
  return (
    <div className="rounded-xl bg-secondary p-3">
      <p className="text-[11px] text-muted-foreground">{etiqueta}</p>
      {children}
    </div>
  )
}

export function NuevaDesveladaPage({
  onCancelar,
  onRegistrada
}: {
  onCancelar: () => void
  /** La desvelada ya quedó guardada (Pendiente); sigue Registrar pago. */
  onRegistrada: (datos: { claveDesvelada: number; total: number }) => void
}): React.JSX.Element {
  const [consolas, setConsolas] = useState<ConsolaDto[]>([])
  const [cliente, setCliente] = useState('')
  const [telefono, setTelefono] = useState('')
  const [filas, setFilas] = useState<FilaDesvelada[]>([])
  const [cotizacion, setCotizacion] = useState<CotizacionDesveladaDto | null>(null)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [tipos, setTipos] = useState<TipoConsolaDto[]>([])
  const fecha = fechaDesveladaHoy()

  useEffect(() => {
    const control = new AbortController()
    obtenerTiposConsola(control.signal)
      .then(setTipos)
      .catch(() => setTipos([]))
    return () => control.abort()
  }, [])

  // Todas las consolas físicas: la desvelada es aparte de las sesiones de ahora,
  // el backend solo rechaza las que ya estén en otra desvelada de esa noche.
  useEffect(() => {
    const control = new AbortController()
    obtenerConsolas(control.signal)
      .then((l) => setConsolas([...l].sort((a, b) => a.numeroConsola - b.numeroConsola)))
      .catch((e) => {
        if (!esCancelacion(e)) setError(mensajeError(e, 'No se pudieron cargar las consolas.'))
      })
    return () => control.abort()
  }, [])

  // Total y anticipo mínimo los calcula la API
  // Se cotiza cuando todas las consolas tienen tipo elegido.
  const filasListas = filas.length > 0 && filas.every((f) => f.claveTipoConsola !== null)
  const clave = filasListas
    ? filas.map((f) => `${f.claveConsola}:${f.cantidadPersonas}:${f.claveTipoConsola}`).join(',')
    : ''
  useEffect(() => {
    if (!filasListas) return setCotizacion(null)
    const control = new AbortController()
    cotizarDesvelada(fecha, filas, control.signal)
      .then((c) => {
        setCotizacion(c)
        setError('')
      })
      .catch((e) => {
        if (esCancelacion(e)) return
        setCotizacion(null)
        setError(mensajeError(e, 'No se pudo calcular el total.'))
      })
    return () => control.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave])

  const usadas = new Set(filas.map((f) => f.claveConsola))
  const consolaDe = (c: number): ConsolaDto | undefined => consolas.find((x) => x.claveConsola === c)

  const agregar = (): void => {
    const libre = consolas.find((c) => !usadas.has(c.claveConsola))
    if (libre) setFilas([...filas, { claveConsola: libre.claveConsola, cantidadPersonas: 1, claveTipoConsola: null }])
  }
  const cambiar = (i: number, cambio: Partial<FilaDesvelada>): void =>
    setFilas(filas.map((f, j) => (j === i ? { ...f, ...cambio } : f)))

  const registrar = async (): Promise<void> => {
    if (guardando) return
    const tel = telefono.replace(/\D/g, '')
    if (!cliente.trim()) return setError('Escribe el nombre del cliente.')
    if (tel.length !== 10) return setError('El teléfono debe tener 10 dígitos.')
    if (filas.length === 0) return setError('Agrega al menos una consola física.')
    if (!filasListas) return setError('Elige si cada consola es Series S o Series X.')
    if (!cotizacion) return setError('Espera a que se calcule el total.')
    setGuardando(true)
    setError('')
    try {
      const r = await registrarDesvelada({
        nombreCliente: cliente.trim(),
        telefonoCliente: tel,
        fechaHoraProgramada: fecha,
        consolas: filas
      })
      onRegistrada({ claveDesvelada: r.claveDesvelada, total: r.total })
    } catch (e) {
      setError(mensajeError(e, 'No se pudo registrar la desvelada.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <PageHeader title="Registrar una nueva desvelada" subtitle="Distribuye personas por consola" />
      <div className="grid gap-5 xl:grid-cols-[1.9fr_1fr]">
        <div className="space-y-5">
          <Panel className="space-y-3 p-5">
            <div className="flex justify-between">
              <h2 className="text-sm font-bold">Datos de la reserva</h2>
              <span className="text-xs text-muted-foreground">Campos obligatorios</span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              <Caja etiqueta="Cliente/Responsable">
                <input
                  value={cliente}
                  onChange={(e) => setCliente(e.target.value)}
                  placeholder="Nombre del cliente"
                  className="mt-1 w-full bg-transparent text-sm outline-none"
                />
              </Caja>
              <Caja etiqueta="Teléfono de contacto">
                <input
                  value={telefono}
                  inputMode="numeric"
                  maxLength={10}
                  onChange={(e) => setTelefono(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="10 dígitos"
                  className="mt-1 w-full bg-transparent text-sm outline-none"
                />
              </Caja>
              <Caja etiqueta="Fecha desvelada">
                <p className="mt-1 text-sm font-semibold">Hoy · {new Date().toLocaleDateString('es-MX')}</p>
              </Caja>
              <Caja etiqueta="Hora de inicio">
                <p className="mt-1 text-sm font-semibold">21:00</p>
              </Caja>
            </div>
          </Panel>

          <Panel className="space-y-4 p-5">
            <div className="flex justify-between">
              <h2 className="text-sm font-bold">Distribución por consola</h2>
              <span className="rounded-lg border border-emerald-500/60 px-3 py-1 text-xs text-emerald-500">
                {cotizacion?.totalPersonas ?? 0} personas / {filas.length} consolas
              </span>
            </div>

            {filas.map((fila, i) => {
              const consola = consolaDe(fila.claveConsola)
              const linea = cotizacion?.consolas.find((l) => l.claveConsola === fila.claveConsola)
              return (
                <Panel key={i} className="p-4">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="font-bold">{consola ? nombreConsola(consola.numeroConsola) : 'Consola'}</h3>
                    <button
                      type="button"
                      onClick={() => setFilas(filas.filter((_, j) => j !== i))}
                      className="rounded-lg border border-red-500/60 px-3 py-1 text-xs text-red-500"
                    >
                      Quitar
                    </button>
                  </div>
                  <div className="grid gap-3 md:grid-cols-3">
                    <Caja etiqueta="Tipo de servicio">
                      <select
                        value={fila.claveTipoConsola ?? ''}
                        onChange={(e) => cambiar(i, { claveTipoConsola: Number(e.target.value) })}
                        className="mt-1 w-full appearance-none bg-transparent text-sm font-semibold outline-none [color-scheme:dark]"
                      >
                        <option value="" disabled>
                          Elegir S / X
                        </option>
                        {tipos.map((t) => (
                          <option key={t.claveTipoConsola} value={t.claveTipoConsola}>
                            {tipoCorto(t.nombre)}
                          </option>
                        ))}
                      </select>
                    </Caja>
                    <Caja etiqueta="Consola física específica">
                      <select
                        value={fila.claveConsola}
                        onChange={(e) => cambiar(i, { claveConsola: Number(e.target.value) })}
                        className="mt-1 w-full appearance-none bg-transparent text-sm font-semibold outline-none [color-scheme:dark]"
                      >
                        {consolas
                          .filter((c) => !usadas.has(c.claveConsola) || c.claveConsola === fila.claveConsola)
                          .map((c) => (
                            <option key={c.claveConsola} value={c.claveConsola}>
                              {nombreConsola(c.numeroConsola)}
                            </option>
                          ))}
                      </select>
                    </Caja>
                    <Caja etiqueta={`Personas · máximo ${MAX_PERSONAS}`}>
                      <div className="mt-1 flex items-center gap-3">
                        <button
                          type="button"
                          disabled={fila.cantidadPersonas <= MIN_PERSONAS}
                          onClick={() => cambiar(i, { cantidadPersonas: fila.cantidadPersonas - 1 })}
                          className="flex size-7 items-center justify-center rounded-md bg-background disabled:opacity-40"
                        >
                          <Minus className="size-4" />
                        </button>
                        <span className="font-bold">{fila.cantidadPersonas}</span>
                        <button
                          type="button"
                          disabled={fila.cantidadPersonas >= MAX_PERSONAS}
                          onClick={() => cambiar(i, { cantidadPersonas: fila.cantidadPersonas + 1 })}
                          className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground disabled:opacity-40"
                        >
                          <Plus className="size-4" />
                        </button>
                      </div>
                    </Caja>
                  </div>
                  <div className="mt-3 flex justify-between text-xs">
                    <span className="text-muted-foreground">
                      {fila.cantidadPersonas} personas × {linea ? dinero(linea.precioPorPersona) : '—'} / persona
                    </span>
                    <span className="text-emerald-500">Subtotal {linea ? dinero(linea.subtotal) : '—'}</span>
                  </div>
                </Panel>
              )
            })}

            <button
              type="button"
              onClick={agregar}
              disabled={filas.length >= consolas.length}
              className="flex h-11 w-full items-center gap-2 rounded-xl bg-secondary px-4 text-sm font-semibold disabled:opacity-40"
            >
              <Plus className="size-4" /> Agregar otra consola física
            </button>
            <p className="text-xs text-amber-500">• Cada consola admite de 1 a 4 personas.</p>
          </Panel>
        </div>

        <div className="space-y-5">
          <Panel className="space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold tracking-wide uppercase">Resumen de desvelada</h2>
              <span
                className={cn(
                  'rounded-lg border px-3 py-1 text-xs',
                  cotizacion ? 'border-emerald-500/60 text-emerald-500' : 'border-amber-500/60 text-amber-500'
                )}
              >
                {cotizacion ? 'Calculado' : 'Por configurar'}
              </span>
            </div>
            <p className="text-4xl font-extrabold">{dinero(cotizacion?.total ?? 0)}</p>
            <p className="text-[11px] text-muted-foreground">Total calculado · Solo lectura</p>
            {cotizacion?.consolas.map((l) => (
              <div key={l.claveConsola} className="flex justify-between rounded-xl bg-secondary px-3 py-2 text-[11px]">
                <span>{nombreConsola(l.numeroConsola)}</span>
                <span className="text-muted-foreground">
                  {l.cantidadPersonas} × {dinero(l.precioPorPersona)}
                </span>
                <span className="text-emerald-500">{dinero(l.subtotal)}</span>
              </div>
            ))}
          </Panel>

          <Panel className="space-y-2 p-5">
            <h2 className="text-xs font-bold tracking-wide text-amber-500 uppercase">Anticipo requerido · 30 % mínimo</h2>
            <p className="text-4xl font-extrabold">{dinero(cotizacion?.anticipoMinimo ?? 0)}</p>
            <div className="flex justify-between text-[11px]">
              <span className="text-muted-foreground">Saldo pendiente</span>
              <span>{dinero(cotizacion?.total ?? 0)}</span>
            </div>
          </Panel>

          <Panel className="space-y-3 p-5">
            <h2 className="text-xs font-bold tracking-wide uppercase">Siguiente paso</h2>
            {error && <p className="text-sm text-red-500">{error}</p>}
            <DemoButton onClick={() => void registrar()}>
              {guardando ? 'Guardando…' : 'Continuar a registrar pago'}
            </DemoButton>
            <DemoButton secondary onClick={onCancelar}>
              Cancelar configuración
            </DemoButton>
          </Panel>
        </div>
      </div>
    </>
  )
}
