import { useEffect, useState } from 'react'
import { Bell, Boxes, FileText } from 'lucide-react'
import { DemoButton, PageHeader, Panel, StatCard } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'
import { esCancelacion, mensajeError } from '@/lib/api'
import {
  generarPrecorte,
  obtenerPrecortePendiente,
  obtenerResumenCaja,
  type CorteDetalleDto,
  type ResumenCajaDto
} from '../services/cajaApi'

type Equipo = { clave: number; nombre: string; sistema: number }

const dinero = (n: number): string =>
  `${n < 0 ? '-' : ''}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2 })}`

// Solo dígitos y un punto, con máximo 2 decimales
const limpiarMonto = (valor: string): string => {
  const limpio = valor.replace(/[^\d.]/g, '')
  const [entero, ...decimales] = limpio.split('.')
  return decimales.length ? `${entero}.${decimales.join('').slice(0, 2)}` : entero
}

const celda = 'flex h-11 items-center justify-center rounded-xl bg-secondary px-3 text-sm'

function Fila({
  titulo,
  detalle,
  valor,
  className
}: {
  titulo: string
  detalle: string
  valor: string
  className?: string
}): React.JSX.Element {
  return (
    <div>
      <p className="mb-2 text-xs text-muted-foreground">{titulo}</p>
      <div
        className={cn('flex items-center justify-between rounded-xl bg-secondary px-4 py-3', className)}
      >
        <span className="text-sm text-muted-foreground">{detalle}</span>
        <span className="text-2xl font-bold">{valor}</span>
      </div>
    </div>
  )
}

