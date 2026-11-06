import { useCallback, useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { DemoButton, PageHeader, Panel, StatCard } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'
import { esCancelacion, mensajeError, revisarJornadaAbierta } from '@/lib/api'
import { NuevaDesveladaPage } from './NuevaDesveladaPage'
import { DetalleDesveladaPage } from './DetalleDesveladaPage'
import { RegistrarPagoPage } from '../../sesiones/pages/RegistrarPagoPage'
import {
  asignarTipoConsola,
  cotizarSesion,
  nombreConsola,
  obtenerTiposConsola,
  registrarSesion
} from '../../sesiones/services/sesionesApi'
import {
  folioDesvelada,
  obtenerDesvelada,
  obtenerDesveladas,
  pagarDesvelada,
  type DesveladaDetalleDto,
  type DesveladaResumenDto
} from '../services/desveladasApi'

type Vista = 'principal' | 'nueva' | 'detalle' | 'pago'

const fechaCorta = (iso: string): string =>
  new Date(iso).toLocaleString('es-MX', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })

export function DesveladasPage({
  onIrAConsolas
}: {
  /** Después de iniciar la desvelada se muestra la lista de consolas. */
  onIrAConsolas?: () => void
} = {}): React.JSX.Element {
  const [vista, setVista] = useState<Vista>('principal')
  const [lista, setLista] = useState<DesveladaResumenDto[]>([])
  const [seleccionId, setSeleccionId] = useState<number | null>(null)
  const [detalle, setDetalle] = useState<DesveladaDetalleDto | null>(null)
  const [error, setError] = useState('')
  const [aviso, setAviso] = useState('')
  const [iniciando, setIniciando] = useState<number | null>(null)

  // La desvelada ya está pagada: se inicia directo (desde las 21:00), sin configurar ni cobrar.
  const iniciarDesvelada = async (
    desvelada: DesveladaDetalleDto,
    consola: DesveladaDetalleDto['consolas'][number]
  ): Promise<void> => {
    if (iniciando !== null) return
    if (Date.now() < new Date(desvelada.fechaHoraProgramada).getTime())
      return setError('La desvelada se puede iniciar a partir de las 21:00.')
    setIniciando(consola.claveConsola)
    setError('')
    try {
      const tipos = await obtenerTiposConsola()
      const tipo = tipos.find((t) => t.nombre === consola.tipoConsola)
      if (tipo) await asignarTipoConsola(consola.claveConsola, tipo.claveTipoConsola)
      const cotizacion = await cotizarSesion({
        claveConsola: consola.claveConsola,
        modalidad: 'Abierto',
        cantidadControles: Math.min(5, Math.max(1, consola.cantidadPersonas)),
        duracionMinutos: null,
        clavePromocion: null
      })
      await registrarSesion(cotizacion, { claveDesvelada: desvelada.claveDesvelada })
      onIrAConsolas?.()
    } catch (e) {
      setError(mensajeError(e, 'No se pudo iniciar la desvelada.'))
    } finally {
      setIniciando(null)
    }
  }

  const cargar = useCallback(async (signal?: AbortSignal): Promise<void> => {
    try {
      const datos = await obtenerDesveladas(signal)
      // Solo las desveladas de hoy: las de días anteriores no se necesitan aquí.
      const hoy = new Date().toDateString()
      setLista(
        datos
          .filter((d) => new Date(d.fechaHoraProgramada).toDateString() === hoy)
          .sort((a, b) => b.claveDesvelada - a.claveDesvelada)
      )
      setError('')
    } catch (e) {
      if (!esCancelacion(e)) setError(mensajeError(e, 'No se pudieron cargar las desveladas.'))
    }
  }, [])

  useEffect(() => {
    if (vista !== 'principal') return
    const control = new AbortController()
    void cargar(control.signal)
    return () => control.abort()
  }, [vista, cargar])

  const abrirDetalle = async (clave: number, siguiente: Vista = 'detalle'): Promise<void> => {
    try {
      const d = await obtenerDesvelada(clave)
      if (!d) return setError('La desvelada ya no existe.')
      setSeleccionId(clave)
      setDetalle(d)
      setVista(siguiente)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo abrir la desvelada.'))
    }
  }

  if (vista === 'nueva')
    return (
      <NuevaDesveladaPage
        onCancelar={() => setVista('principal')}
        onRegistrada={({ claveDesvelada }) => void abrirDetalle(claveDesvelada, 'pago')}
      />
    )

  if (vista === 'pago' && detalle)
    return (
      <>
        {error && <p className="mb-4 text-sm text-red-500">{error}</p>}
        <RegistrarPagoPage
          modo={detalle.pagado > 0 ? 'restante' : 'anticipo'}
          total={detalle.total}
          pagado={detalle.pagado}
          textoCancelar="Cancelar · volver al detalle"
          onCancelar={() => {
            setError('')
            setVista('detalle')
          }}
          onRegistrar={({ monto, metodo }) => {
            void (async () => {
              try {
                const r = await pagarDesvelada(
                  detalle.claveDesvelada,
                  monto,
                  metodo === 'transferencia' ? 'Transferencia' : 'Efectivo'
                )
                setAviso(`Pago registrado. Estado: ${r.estadoDesvelada} · saldo $${r.saldo.toFixed(2)}`)
                await abrirDetalle(detalle.claveDesvelada)
              } catch (e) {
                setError(mensajeError(e, 'No se pudo registrar el pago.'))
              }
            })()
          }}
        />
      </>
    )

  if (vista === 'detalle' && detalle) {
    const anticipo = Math.round(detalle.total * 0.3 * 100) / 100
    const personas = detalle.consolas.reduce((s, c) => s + c.cantidadPersonas, 0)
    return (
      <>
        {aviso && <p className="mb-4 text-sm text-emerald-500">{aviso}</p>}
        {error && <p className="mb-4 text-sm text-red-500">{error}</p>}
        <DetalleDesveladaPage
          folio={`${folioDesvelada(detalle.claveDesvelada)} · ${detalle.nombreCliente}`}
          total={detalle.total}
          pagado={detalle.pagado}
          anticipo={anticipo}
          descripcion={`${personas} personas · ${detalle.consolas.length} consolas · ${detalle.estadoDesvelada}`}
          onSolicitarRestante={() => setVista('pago')}
          onRegistrarOtro={() => setVista('pago')}
          onVolver={() => {
            setAviso('')
            setVista('principal')
          }}
        />
        <Panel className="mt-6 space-y-3 p-5">
          <h2 className="text-xs font-bold tracking-wide text-amber-500 uppercase">Iniciar sesión de la desvelada</h2>
          {detalle.estadoDesvelada !== 'Confirmada' ? (
            <p className="text-sm text-muted-foreground">
              Se habilita cuando la desvelada esté confirmada (anticipo de 30 % cubierto).
            </p>
          ) : (
            <div className="flex flex-wrap gap-3">
              {detalle.consolas.map((c) => (
                <DemoButton
                  key={c.claveConsola}
                  secondary
                  className="w-fit"
                  onClick={() => void iniciarDesvelada(detalle, c)}
                >
                  {iniciando === c.claveConsola
                    ? 'Iniciando…'
                    : `${nombreConsola(c.numeroConsola)} · ${c.cantidadPersonas} personas · iniciar`}
                </DemoButton>
              ))}
            </div>
          )}
        </Panel>
      </>
    )
  }

  const seleccion = lista.find((d) => d.claveDesvelada === seleccionId) ?? null

  return (
    <>
      <PageHeader title="Desveladas" subtitle="Reservas nocturnas registradas" />
      <div className="mb-8 grid grid-cols-3 gap-5">
        <StatCard label="HOY" value={String(lista.length)} note="Registradas hoy" tone="green" />
        <StatCard
          label="PENDIENTES"
          value={String(lista.filter((d) => d.saldo > 0).length)}
          note="Con saldo"
          tone="amber"
        />
        <StatCard label="ANTICIPO" value="≥30 %" note="Para formalizar" tone="orange" />
      </div>

      <h2 className="mb-5 text-xl font-bold">Desveladas de hoy</h2>
      {error && <p className="mb-4 text-sm text-red-500">{error}</p>}
      <Panel className="space-y-2 p-4">
        <div className="grid grid-cols-[1fr_1.4fr_1fr] gap-2 px-1 pb-1 text-center text-xs font-semibold text-muted-foreground">
          <span className="text-left">Elemento/Folio</span>
          <span>Detalle registro</span>
          <span>Estado</span>
        </div>
        {lista.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">No hay desveladas registradas hoy.</p>
        )}
        {lista.map((d) => {
          const activa = d.claveDesvelada === seleccionId
          const celda = cn(
            'flex h-12 items-center rounded-xl border-2 bg-secondary',
            activa ? 'border-primary' : 'border-transparent'
          )
          const pendiente = d.saldo > 0
          return (
            <button
              key={d.claveDesvelada}
              type="button"
              aria-pressed={activa}
              onClick={() => setSeleccionId(activa ? null : d.claveDesvelada)}
              className="grid w-full grid-cols-[1fr_1.4fr_1fr] gap-2 text-sm"
            >
              <span className={cn(celda, 'px-4 text-left text-muted-foreground')}>
                {folioDesvelada(d.claveDesvelada)}
              </span>
              <span className={cn(celda, 'justify-center px-3 text-center')}>
                {d.totalConsolas} consolas · {d.totalPersonas} personas · {fechaCorta(d.fechaHoraProgramada)}
              </span>
              <span
                className={cn(
                  'flex h-12 items-center justify-center rounded-xl border font-semibold',
                  pendiente
                    ? 'border-amber-500/70 bg-amber-500/15 text-amber-500'
                    : 'border-emerald-500/70 bg-emerald-500/15 text-emerald-500'
                )}
              >
                {d.estadoDesvelada}
                {pendiente ? ' · saldo' : ''}
              </span>
            </button>
          )
        })}
      </Panel>

      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button
          variant="secondary"
          disabled={!seleccion}
          onClick={() => seleccion && void abrirDetalle(seleccion.claveDesvelada)}
          className="h-12 min-w-48 rounded-xl px-4 font-bold"
        >
          Ver detalle
        </Button>
        <DemoButton
          onClick={() =>
            void revisarJornadaAbierta().then((msg) => {
              setError(msg)
              if (!msg) setVista('nueva')
            })
          }
        >
          Nueva desvelada
        </DemoButton>
        {!seleccion && <p className="text-xs text-muted-foreground">Selecciona una desvelada para ver su detalle.</p>}
      </div>
    </>
  )
}
