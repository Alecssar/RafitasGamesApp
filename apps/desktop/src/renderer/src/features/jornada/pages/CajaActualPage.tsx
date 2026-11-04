import { useCallback, useEffect, useState } from 'react'
import { ChevronRight, Coins, Wallet } from 'lucide-react'
import { DemoButton, PageHeader, Panel, StatCard } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'
import { esCancelacion, horaLocal, mensajeError } from '@/lib/api'
import {
  obtenerMovimientos,
  obtenerPrecortePendiente,
  obtenerResumenCaja,
  registrarRetiro as registrarRetiroApi,
  type CorteDetalleDto,
  type ResumenCajaDto
} from '../services/cajaApi'
import { AperturaJornadaPage } from './AperturaJornadaPage'
import { PrecortePage } from './PrecortePage'

type Vista = 'resumen' | 'apertura' | 'precorte'
type Movimiento = {
  hora: string
  tipo: 'Cobro' | 'Retiro' | 'Transferencia'
  motivo: string
  monto: number
}

const LONGITUD_MAXIMA_MOTIVO = 200

const redondear = (n: number): number => Math.round(n * 100) / 100

const plano = (n: number): string => `$${n.toFixed(2)}`

const dinero = (n: number): string =>
  `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`

const formatoMonto = (n: number): string => {
  const abs = Math.abs(n)
  return `${n > 0 ? '+' : '-'}$${abs % 1 === 0 ? abs : abs.toFixed(2)}`
}

// Solo dígitos y un punto, con máximo 2 decimales
const limpiarMonto = (valor: string): string => {
  const limpio = valor.replace(/[^\d.]/g, '')
  const [entero, ...decimales] = limpio.split('.')
  return decimales.length ? `${entero}.${decimales.join('').slice(0, 2)}` : entero
}

const campo = 'h-12 w-full rounded-xl bg-secondary px-4 text-sm outline-none'
const etiqueta = 'mb-2 text-xs text-muted-foreground'

