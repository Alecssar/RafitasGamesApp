import { useEffect, useRef, useState } from 'react'
import { Check, ChevronDown, Minus, Plus } from 'lucide-react'
import { DemoButton, PageHeader, Panel } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'

type Modalidad = 'fijo' | 'promocion' | 'abierto'
type Serie = 'S' | 'X'
type Promocion = { id: string; horas: number; precio: number }

export type DatosSesion = {
  consola: string
  serie: Serie
  modalidad: Modalidad
  promocion: { horas: number; precio: number } | null
  controles: number
  extras: number
}

// Datos de ejemplo. Con backend vendrían del sistema.
const CONSOLAS: { nombre: string; serie: Serie }[] = [
  { nombre: 'Consola 01', serie: 'X' },
  { nombre: 'Consola 02', serie: 'S' },
  { nombre: 'Consola 03', serie: 'S' },
  { nombre: 'Consola 05', serie: 'X' },
  { nombre: 'Consola 06', serie: 'S' }
]
const PROMOCIONES: Record<Serie, Promocion[]> = {
  S: [
    { id: '3h', horas: 3, precio: 40 },
    { id: '5h', horas: 5, precio: 60 }
  ],
  X: []
}
const TARIFA_HORA: Record<Serie, number> = { S: 16, X: 19 }
const CONTROLES_INCLUIDOS = 2
const COSTO_CONTROL_EXTRA = 5
const MAX_CONTROLES = 5

const campo = 'flex h-12 w-full items-center rounded-xl bg-secondary px-4 text-sm'
const etiqueta = 'mb-2 text-xs text-muted-foreground'

const claseModalidad = (activo: boolean): string =>
  cn(
    'flex h-12 w-full items-center justify-center gap-2 rounded-xl border text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40',
    activo ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-secondary'
  )

function Pill({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <span className="rounded-lg border border-amber-500/60 bg-amber-500/10 px-3 py-1 text-xs text-amber-500">
      {children}
    </span>
  )
}

