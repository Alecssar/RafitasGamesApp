import { useCallback, useEffect, useState } from 'react'
import { DemoButton, PageHeader, Panel, StatCard, StatusBadge } from '@/components/ui/desktop-ui'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { esCancelacion, horaLocal, mensajeError, pedir, revisarJornadaAbierta } from '@/lib/api'
import { ConfigurarSesionPage } from './ConfigurarSesionPage'
import { ResumenSesionPage } from './ResumenSesionPage'
import { SesionActivaPage } from './SesionActivaPage'
import { PagoSesionPage } from './PagoSesionPage'
import {
  nombreConsola,
  obtenerConsolas,
  obtenerMonitoreo,
  obtenerSesionActiva,
  reloj,
  type CierreDto,
  type ConsolaDto,
  type CotizacionDto
} from '../services/sesionesApi'

/** Desde Apartados o Desveladas se puede abrir directo la configuración de una consola. */
export type InicioSesion = { claveConsola: number; claveDesvelada?: number }

type Vista =
  | { tipo: 'principal' }
  | { tipo: 'configurar'; claveConsola?: number; claveDesvelada?: number }
  | { tipo: 'resumen'; cotizacion: CotizacionDto; consola: ConsolaDto; claveDesvelada?: number }
  | { tipo: 'pagoPrevio'; cotizacion: CotizacionDto; consola: ConsolaDto }
  | { tipo: 'pagoCierre'; claveSesion: number; consola: ConsolaDto; cierre: CierreDto }
  | { tipo: 'activa'; claveSesion: number; consola: ConsolaDto }

type Estado = 'Disponible' | 'En uso' | 'Pausada' | 'Apartada' | 'Desvelada'

type Tarjeta = {
  consola: ConsolaDto
  estado: Estado
  claveSesion?: number
  tiempo?: string
  apartadoHora?: string
}

const tones = { Disponible: 'green', 'En uso': 'red', Pausada: 'amber', Apartada: 'orange', Desvelada: 'orange' } as const
const colors = {
  Disponible: 'text-emerald-500',
  'En uso': 'text-primary',
  Pausada: 'text-amber-500',
  Apartada: 'text-orange-500',
  Desvelada: 'text-orange-500'
}

const esHoy = (iso: string): boolean => new Date(iso).toDateString() === new Date().toDateString()

