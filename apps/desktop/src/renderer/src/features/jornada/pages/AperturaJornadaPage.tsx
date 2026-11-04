import { useEffect, useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { DemoButton, PageHeader, Panel } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'
import { esCancelacion, mensajeError } from '@/lib/api'
import {
  abrirJornada,
  obtenerArticulos,
  obtenerCorte,
  obtenerHistorialCortes,
  obtenerResumenCaja
} from '../services/cajaApi'

type Equipo = {
  clave: number
  nombre: string
  sistema: number | null // lo que se contó en el último cierre (null si no hay)
}

const celda = 'flex h-11 items-center justify-center rounded-xl bg-secondary px-3 text-sm'

// Solo dígitos y un punto, con máximo 2 decimales
const limpiarMonto = (valor: string): string => {
  const limpio = valor.replace(/[^\d.]/g, '')
  const [entero, ...decimales] = limpio.split('.')
  return decimales.length ? `${entero}.${decimales.join('').slice(0, 2)}` : entero
}

export function AperturaJornadaPage({ onVolver }: { onVolver: () => void }): React.JSX.Element {
  const [equipos, setEquipos] = useState<Equipo[]>([])
  const [fisicos, setFisicos] = useState<string[]>([])
  const [fondo, setFondo] = useState('')
  const [cargando, setCargando] = useState(true)
  const [yaAbierta, setYaAbierta] = useState(false)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)

  // Artículos del sistema + lo que se contó en el último cierre como referencia
  useEffect(() => {
    const control = new AbortController()
    const signal = control.signal
    const cargar = async (): Promise<void> => {
      try {
        const [articulos, resumen, cortes] = await Promise.all([
          obtenerArticulos(signal),
          obtenerResumenCaja(signal),
          obtenerHistorialCortes(signal)
        ])
        setYaAbierta(resumen !== null)

        const ultimoCierre = cortes
          .filter((c) => c.estado === 'Cerrada')
          .sort((a, b) => b.claveCorte - a.claveCorte)[0]
        const detalle = ultimoCierre ? await obtenerCorte(ultimoCierre.claveCorte, signal) : null
        const anterior = new Map(
          (detalle?.conteo ?? []).map((c) => [c.claveTipoArticulo, c.cantidadFisica])
        )

        const lista = articulos.map((a) => ({
          clave: a.claveTipoArticulo,
          nombre: a.nombre,
          sistema: anterior.get(a.claveTipoArticulo) ?? null
        }))
        setEquipos(lista)
        setFisicos(lista.map((e) => (e.sistema === null ? '' : String(e.sistema))))
      } catch (e) {
        if (esCancelacion(e)) return
        setError(mensajeError(e, 'No se pudieron cargar los artículos.'))
      } finally {
        if (!signal.aborted) setCargando(false)
      }
    }
    void cargar()
    return () => control.abort()
  }, [])

  const abrir = async (): Promise<void> => {
    if (guardando) return
    const fondoNum = Number(fondo)
    const cantidades = fisicos.map((v) => Number(v))
    const msg = yaAbierta
      ? 'Ya hay una jornada abierta.'
      : fondo === '' || !Number.isFinite(fondoNum) || fondoNum < 0
        ? 'Escribe el fondo inicial (puede ser $0).'
        : fisicos.some((v) => v === '') || cantidades.some((n) => !Number.isInteger(n) || n < 0)
          ? 'Captura el conteo físico de todo el equipo (números enteros).'
          : ''
    if (msg) return setError(msg)

    setGuardando(true)
    setError('')
    try {
      await abrirJornada(
        fondoNum,
        equipos.map((e, i) => ({ claveTipoArticulo: e.clave, cantidad: cantidades[i] }))
      )
      onVolver() // regresa a caja, que se recarga sola
    } catch (e) {
      setError(mensajeError(e, 'No se pudo abrir la jornada.'))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Apertura de jornada / Conteo inicial"
        subtitle="Registrar fondo inicial para habilitar la operación"
      />
      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        {/* Panel izquierdo */}
        <Panel className="space-y-5 p-5">
          <h2 className="text-xl font-bold">Datos de la Jornada</h2>

          <div>
            <p className="mb-2 text-xs text-muted-foreground">Fondo inicial</p>
            <input
              placeholder="Ejemplo: $500.00"
              inputMode="decimal"
              value={fondo}
              onChange={(e) => {
                setFondo(limpiarMonto(e.target.value))
                setError('')
              }}
              className="h-11 w-full rounded-xl bg-secondary px-3 text-sm outline-none"
            />
          </div>

          <div>
            <p className="mb-2 text-xs text-muted-foreground">Fecha y hora</p>
            <div className="flex h-11 items-center justify-between rounded-xl bg-secondary px-3 text-sm">
              <span>Automáticas · solo lectura</span>
              <ChevronDown className="size-4 text-muted-foreground" />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-muted-foreground">
              Conteo inicial de equipo
            </p>
            <Panel className="space-y-2 p-4">
              <div className="grid grid-cols-4 gap-2 pb-1 text-center text-xs text-muted-foreground">
                <span>Tipo de Equipo</span>
                <span>Existentes en Sistema</span>
                <span>Existentes en físico</span>
                <span>Equipo Faltante</span>
              </div>

              {cargando && (
                <p className="py-3 text-center text-sm text-muted-foreground">Cargando equipo…</p>
              )}
              {equipos.map((equipo, i) => {
                const fisico = Number(fisicos[i]) || 0
                const faltante = equipo.sistema === null ? null : Math.max(0, equipo.sistema - fisico)
                return (
                  <div key={equipo.clave} className="grid grid-cols-4 gap-2">
                    <div className={cn(celda, 'text-muted-foreground')}>{equipo.nombre}</div>
                    <div className={celda}>
                      {equipo.sistema === null ? 'Sin registro' : `${equipo.sistema} Sistema`}
                    </div>
                    <input
                      type="number"
                      min={0}
                      placeholder="0"
                      value={fisicos[i]}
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
                        faltante === null
                          ? 'border-border text-muted-foreground'
                          : faltante === 0
                            ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-500'
                            : 'border-red-500/60 bg-red-500/10 text-red-500'
                      )}
                    >
                      {faltante ?? '—'}
                    </div>
                  </div>
                )
              })}
            </Panel>
            <p className="mt-2 text-xs text-muted-foreground">
              “Existentes en Sistema” es lo que se contó en el último cierre.
            </p>
          </div>
        </Panel>

        {/* Panel derecho */}
        <Panel className="h-fit space-y-4 p-5">
          <h2 className="text-xl font-bold">{yaAbierta ? 'Jornada abierta' : 'Jornada sin abrir'}</h2>
          <p className="text-sm text-muted-foreground">
            {yaAbierta
              ? 'Ya hay una jornada en curso. Regresa a caja para seguir operando.'
              : 'Al abrir se habilitará el registro de movimientos y el seguimiento de efectivo.'}
          </p>
          {error && (
            <p role="alert" className="text-sm text-red-500">
              {error}
            </p>
          )}
          <div className="flex gap-3">
            {!yaAbierta && (
              <DemoButton className="flex-1" onClick={() => void abrir()}>
                {guardando ? 'Abriendo…' : 'Abrir jornada'}
              </DemoButton>
            )}
            <DemoButton className="flex-1" secondary onClick={onVolver}>
              Cancelar
            </DemoButton>
          </div>
        </Panel>
      </div>
      <div className="mt-6">
        <DemoButton secondary className="w-fit" onClick={onVolver}>
          Volver a caja
        </DemoButton>
      </div>
    </>
  )
}
