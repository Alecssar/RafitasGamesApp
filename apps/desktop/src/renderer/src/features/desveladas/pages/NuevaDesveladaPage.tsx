import { useState } from 'react'
import { Check, Minus, Plus, X } from 'lucide-react'
import { DemoButton, PageHeader, Panel } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'

type Serie = 'S' | 'X'
type Fila = { id: number; serie: Serie; fisica: string; personas: number }

const TARIFAS: Record<Serie, number> = { S: 120, X: 150 }
const PORCENTAJE_ANTICIPO = 0.3
const MIN_PERSONAS = 1
const MAX_PERSONAS = 4

// Consolas disponibles (datos de ejemplo). Con backend vendrían del sistema.
const CONSOLAS_DISPONIBLES: { nombre: string; serie: Serie }[] = [
  { nombre: 'Consola 01', serie: 'X' },
  { nombre: 'Consola 02', serie: 'S' },
  { nombre: 'Consola 03', serie: 'S' },
  { nombre: 'Consola 05', serie: 'X' },
  { nombre: 'Consola 06', serie: 'X' },
  { nombre: 'Consola 07', serie: 'S' }
]

const dinero = (n: number): string =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

const plural = (n: number, uno: string, varios: string): string => `${n} ${n === 1 ? uno : varios}`

const selectClase =
  'mt-1 w-full appearance-none bg-transparent text-sm font-semibold outline-none [color-scheme:dark]'
const inputClase = 'mt-1 w-full bg-transparent text-sm outline-none [color-scheme:dark]'

function Caja({
  etiqueta,
  mayus = false,
  children
}: {
  etiqueta: string
  mayus?: boolean
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="rounded-xl bg-secondary p-3">
      <p className={cn('text-[11px] text-muted-foreground', mayus && 'tracking-wide uppercase')}>
        {etiqueta}
      </p>
      {children}
    </div>
  )
}

function Validacion({
  ok,
  children
}: {
  ok: boolean
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <p className={cn('flex items-center gap-2 text-xs', ok ? 'text-emerald-500' : 'text-red-500')}>
      {ok ? <Check className="size-4" /> : <X className="size-4" />}
      {children}
    </p>
  )
}