export function ConsolasPage({
  inicio,
  onInicioUsado
}: {
  inicio?: InicioSesion | null
  onInicioUsado?: () => void
}): React.JSX.Element {
  const [vista, setVista] = useState<Vista>(() =>
    inicio ? { tipo: 'configurar', ...inicio } : { tipo: 'principal' }
  )
  const [tarjetas, setTarjetas] = useState<Tarjeta[]>([])
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (inicio) onInicioUsado?.()
  }, [inicio, onInicioUsado])

  // Estado real de las 13 consolas + tiempo de las sesiones activas + apartados de hoy
  const cargar = useCallback(async (signal?: AbortSignal): Promise<void> => {
    setCargando(true)
    setError('')
    try {
      const [consolas, apartados] = await Promise.all([
        obtenerConsolas(signal),
        pedir<{ claveConsola: number; estado: string; fechaHoraReservada: string }[]>('/api/apartados', {
          signal
        }).catch(() => [])
      ])
      const lista = await Promise.all(
        [...consolas]
          .sort((a, b) => a.numeroConsola - b.numeroConsola)
          .map(async (consola): Promise<Tarjeta> => {
            if (consola.estadoConsola === 'Ocupada' || consola.estadoConsola === 'Pausada') {
              try {
                const sesion = await obtenerSesionActiva(consola.claveConsola, signal)
                if (sesion) {
                  const m = await obtenerMonitoreo(sesion.claveSesionJuego, signal)
                  const seg = m.tiempoRestanteSegundos ?? m.tiempoEfectivoSegundos
                  return {
                    consola,
                    estado: consola.enDesvelada ? 'Desvelada' : consola.estadoConsola === 'Pausada' ? 'Pausada' : 'En uso',
                    claveSesion: sesion.claveSesionJuego,
                    tiempo: m.claveDesvelada ? 'Desvelada' : reloj(seg)
                  }
                }
              } catch (e) {
                if (esCancelacion(e)) throw e
              }
              return { consola, estado: consola.estadoConsola === 'Pausada' ? 'Pausada' : 'En uso' }
            }
            const apartado = apartados
              .filter((a) => a.claveConsola === consola.claveConsola && a.estado === 'Vigente' && esHoy(a.fechaHoraReservada))
              .sort((a, b) => a.fechaHoraReservada.localeCompare(b.fechaHoraReservada))[0]
            if (apartado) return { consola, estado: 'Apartada', apartadoHora: horaLocal(apartado.fechaHoraReservada) }
            return { consola, estado: 'Disponible' }
          })
      )
      setTarjetas(lista)
    } catch (e) {
      if (esCancelacion(e)) return
      setError(mensajeError(e, 'No se pudieron cargar las consolas.'))
    } finally {
      if (!signal?.aborted) setCargando(false)
    }
  }, [])

  useEffect(() => {
    if (vista.tipo !== 'principal') return
    const control = new AbortController()
    void cargar(control.signal)
    return () => control.abort()
  }, [vista.tipo, cargar])

  const alPrincipal = (): void => setVista({ tipo: 'principal' })
  // Sin jornada abierta no se inicia ninguna sesión.
  const configurar = (claveConsola?: number): void => {
    void revisarJornadaAbierta().then((msg) => {
      setError(msg)
      if (!msg) setVista({ tipo: 'configurar', claveConsola })
    })
  }

  if (vista.tipo === 'configurar')
    return (
      <ConfigurarSesionPage
        claveConsolaInicial={vista.claveConsola}
        claveDesvelada={vista.claveDesvelada}
        onVolver={alPrincipal}
        onContinuar={(cotizacion, consola) =>
          setVista({ tipo: 'resumen', cotizacion, consola, claveDesvelada: vista.claveDesvelada })
        }
      />
    )

  if (vista.tipo === 'resumen')
    return (
      <ResumenSesionPage
        cotizacion={vista.cotizacion}
        consola={vista.consola}
        claveDesvelada={vista.claveDesvelada}
        onEditar={() =>
          setVista({ tipo: 'configurar', claveConsola: vista.consola.claveConsola, claveDesvelada: vista.claveDesvelada })
        }
        onPagar={() => setVista({ tipo: 'pagoPrevio', cotizacion: vista.cotizacion, consola: vista.consola })}
        onIniciada={(claveSesion) => setVista({ tipo: 'activa', claveSesion, consola: vista.consola })}
        onVolver={alPrincipal}
      />
    )

  if (vista.tipo === 'pagoPrevio')
    return (
      <PagoSesionPage
        modo={{ tipo: 'previo', cotizacion: vista.cotizacion }}
        consola={vista.consola}
        onCancelar={() =>
          setVista({ tipo: 'resumen', cotizacion: vista.cotizacion, consola: vista.consola })
        }
        onListo={(claveSesion) =>
          claveSesion ? setVista({ tipo: 'activa', claveSesion, consola: vista.consola }) : alPrincipal()
        }
      />
    )

  if (vista.tipo === 'pagoCierre')
    return (
      <PagoSesionPage
        modo={{ tipo: 'cierre', claveSesion: vista.claveSesion, cierre: vista.cierre }}
        consola={vista.consola}
        onCancelar={() => setVista({ tipo: 'activa', claveSesion: vista.claveSesion, consola: vista.consola })}
        onListo={alPrincipal}
      />
    )

  if (vista.tipo === 'activa')
    return (
      <SesionActivaPage
        claveSesion={vista.claveSesion}
        consola={vista.consola}
        onCobrarCierre={(cierre, consola) =>
          setVista({ tipo: 'pagoCierre', claveSesion: vista.claveSesion, consola, cierre })
        }
        onFinalizada={alPrincipal}
        onVolver={alPrincipal}
      />
    )

  const contar = (e: Estado): string => String(tarjetas.filter((t) => t.estado === e).length)

  return (
    <>
      <PageHeader title="Consolas" subtitle={`Estado operativo de las ${tarjetas.length || 13} consolas`} />
      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="Disponibles" value={contar('Disponible')} note="Nueva sesión" tone="green" />
        <StatCard label="En uso" value={contar('En uso')} note="En ejecución" tone="red" />
        <StatCard label="Apartadas" value={contar('Apartada')} note="Reservas vigentes" tone="orange" />
        <StatCard label="Pausadas" value={contar('Pausada')} note="Reloj detenido" tone="amber" />
      </div>

      {error && (
        <div className="mb-4 flex items-center gap-4">
          <p className="text-sm text-red-500">{error}</p>
          <DemoButton secondary className="w-40" onClick={() => void cargar()}>
            Reintentar
          </DemoButton>
        </div>
      )}
      {cargando && tarjetas.length === 0 && <p className="mb-4 text-sm text-muted-foreground">Cargando consolas…</p>}

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {tarjetas.map(({ consola, estado, claveSesion, tiempo, apartadoHora }) => (
          <Panel key={consola.claveConsola} className="flex min-h-38 flex-col p-3 xl:p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold">{nombreConsola(consola.numeroConsola)}</h2>
              <StatusBadge tone={tones[estado]}>{estado}</StatusBadge>
            </div>
            {/* El tipo lo elige el encargado al iniciar: solo se muestra mientras está en uso. */}
            <p className="mt-2 min-h-5 text-sm text-muted-foreground">
              {estado === 'En uso' || estado === 'Pausada' || estado === 'Desvelada' ? consola.tipoConsola : ''}
            </p>
            <p className="mt-2 min-h-7 text-2xl font-bold">
              {estado === 'Apartada' ? apartadoHora : (tiempo ?? '')}
            </p>
            <Button
              variant="ghost"
              onClick={() => {
                if (claveSesion) setVista({ tipo: 'activa', claveSesion, consola })
                else if (estado === 'Disponible' || estado === 'Apartada')
                  configurar(consola.claveConsola)
              }}
              className={cn('mt-auto h-7 self-end px-0 text-xs', colors[estado])}
            >
              {estado === 'Disponible' || estado === 'Apartada' ? 'Nueva sesión' : 'Detalle activo'} →
            </Button>
          </Panel>
        ))}
      </div>

      <div className="mt-7 flex gap-8">
        <DemoButton secondary onClick={() => void cargar()}>
          Actualizar lista
        </DemoButton>
        <DemoButton onClick={() => configurar()}>Iniciar o configurar una sesión</DemoButton>
      </div>
    </>
  )
}