export function PrecortePage({ onVolver }: { onVolver: () => void }): React.JSX.Element {
  const [resumen, setResumen] = useState<ResumenCajaDto | null>(null)
  const [pendiente, setPendiente] = useState<CorteDetalleDto | null>(null)
  const [equipos, setEquipos] = useState<Equipo[]>([])
  const [contadoTexto, setContadoTexto] = useState('')
  const [fisicos, setFisicos] = useState<string[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  // Resumen de la jornada abierta y, si ya se generó, el precorte pendiente
  useEffect(() => {
    const control = new AbortController()
    const signal = control.signal
    const cargar = async (): Promise<void> => {
      try {
        const [datos, corte] = await Promise.all([
          obtenerResumenCaja(signal),
          obtenerPrecortePendiente(signal)
        ])
        setResumen(datos)
        setPendiente(corte)
        // "Sistema" = lo que se contó al abrir la jornada
        const lista = (datos?.conteoInicial ?? []).map((a) => ({
          clave: a.claveTipoArticulo,
          nombre: a.nombre,
          sistema: a.cantidad
        }))
        setEquipos(lista)
        setFisicos(lista.map((e) => String(e.sistema)))
      } catch (e) {
        if (esCancelacion(e)) return
        setError(mensajeError(e, 'No se pudo cargar la información del precorte.'))
      } finally {
        if (!signal.aborted) setCargando(false)
      }
    }
    void cargar()
    return () => control.abort()
  }, [])

  // Si ya hay precorte, se muestran sus datos (solo lectura)
  const esperado = pendiente?.efectivoEsperado ?? resumen?.efectivoEsperado ?? 0
  const transferencias = pendiente?.transferencias ?? resumen?.transferencias ?? 0
  const retirosTotal = pendiente?.totalRetirado ?? resumen?.totalRetirado ?? 0
  const contado = pendiente ? pendiente.efectivoContado : Number(contadoTexto) || 0
  const diferencia = pendiente ? pendiente.diferencia : Math.round((contado - esperado) * 100) / 100
  const filasConteo: Equipo[] = pendiente
    ? pendiente.conteo.map((c) => ({ clave: c.claveTipoArticulo, nombre: c.nombre, sistema: c.cantidadSistema }))
    : equipos
  const valoresFisicos: string[] = pendiente
    ? pendiente.conteo.map((c) => String(c.cantidadFisica))
    : fisicos
  const diferencias = filasConteo.map((e, i) => (Number(valoresFisicos[i]) || 0) - e.sistema)
  const equiposConDiferencia = diferencias.filter((d) => d !== 0).length
  const soloLectura = pendiente !== null || resumen === null

  const generar = async (): Promise<void> => {
    if (guardando || soloLectura) return
    const cantidades = fisicos.map((v) => Number(v))
    const msg =
      contadoTexto === '' || !Number.isFinite(Number(contadoTexto)) || Number(contadoTexto) < 0
        ? 'Escribe el efectivo contado en caja.'
        : fisicos.some((v) => v === '') || cantidades.some((n) => !Number.isInteger(n) || n < 0)
          ? 'Captura el conteo físico de todo el equipo (números enteros).'
          : ''
    if (msg) return setError(msg)

    setGuardando(true)
    setError('')
    try {
      const corte = await generarPrecorte(
        Number(contadoTexto),
        equipos.map((e, i) => ({ claveTipoArticulo: e.clave, cantidad: cantidades[i] }))
      )
      setPendiente(corte)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo generar el precorte.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Precorte"
        subtitle="Diferencia de efectivo y entrega a revisión del Dueño"
      />
      {cargando && <p className="mb-4 text-sm text-muted-foreground">Cargando…</p>}
      {!cargando && !resumen && !pendiente && !error && (
        <p className="mb-4 text-sm text-amber-500">No hay jornada abierta. Abre la jornada primero.</p>
      )}
      {pendiente && (
        <p className="mb-4 text-sm text-emerald-500">
          Precorte {pendiente.folio} generado. Queda pendiente de revisión y cierre por el dueño.
        </p>
      )}

      {/* Tarjetas de resumen */}
      <div className="mb-6 grid grid-cols-2 gap-5 xl:grid-cols-4">
        <StatCard
          label="Efectivo esperado"
          value={dinero(esperado)}
          note="Fondo inicial + Cobros − Retiros"
        />
        <StatCard
          label="Efectivo contado"
          value={dinero(contado)}
          note="Captura manual del encargado"
          tone="green"
        />
        <StatCard
          label="Diferencias"
          value={dinero(diferencia)}
          note="Cálculo automático"
          tone="red"
        />
        <StatCard
          label="Equipo con diferencia"
          value={String(equiposConDiferencia)}
          note="Equipo con faltantes o sobrantes"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        {/* Columna izquierda */}
        <div className="space-y-6">
          <Panel className="p-5">
            <div className="mb-4 flex items-start gap-3">
              <div className="rounded-xl bg-secondary p-3">
                <FileText className="size-6 text-muted-foreground" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Preparación del precorte</h2>
                <p className="text-sm text-muted-foreground">
                  Captura el efectivo contado y realiza el conteo final del equipo de la sucursal
                </p>
              </div>
            </div>
            <Panel className="grid gap-4 p-4 sm:grid-cols-2">
              <div>
                <p className="mb-2 text-xs text-muted-foreground">Efectivo contado</p>
                <input
                  inputMode="decimal"
                  placeholder="$0.00"
                  disabled={soloLectura}
                  value={pendiente ? String(pendiente.efectivoContado) : contadoTexto}
                  onChange={(e) => {
                    setContadoTexto(limpiarMonto(e.target.value))
                    setError('')
                  }}
                  className="h-14 w-full rounded-xl bg-secondary px-4 text-2xl font-bold outline-none"
                />
              </div>
              <div className="flex items-center gap-3 rounded-xl bg-secondary p-4">
                <Bell className="size-5 shrink-0 text-primary" />
                <p className="text-xs text-muted-foreground">
                  Ingresa el total de efectivo contado en caja al momento de realizar el precorte.
                  Este monto no incluye todo tipo de efectivo.
                </p>
              </div>
            </Panel>
          </Panel>

          <Panel className="p-5">
            <div className="mb-4 flex items-start gap-3">
              <div className="rounded-xl bg-secondary p-3">
                <Boxes className="size-6 text-muted-foreground" />
              </div>
              <div>
                <h2 className="text-2xl font-bold">Conteo final de equipo</h2>
                <p className="text-sm text-muted-foreground">
                  Verifica el conteo físico de cada tipo de equipo contra el sistema
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="grid grid-cols-4 gap-2 pb-1 text-center text-xs text-muted-foreground">
                <span>Tipo de Equipo</span>
                <span>Existentes en Sistema</span>
                <span>Existentes en físico</span>
                <span>Equipo Faltante</span>
              </div>
              {filasConteo.map((equipo, i) => {
                const d = diferencias[i]
                return (
                  <div key={equipo.clave} className="grid grid-cols-4 gap-2">
                    <div className={cn(celda, 'justify-start text-muted-foreground')}>
                      {equipo.nombre}
                    </div>
                    <div className={celda}>{equipo.sistema} Sistema</div>
                    <input
                      type="number"
                      min={0}
                      disabled={soloLectura}
                      value={valoresFisicos[i]}
                      onChange={(e) => {
                        setFisicos(fisicos.map((v, j) => (j === i ? e.target.value.replace(/\D/g, '') : v)))
                        setError('')
                      }}
                      className={cn(celda, 'w-full text-center outline-none')}
                    />
                    <div
                      className={cn(
                        celda,
                        'border font-bold',
                        d === 0 && 'border-emerald-500/60 bg-emerald-500/10 text-emerald-500',
                        d < 0 && 'border-red-500/60 bg-red-500/10 text-red-500',
                        d > 0 && 'border-amber-500/60 bg-amber-500/10 text-amber-500'
                      )}
                    >
                      {d}
                    </div>
                  </div>
                )
              })}
            </div>
          </Panel>
        </div>

        {/* Columna derecha */}
        <Panel className="h-fit space-y-4 p-5">
          <Fila
            titulo="Efectivo esperado"
            detalle="Fondo inicial + Cobros − Retiros"
            valor={dinero(esperado)}
          />
          <Fila titulo="Efectivo contado" detalle="Total capturado" valor={dinero(contado)} />
          <Fila
            titulo="Transferencias"
            detalle="Pagos por transferencia (Registro por separado)"
            valor={dinero(transferencias)}
          />
          <Fila
            titulo="Retiros"
            detalle="Total de retiros de la jornada"
            valor={dinero(retirosTotal)}
          />
          <Fila
            titulo="Diferencia final"
            detalle="Contado - Esperado"
            valor={dinero(diferencia)}
            className={cn(
              diferencia < 0 && 'border border-red-500/60 bg-red-500/10 text-red-500'
            )}
          />
          <div className="flex justify-end">
            <span
              className={cn(
                'rounded-xl border px-4 py-2 text-xs',
                diferencia === 0
                  ? 'border-emerald-500/60 text-emerald-500'
                  : 'border-red-500/60 text-red-500'
              )}
            >
              {diferencia === 0 ? 'Sin diferencias' : 'Con diferencias'}
            </span>
          </div>
          <div className="flex items-start gap-3 rounded-xl border border-border p-4">
            <Bell className="mt-1 size-5 shrink-0 text-primary" />
            <ul className="list-disc pl-4 text-xs text-muted-foreground">
              <li>Las transferencias se registran por separado y no forman parte del efectivo en caja.</li>
              <li>El cierre oficial de la jornada es exclusivo del dueño.</li>
            </ul>
          </div>
        </Panel>
      </div>

      {error && (
        <p role="alert" className="mt-6 text-sm text-red-500">
          {error}
        </p>
      )}

      {/* Barra inferior */}
      <div className="mt-6 grid grid-cols-2 gap-4 xl:grid-cols-[1fr_auto]">
        <DemoButton secondary className="w-fit" onClick={onVolver}>
          Volver a caja
        </DemoButton>
        {!soloLectura && (
          <DemoButton className="xl:w-72" onClick={() => void generar()}>
            {guardando ? 'Generando…' : 'Generar precorte'}
          </DemoButton>
        )}
      </div>
    </>
  )
}