export function NuevaDesveladaPage({
  onCancelar,
  onContinuar
}: {
  onCancelar: () => void
  onContinuar?: (datos: {
    total: number
    anticipo: number
    personas: number
    consolas: number
  }) => void
}): React.JSX.Element {
  const [cliente, setCliente] = useState('')
  const [telefono, setTelefono] = useState('')
  const [fecha, setFecha] = useState('')
  const [hora, setHora]= useState('')
  const [intento, setIntento] = useState(false)
  const [filas, setFilas] = useState<Fila[]>([
    { id: 1, serie: 'S', fisica: 'Consola 02', personas: 2 },
    { id: 2, serie: 'X', fisica: 'Consola 05', personas: 2 }
  ])

  // Consolas de una serie que no están usadas en OTRA fila
  const disponiblesPara = (serie: Serie, idFila: number): string[] => {
    const usadas = filas.filter((f) => f.id !== idFila).map((f) => f.fisica)
    return CONSOLAS_DISPONIBLES.filter(
      (c) => c.serie === serie && !usadas.includes(c.nombre)
    ).map((c) => c.nombre)
  }

  const siguienteLibre = CONSOLAS_DISPONIBLES.find(
    (c) => !filas.some((f) => f.fisica === c.nombre)
  )

  const agregarFila = (): void => {
    if (!siguienteLibre) return
    const id = Math.max(0, ...filas.map((f) => f.id)) + 1
    setFilas([
      ...filas,
      { id, serie: siguienteLibre.serie, fisica: siguienteLibre.nombre, personas: MIN_PERSONAS }
    ])
  }

  const quitarFila = (id: number): void => {
    if (filas.length > 1) setFilas(filas.filter((f) => f.id !== id))
  }

  const cambiarTipo = (id: number, serie: Serie): void => {
    const libre = disponiblesPara(serie, id)[0]
    if (!libre) return
    setFilas(filas.map((f) => (f.id === id ? { ...f, serie, fisica: libre } : f)))
  }

  const cambiarConsola = (id: number, fisica: string): void =>
    setFilas(filas.map((f) => (f.id === id ? { ...f, fisica } : f)))

  const cambiarPersonas = (id: number, delta: number): void =>
    setFilas(
      filas.map((f) =>
        f.id === id
          ? { ...f, personas: Math.min(MAX_PERSONAS, Math.max(MIN_PERSONAS, f.personas + delta)) }
          : f
      )
    )

  // Cálculos
  const subtotal = (f: Fila): number => f.personas * TARIFAS[f.serie]
  const total = filas.reduce((suma, f) => suma + subtotal(f), 0)
  const personasTotal = filas.reduce((suma, f) => suma + f.personas, 0)
  const anticipo = Math.round(total * PORCENTAJE_ANTICIPO * 100) / 100
  const pagado = 0
  const saldo = total - pagado

  // Validaciones
  const reservaCompleta = cliente.trim() !== '' && telefono.length=== 10  && fecha !== '' && hora !== ''
  const personasValidas = filas.every(
    (f) => f.personas >= MIN_PERSONAS && f.personas <= MAX_PERSONAS
  )
  const listo = reservaCompleta && personasValidas

  const continuar = (): void => {
    if (!listo) {
      setIntento(true)
      return
    }
    onContinuar?.({ total, anticipo, personas: personasTotal, consolas: filas.length })
  }

  return (
    <>
      <PageHeader
        title="Nueva desvelada"
        subtitle="Distribuye personas por consola en un solo proceso"
      />

      <div className="grid gap-5 xl:grid-cols-[1.9fr_1fr]">
        {/* ============ Columna izquierda ============ */}
        <div className="space-y-5">
          <Panel className="p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-bold">Datos de la reserva</h2>
              <span className="text-[11px] text-muted-foreground">Campos obligatorios</span>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <Caja etiqueta="Cliente/Responsable">
                <input
                  value={cliente}
                  onChange={(e) => setCliente(e.target.value)}
                  placeholder="Nombre del cliente"
                  className={inputClase}
                />
              </Caja>
              <Caja etiqueta="Teléfono de contacto">
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={telefono}
                  onChange={(e) => setTelefono(e.target.value.replace(/\D/g, '').slice(0,10))}
                  placeholder="Número de teléfono"
                  className={inputClase}
                />
                {telefono.length > 0 && telefono.length < 10 && (
                  <p className="mt-1 text-[11px] text-amber-500">Faltan {10 - telefono.length} dígitos</p>)}

              </Caja>
              <Caja etiqueta="Fecha desvelada">
                <input
                  type="date"
                  value={fecha}
                  onChange={(e) => setFecha(e.target.value)}
                  className={inputClase}
                />
              </Caja>
              <Caja etiqueta="Hora de inicio">
                <input
                   type="time"
                    value={hora}
                    onChange={(e) => setHora(e.target.value)}
                   className={inputClase}/>
                
              </Caja>
            </div>
          </Panel>

          <Panel className="space-y-4 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold">Distribución por consola</h2>
              <span className="rounded-lg border border-emerald-500/60 bg-emerald-500/10 px-3 py-1 text-[11px] text-emerald-500">
                {plural(personasTotal, 'persona', 'personas')} /{' '}
                {plural(filas.length, 'consola', 'consolas')}
              </span>
            </div>

            {filas.map((fila) => (
              <Panel key={fila.id} className="p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-base font-bold">{fila.fisica}</h3>
                  <button
                    type="button"
                    onClick={() => quitarFila(fila.id)}
                    disabled={filas.length === 1}
                    className="rounded-lg border border-red-500/60 px-3 py-1 text-xs text-red-500 disabled:opacity-40"
                  >
                    Quitar
                  </button>
                </div>

                <div className="grid gap-3 md:grid-cols-3">
                  <Caja etiqueta="Tipo de servicio" mayus>
                    <select
                      value={fila.serie}
                      onChange={(e) => cambiarTipo(fila.id, e.target.value as Serie)}
                      className={selectClase}
                    >
                      {(['S', 'X'] as const).map((s) => (
                        <option key={s} value={s} disabled={disponiblesPara(s, fila.id).length === 0}>
                          Xbox Series {s}
                        </option>
                      ))}
                    </select>
                  </Caja>

                  <Caja etiqueta="Consola física específica" mayus>
                    <select
                      value={fila.fisica}
                      onChange={(e) => cambiarConsola(fila.id, e.target.value)}
                      className={selectClase}
                    >
                      {disponiblesPara(fila.serie, fila.id).map((nombre) => (
                        <option key={nombre} value={nombre}>
                          {nombre}
                        </option>
                      ))}
                    </select>
                  </Caja>

                  <Caja etiqueta={`Personas · máximo ${MAX_PERSONAS}`} mayus>
                    <div className="mt-1 flex items-center justify-between">
                      <button
                        type="button"
                        aria-label="Quitar una persona"
                        disabled={fila.personas <= MIN_PERSONAS}
                        onClick={() => cambiarPersonas(fila.id, -1)}
                        className="flex size-7 items-center justify-center rounded-md bg-background disabled:opacity-40"
                      >
                        <Minus className="size-4" />
                      </button>
                      <span className="text-lg font-bold">{fila.personas}</span>
                      <button
                        type="button"
                        aria-label="Agregar una persona"
                        disabled={fila.personas >= MAX_PERSONAS}
                        onClick={() => cambiarPersonas(fila.id, 1)}
                        className="flex size-7 items-center justify-center rounded-md bg-primary text-primary-foreground disabled:opacity-40"
                      >
                        <Plus className="size-4" />
                      </button>
                    </div>
                  </Caja>
                </div>

                <div className="mt-3 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    {plural(fila.personas, 'persona', 'personas')} × ${TARIFAS[fila.serie]} /
                    persona
                  </span>
                  <span className="font-semibold">
                    Subtotal{' '}
                    <span className="text-sm text-emerald-500">{dinero(subtotal(fila))}</span>
                  </span>
                </div>
              </Panel>
            ))}

            <button
              type="button"
              onClick={agregarFila}
              disabled={!siguienteLibre}
              className="flex h-11 w-full items-center gap-2 rounded-xl border border-border bg-secondary px-4 text-xs font-semibold disabled:opacity-40"
            >
              <Plus className="size-4" />
              Agregar otra consola física
            </button>

            <p className="flex items-center gap-2 text-[11px] text-amber-500">
              <span className="size-1.5 rounded-full bg-amber-500" />
              Cada consola admite de 1 a 4 personas; usar únicamente consolas disponibles.
            </p>
          </Panel>

          <Panel className="space-y-2 p-5">
            <h2 className="mb-2 text-sm font-bold">Validaciones antes de cobrar</h2>
            <Validacion ok={personasValidas}>
              Personas por consola: {MIN_PERSONAS}-{MAX_PERSONAS}
            </Validacion>
            <Validacion ok>Tarifa calculada por tipo</Validacion>
            <p className="pt-2 text-[11px] text-amber-500">
              Sin nombres individuales obligatorios; se registra la cantidad de personas de cada
              consola.
            </p>
          </Panel>
        </div>

        {/* ============ Columna derecha ============ */}
        <div className="space-y-5">
          <Panel className="space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold tracking-wide uppercase">Resumen de desvelada</h2>
              <span
                className={cn(
                  'rounded-lg border px-3 py-1 text-[11px]',
                  listo
                    ? 'border-emerald-500/60 bg-emerald-500/10 text-emerald-500'
                    : 'border-amber-500/60 bg-amber-500/10 text-amber-500'
                )}
              >
                {listo ? 'Lista para cobrar' : 'Por configurar'}
              </span>
            </div>
            <p className="text-4xl font-extrabold">{dinero(total)}</p>
            <p className="text-[11px] text-muted-foreground">Total calculado · Solo lectura</p>

            <div className="space-y-2">
              {filas.map((fila) => (
                <div
                  key={fila.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-secondary px-3 py-2 text-[11px]"
                >
                  <span className="font-semibold">{fila.fisica}</span>
                  <span className="text-muted-foreground">
                    Series {fila.serie} · {fila.personas} × ${TARIFAS[fila.serie]}
                  </span>
                  <span className="font-semibold text-emerald-500">{dinero(subtotal(fila))}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground">
                {plural(personasTotal, 'persona', 'personas')} en{' '}
                {plural(filas.length, 'consola', 'consolas')}
              </span>
              <span className="text-sm font-bold">{dinero(total)}</span>
            </div>
          </Panel>

          <Panel className="space-y-3 p-5">
            <h2 className="text-xs font-bold tracking-wide text-amber-500 uppercase">
              Anticipo requerido · {Math.round(PORCENTAJE_ANTICIPO * 100)} % mínimo
            </h2>
            <p className="text-4xl font-extrabold">{dinero(anticipo)}</p>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Pagado hasta ahora</span>
              <span className="font-semibold text-amber-500">{dinero(pagado)}</span>
            </div>
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Saldo pendiente</span>
              <span className="font-bold">{dinero(saldo)}</span>
            </div>
          </Panel>

          <Panel className="space-y-3 p-5">
            <h2 className="text-xs font-bold tracking-wide uppercase">Siguiente paso</h2>
            <DemoButton onClick={continuar}>Continuar a registrar pago</DemoButton>
            <DemoButton secondary onClick={onCancelar}>
              Cancelar configuración
            </DemoButton>
            {intento && !listo && (
              <p role="alert" className="text-[11px] text-red-500">
                Completa cliente, teléfono, fecha y hora para continuar.
              </p>
            )}
          </Panel>
        </div>
      </div>
    </>
  )
}