export function ConfigurarSesionPage({
  onVolver,
  onContinuar,
  onRegistrarPago
}: {
  onVolver: () => void
  onContinuar?: (datos: DatosSesion) => void
  onRegistrarPago?: () => void
}): React.JSX.Element {
  const [consolaNombre, setConsolaNombre] = useState('Consola 03')
  const [modalidad, setModalidad] = useState<Modalidad>('fijo')
  const [promoId, setPromoId] = useState('3h')
  const [menuPromo, setMenuPromo] = useState(false)
  const [controles, setControles] = useState(2)
  const menuRef = useRef<HTMLDivElement>(null)

  const consola = CONSOLAS.find((c) => c.nombre === consolaNombre) ?? CONSOLAS[0]
  const promos = PROMOCIONES[consola.serie]
  const hayPromos = promos.length > 0
  const promo = promos.find((p) => p.id === promoId) ?? promos[0]

  const extras = Math.max(0, controles - CONTROLES_INCLUIDOS)
  const pagoPrevio = modalidad !== 'abierto'
  const usaPromo = modalidad === 'promocion' && !!promo

  const tarifa = usaPromo ? `$${promo.precio}` : `$${TARIFA_HORA[consola.serie]} por hora`
  const duracion = usaPromo ? `${promo.horas} horas` : modalidad === 'abierto' ? 'Sin límite' : '3 horas'

  // Cierra el menú al hacer clic fuera o con Escape
  useEffect(() => {
    if (!menuPromo) return
    const alClicFuera = (e: MouseEvent): void => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuPromo(false)
    }
    const alTeclear = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') setMenuPromo(false)
    }
    document.addEventListener('mousedown', alClicFuera)
    document.addEventListener('keydown', alTeclear)
    return () => {
      document.removeEventListener('mousedown', alClicFuera)
      document.removeEventListener('keydown', alTeclear)
    }
  }, [menuPromo])

  const cambiarConsola = (nombre: string): void => {
    setConsolaNombre(nombre)
    const nueva = CONSOLAS.find((c) => c.nombre === nombre)
    // Si la nueva consola no tiene promociones, se sale de ese modo
    if (nueva && PROMOCIONES[nueva.serie].length === 0) {
      if (modalidad === 'promocion') setModalidad('fijo')
      setMenuPromo(false)
    }
  }

  const alPulsarPromocion = (): void => {
    if (modalidad !== 'promocion') {
      setModalidad('promocion')
      setMenuPromo(true)
    } else {
      setMenuPromo(!menuPromo)
    }
  }

  const elegirPromocion = (id: string): void => {
    setPromoId(id)
    setModalidad('promocion')
    setMenuPromo(false)
  }

  const continuar = (): void => {
    onContinuar?.({
      consola: consola.nombre,
      serie: consola.serie,
      modalidad,
      promocion: usaPromo ? { horas: promo.horas, precio: promo.precio } : null,
      controles,
      extras
    })
  }

  return (
    <>
      <PageHeader title="Iniciar sesión / Configurar sesión" subtitle="Datos previos" />

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        {/* Formulario */}
        <Panel className="space-y-5 p-5">
          <div>
            <p className={etiqueta}>Consola</p>
            <div className="relative">
              <select
                value={consola.nombre}
                onChange={(e) => cambiarConsola(e.target.value)}
                className={cn(campo, 'appearance-none outline-none [color-scheme:dark]')}
              >
                {CONSOLAS.map((c) => (
                  <option key={c.nombre} value={c.nombre}>
                    {c.nombre} · Series {c.serie}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>

          <div>
            <p className={etiqueta}>Modalidad</p>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                onClick={() => {
                  setModalidad('fijo')
                  setMenuPromo(false)
                }}
                className={claseModalidad(modalidad === 'fijo')}
              >
                Tiempo fijo / normal
              </button>

              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  disabled={!hayPromos}
                  title={hayPromos ? undefined : 'Sin promociones vigentes para esta consola'}
                  aria-haspopup="listbox"
                  aria-expanded={menuPromo}
                  onClick={alPulsarPromocion}
                  className={claseModalidad(modalidad === 'promocion')}
                >
                  Promoción
                  <ChevronDown
                    className={cn('size-4 transition-transform', menuPromo && 'rotate-180')}
                  />
                </button>

                {menuPromo && hayPromos && (
                  <ul
                    role="listbox"
                    className="absolute top-full right-0 left-0 z-20 mt-2 overflow-hidden rounded-xl border border-border bg-card p-1 shadow-lg"
                  >
                    {promos.map((p) => {
                      const elegida = p.id === promo?.id
                      return (
                        <li key={p.id} role="option" aria-selected={elegida}>
                          <button
                            type="button"
                            onClick={() => elegirPromocion(p.id)}
                            className={cn(
                              'flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm hover:bg-secondary',
                              elegida && 'bg-secondary'
                            )}
                          >
                            <span>{p.horas} horas</span>
                            <span className="flex items-center gap-2 font-semibold">
                              ${p.precio}
                              {elegida && <Check className="size-4 text-primary" />}
                            </span>
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setModalidad('abierto')
                  setMenuPromo(false)
                }}
                className={claseModalidad(modalidad === 'abierto')}
              >
                Tiempo abierto
              </button>
            </div>
            {!hayPromos && (
              <p className="mt-2 text-[11px] text-amber-500">
                Las promociones actuales aplican solo a consolas Series S.
              </p>
            )}
          </div>

          <div>
            <p className={etiqueta}>Tarifa aplicada</p>
            <div className={campo}>{tarifa}</div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className={etiqueta}>Cantidad de controles</p>
              <div className="rounded-xl bg-secondary p-2">
                <div className="flex items-center justify-between">
                  <button
                    type="button"
                    aria-label="Quitar un control"
                    onClick={() => setControles(Math.max(1, controles - 1))}
                    className="flex size-9 items-center justify-center rounded-lg bg-background"
                  >
                    <Minus className="size-4" />
                  </button>
                  <span className="text-sm font-bold">{controles}</span>
                  <button
                    type="button"
                    aria-label="Agregar un control"
                    onClick={() => setControles(Math.min(MAX_CONTROLES, controles + 1))}
                    className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground"
                  >
                    <Plus className="size-4" />
                  </button>
                </div>
              </div>
              <p className="mt-1 text-[11px] text-amber-500">
                Hasta {CONTROLES_INCLUIDOS} incluidos · ${COSTO_CONTROL_EXTRA} por control extra
              </p>
            </div>
            <div>
              <p className={etiqueta}>Duración</p>
              <div className={campo}>{duracion}</div>
            </div>
          </div>

          <div>
            <p className={etiqueta}>Condición</p>
            <div className={campo}>{pagoPrevio ? 'Pago previo requerido' : 'Pago al terminar'}</div>
          </div>
        </Panel>

        {/* Columna derecha */}
        <div className="space-y-6">
          <Panel className="space-y-3 p-5">
            <span className="inline-block rounded-lg border border-emerald-500/60 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-500">
              Disponible
            </span>
            <h2 className="text-lg font-bold">Todo listo para continuar</h2>
            <p className="text-sm text-muted-foreground">
              La sesión aún no inicia. El pago se registra antes del inicio.
            </p>
            <DemoButton className="w-fit" onClick={onRegistrarPago}>
              Registrar pago
            </DemoButton>
          </Panel>

          <Panel className="space-y-4 p-5">
            <h2 className="text-lg font-bold uppercase">Cálculo automático</h2>
            {[
              ['Cargo base', tarifa],
              ['Controles extra', String(extras)],
              ['Cobro', pagoPrevio ? 'Previo si fijo/Promoción' : 'Al terminar']
            ].map(([titulo, valor]) => (
              <div key={titulo} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">{titulo}</span>
                <Pill>{valor}</Pill>
              </div>
            ))}
          </Panel>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-4">
        <DemoButton className="w-fit" onClick={continuar}>
          Continuar al resumen
        </DemoButton>
        <DemoButton secondary className="w-fit" onClick={onVolver}>
          Cancelar configuración
        </DemoButton>
      </div>
    </>
  )
}