export function CajaActualPage(): React.JSX.Element {
  const [vista, setVista] = useState<Vista>('resumen')
  const [resumen, setResumen] = useState<ResumenCajaDto | null>(null)
  const [precorte, setPrecorte] = useState<CorteDetalleDto | null>(null)
  const [movimientos, setMovimientos] = useState<Movimiento[]>([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  const [errorApi, setErrorApi] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [monto, setMonto] = useState('')
  const [motivo, setMotivo] = useState('')
  const [observacion, setObservacion] = useState('')
  const [intento, setIntento] = useState(false)
  const [registrado, setRegistrado] = useState(false)

  // Trae el resumen y los movimientos de la jornada abierta
  const cargar = useCallback(async (signal?: AbortSignal): Promise<void> => {
    setCargando(true)
    setErrorCarga('')
    try {
      const datos = await obtenerResumenCaja(signal)
      setResumen(datos)
      if (datos) {
        // Si ya hay precorte pendiente, ya no se permiten retiros
        setPrecorte(await obtenerPrecortePendiente(signal))
        const lista = (await obtenerMovimientos(signal)) ?? []
        setMovimientos(
          lista.map((m) => ({
            hora: horaLocal(m.fechaHora),
            tipo: m.tipo,
            motivo: m.motivo,
            monto: m.monto
          }))
        )
      } else {
        setPrecorte(null)
        setMovimientos([])
      }
    } catch (e) {
      if (esCancelacion(e)) return
      setErrorCarga(mensajeError(e, 'No se pudo cargar la caja.'))
    } finally {
      if (!signal?.aborted) setCargando(false)
    }
  }, [])

  // Se recarga cada vez que se regresa al resumen (por ejemplo, después de abrir la jornada)
  useEffect(() => {
    if (vista !== 'resumen') return
    const control = new AbortController()
    void cargar(control.signal)
    return () => control.abort()
  }, [vista, cargar])

  const hayJornada = resumen !== null
  const efectivo = resumen?.efectivoEsperado ?? 0
  const retiros = resumen?.totalRetirado ?? 0
  const montoNum = Number(monto) || 0
  const despues = redondear(efectivo - montoNum)
  const motivoCompleto = [motivo.trim(), observacion.trim()].filter(Boolean).join(' · ')

  const error = !hayJornada
    ? 'Primero abre la jornada.'
    : precorte
      ? 'Ya se generó el precorte. Espera a que el dueño cierre la jornada.'
      : montoNum <= 0
        ? 'Ingresa un monto mayor a $0.'
        : montoNum > efectivo
          ? 'El retiro no puede ser mayor al efectivo en caja.'
          : motivo.trim() === ''
            ? 'Escribe el motivo del retiro.'
            : motivoCompleto.length > LONGITUD_MAXIMA_MOTIVO
              ? `Motivo y observación no pueden pasar de ${LONGITUD_MAXIMA_MOTIVO} caracteres.`
              : null

  const registrarRetiro = async (): Promise<void> => {
    if (guardando) return
    setRegistrado(false)
    setErrorApi('')
    if (error) {
      setIntento(true)
      return
    }
    setGuardando(true)
    try {
      // La observación se guarda junto con el motivo (el backend solo tiene un campo)
      await registrarRetiroApi(montoNum, motivoCompleto)
      setMonto('')
      setMotivo('')
      setObservacion('')
      setIntento(false)
      setRegistrado(true)
      await cargar()
    } catch (e) {
      setErrorApi(mensajeError(e, 'No se pudo registrar el retiro.'))
    } finally {
      setGuardando(false)
    }
  }

  if (vista === 'apertura') return <AperturaJornadaPage onVolver={() => setVista('resumen')} />
  if (vista === 'precorte') return <PrecortePage onVolver={() => setVista('resumen')} />

  return (
    <>
      <PageHeader
        title="Jornada / Caja actual"
        subtitle="Resumen de fondos, ingresos, transferencias y retiros"
      />
      <div className="mb-4 flex gap-3">
        {!hayJornada && !cargando && !errorCarga && (
          <DemoButton onClick={() => setVista('apertura')}>Apertura de jornada</DemoButton>
        )}
        {hayJornada && (
          <DemoButton onClick={() => setVista('precorte')}>
            {precorte ? 'Ver precorte' : 'Precorte'}
          </DemoButton>
        )}
      </div>
      {cargando && !resumen && <p className="mb-4 text-sm text-muted-foreground">Cargando caja…</p>}
      {errorCarga && (
        <div className="mb-4 flex items-center gap-4">
          <p className="text-sm text-red-500">{errorCarga}</p>
          <DemoButton secondary className="w-40" onClick={() => void cargar()}>
            Reintentar
          </DemoButton>
        </div>
      )}
      {!cargando && !errorCarga && !hayJornada && (
        <p className="mb-4 text-sm text-amber-500">
          No hay jornada abierta. Usa “Apertura de jornada” para empezar el día.
        </p>
      )}
      {precorte && (
        <p className="mb-4 text-sm text-amber-500">
          Precorte {precorte.folio} enviado. Ya no se pueden registrar retiros; falta que el dueño
          cierre la jornada desde la app móvil.
        </p>
      )}
      <div className="mb-7 grid grid-cols-2 gap-5 xl:mt-14 xl:grid-cols-4">
        <StatCard
          label="Fondo inicial"
          value={plano(resumen?.fondoInicial ?? 0)}
          note="Efectivo al inicio de la jornada"
        />
        <StatCard
          label="Cobros en efectivo"
          value={plano(resumen?.cobrosEfectivo ?? 0)}
          note="Ingresos por uso de consolas"
          tone="green"
        />
        <StatCard
          label="TRANSFERENCIAS"
          value={plano(resumen?.transferencias ?? 0)}
          note="Pagos por transferencias"
          tone="amber"
        />
        <StatCard
          label="Retiros acumulados"
          value={plano(retiros)}
          note="Total de retiros de la jornada"
          tone="red"
        />
      </div>
      <div className="grid gap-7 xl:grid-cols-[1.2fr_1fr] 2xl:grid-cols-[1.3fr_1fr]">
        <section>
          <h2 className="text-2xl font-bold">Movimientos recientes</h2>
          <p className="mt-2 mb-5 text-muted-foreground">Cobros y retiros de la jornada</p>
          <Panel className="overflow-x-auto p-2 xl:p-2">
            <table className="w-full min-w-[440px] border-separate border-spacing-2 text-center text-sm">
              <thead className="text-muted-foreground">
                <tr>
                  {['Hora de registro', 'Tipo de operación', 'Motivo o razón', 'Monto'].map(
                    (label) => (
                      <th key={label} className="pb-2">
                        {label}
                      </th>
                    )
                  )}
                </tr>
              </thead>
              <tbody>
                {movimientos.length === 0 && (
                  <tr>
                    <td colSpan={4} className="px-3 py-6 text-muted-foreground">
                      Sin movimientos en esta jornada.
                    </td>
                  </tr>
                )}
                {movimientos.map((m, index) => (
                  <tr key={index}>
                    <td className="rounded-xl bg-secondary px-3 py-3 text-muted-foreground">
                      {m.hora}
                    </td>
                    <td className="rounded-xl bg-secondary px-3 py-3">{m.tipo}</td>
                    <td className="rounded-xl bg-secondary px-3 py-3">{m.motivo}</td>
                    <td
                      className={cn(
                        'rounded-xl bg-secondary px-3 py-3',
                        m.tipo === 'Retiro'
                          ? 'text-primary'
                          : m.tipo === 'Transferencia'
                            ? 'text-amber-500'
                            : 'text-emerald-500'
                      )}
                    >
                      {formatoMonto(m.monto)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
          <h2 className="mt-5 text-2xl font-bold">Movimientos recientes</h2>
          <p className="mt-1 mb-4 text-muted-foreground">Resumen de la jornada</p>
          <Panel className="grid gap-4 sm:grid-cols-2">
            <Panel className="flex gap-3 p-3">
              <Wallet className="mt-2 size-9 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Total esperado</p>
                <p className="text-3xl font-bold">
                  {plano(efectivo + (resumen?.transferencias ?? 0))}
                </p>
                <p className="mt-2 text-xs text-muted-foreground">
                  Efectivo en caja + transferencias de la jornada
                </p>
              </div>
            </Panel>
            <Panel className="flex gap-3 p-3">
              <Coins className="mt-2 size-9 shrink-0 text-amber-500" />
              <div>
                <p className="text-xs text-muted-foreground">Efectivo en caja</p>
                <p className="text-3xl font-bold">{plano(efectivo)}</p>
                <p className="mt-2 text-xs text-muted-foreground">Disponible actualmente</p>
              </div>
            </Panel>
          </Panel>
        </section>
        <section>
          <h2 className="text-2xl font-bold">Registrar retiro</h2>
          <p className="mt-2 mb-5 text-muted-foreground">Salida de efectivo durante la jornada</p>
          {precorte ? (
            <Panel className="space-y-2 p-5 xl:p-5">
              <p className="font-semibold text-amber-500">Retiros bloqueados</p>
              <p className="text-sm text-muted-foreground">
                El efectivo ya se contó en el precorte {precorte.folio}. Cuando el dueño cierre la
                jornada podrás abrir una nueva.
              </p>
            </Panel>
          ) : (
            <Panel className="space-y-4 p-5 xl:p-5">
              <div>
                <p className={etiqueta}>Monto</p>
                <input
                  inputMode="decimal"
                  value={monto}
                  onChange={(e) => {
                    setMonto(limpiarMonto(e.target.value))
                    setRegistrado(false)
                  }}
                  placeholder="$0.00"
                  className={campo}
                />
              </div>
              <div>
                <p className={etiqueta}>Motivo</p>
                <input
                  value={motivo}
                  onChange={(e) => {
                    setMotivo(e.target.value)
                    setRegistrado(false)
                  }}
                  placeholder="Ej. Compra de pilas"
                  className={campo}
                />
              </div>
              <div>
                <p className={etiqueta}>Observación</p>
                <input
                  value={observacion}
                  onChange={(e) => setObservacion(e.target.value)}
                  placeholder="Opcional"
                  className={campo}
                />
              </div>
              <Panel className="my-7 flex items-center justify-between gap-2 text-center">
                <div>
                  <p className="text-sm text-muted-foreground">Efectivo actual</p>
                  <p className="mt-2 text-2xl font-bold">{dinero(efectivo)}</p>
                </div>
                <ChevronRight className="shrink-0 text-muted-foreground" />
                <div>
                  <p className="text-sm text-muted-foreground">Efectivo después del retiro</p>
                  <p
                    className={cn(
                      'mt-2 text-2xl font-bold',
                      despues < 0 ? 'text-red-500' : 'text-orange-500'
                    )}
                  >
                    {dinero(despues)}
                  </p>
                </div>
              </Panel>
              {intento && error && (
                <p role="alert" className="text-xs text-red-500">
                  {error}
                </p>
              )}
              {errorApi && (
                <p role="alert" className="text-xs text-red-500">
                  {errorApi}
                </p>
              )}
              {registrado && (
                <p role="status" className="text-xs text-emerald-500">
                  Retiro registrado correctamente.
                </p>
              )}
              <DemoButton className="pb-7" onClick={() => void registrarRetiro()}>
                {guardando ? 'Guardando…' : 'Registrar retiro'}
              </DemoButton>
            </Panel>
          )}
        </section>
      </div>
    </>
  )
}
