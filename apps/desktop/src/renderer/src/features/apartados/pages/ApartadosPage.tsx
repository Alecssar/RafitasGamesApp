import { useEffect, useRef, useState } from 'react'
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Clock } from 'lucide-react'
import { DemoButton, PageHeader, Panel, StatCard } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'

type Estado = 'Vigente' | 'Atendido' | 'Liberado' | 'Vencido'
type Vista = 'lista' | 'nuevo' | 'detalle'
type Tipo = 'X' | 'S'

type Apartado = {
  id: string
  cliente: string
  contacto: string
  consola: string // número, ej. "04"
  fecha: string // AAAA-MM-DD
  hora: string // HH:mm
  estado: Estado
}

type Consola = { numero: string; tipo: Tipo }

// Minutos de espera después de la hora reservada
const TOLERANCIA_MIN = 10
const TEXTO_TOLERANCIA = `${TOLERANCIA_MIN} minutos`

// Monto de anticipo para Series X
const ANTICIPO_X = 50

// 13 consolas: 6 Series X y 7 Series S (ajusta los tipos según tu local)
const consolas: Consola[] = [
  { numero: '01', tipo: 'X' },
  { numero: '02', tipo: 'X' },
  { numero: '03', tipo: 'X' },
  { numero: '04', tipo: 'X' },
  { numero: '05', tipo: 'X' },
  { numero: '06', tipo: 'X' },
  { numero: '07', tipo: 'S' },
  { numero: '08', tipo: 'S' },
  { numero: '09', tipo: 'S' },
  { numero: '10', tipo: 'S' },
  { numero: '11', tipo: 'S' },
  { numero: '12', tipo: 'S' },
  { numero: '13', tipo: 'S' }
]

const tiposOrden: Tipo[] = ['X', 'S']

// Condiciones por tipo de consola (la tolerancia es igual para todas)
const condiciones: Record<Tipo, { anticipo: string; vigencia: string; tolerancia: string }> = {
  S: { anticipo: 'No aplica', vigencia: 'Solo mismo día', tolerancia: TEXTO_TOLERANCIA },
  X: { anticipo: `$${ANTICIPO_X}`, vigencia: 'Solo mismo día', tolerancia: TEXTO_TOLERANCIA }
}

// ---------- Fechas ----------
const MESES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre'
]
const DIAS_SEMANA = ['L', 'M', 'M', 'J', 'V', 'S', 'D']

const aISO = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

const hoyISO = (): string => aISO(new Date())

const formatoFecha = (iso: string): string => {
  const [, m, d] = iso.split('-').map(Number)
  return `${d} ${MESES[m - 1].slice(0, 3).toLowerCase()}`
}

const textoFecha = (iso: string): string =>
  iso === hoyISO() ? `Hoy · ${formatoFecha(iso)}` : formatoFecha(iso)

const apartadosIniciales: Apartado[] = [
  {
    id: 'AP-001',
    cliente: 'cliente ejemplo',
    contacto: '9931234567',
    consola: '04',
    fecha: hoyISO(),
    hora: '18:30',
    estado: 'Vigente'
  },
  {
    id: 'AP-002',
    cliente: 'cliente ejemplo',
    contacto: '9937654321',
    consola: '07',
    fecha: hoyISO(),
    hora: '20:20',
    estado: 'Vigente'
  }
]

const estadoStyles: Record<Estado | 'Tolerancia', string> = {
  Vigente: 'border-emerald-500/70 bg-emerald-950/60 text-emerald-500',
  Tolerancia: 'border-amber-500/70 bg-amber-950/50 text-amber-400',
  Atendido: 'border-sky-500/70 bg-sky-950/60 text-sky-400',
  Liberado: 'border-red-500/70 bg-red-950/60 text-red-500',
  Vencido: 'border-orange-500/70 bg-orange-950/60 text-orange-500'
}

const inputBase =
  'h-11 w-full rounded-xl border border-border bg-secondary px-4 text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary'

const buscarConsola = (numero: string): Consola | undefined =>
  consolas.find((c) => c.numero === numero)

const nombreConsola = (numero: string): string => {
  const c = buscarConsola(numero)
  return c ? `Consola ${c.numero} · Series ${c.tipo}` : `Consola ${numero}`
}

const detalleCorto = (a: Apartado): string =>
  `${a.fecha === hoyISO() ? '' : `${formatoFecha(a.fecha)} · `}Consola ${a.consola} - ${a.hora} - ${a.cliente}`

const horaActual = (): string => {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

// Siguiente folio, basado en el mayor existente (no se repite aunque se borren apartados)
const siguienteId = (lista: Apartado[]): string => {
  const max = lista.reduce((m, a) => Math.max(m, Number(a.id.slice(3)) || 0), 0)
  return `AP-${String(max + 1).padStart(3, '0')}`
}

// ---------- Validación de datos del cliente ----------
const LETRAS = 'A-Za-zÁÉÍÓÚÜÑáéíóúüñ'
const REGEX_NO_PERMITIDO = new RegExp(`[^${LETRAS}\\s'.-]`, 'g')
const REGEX_NO_LETRA = new RegExp(`[^${LETRAS}]`, 'g')

const soloLetras = (v: string): string => v.replace(REGEX_NO_PERMITIDO, '')

const soloDigitos = (v: string, max = 10): string => v.replace(/\D/g, '').slice(0, max)

// Mínimo 2 palabras (nombre + apellido), cada una de 2 letras o más
const nombreValido = (v: string): boolean => {
  const partes = v.trim().split(/\s+/).filter(Boolean)
  return partes.length >= 2 && partes.every((p) => p.replace(REGEX_NO_LETRA, '').length >= 2)
}

const telefonoValido = (v: string): boolean => /^\d{10}$/.test(v)

const formatoTelefono = (v: string): string =>
  telefonoValido(v) ? `${v.slice(0, 3)} ${v.slice(3, 6)} ${v.slice(6)}` : v

// ---------- Tolerancia (con fecha y hora) ----------
const inicioMs = (a: Apartado): number => new Date(`${a.fecha}T${a.hora}:00`).getTime()

// Minutos que faltan para que venza la tolerancia (negativo = ya venció)
const minutosParaVencer = (a: Apartado, ahora: Date): number =>
  (inicioMs(a) + TOLERANCIA_MIN * 60_000 - ahora.getTime()) / 60_000

const yaVencio = (a: Apartado, ahora: Date): boolean =>
  a.estado === 'Vigente' && minutosParaVencer(a, ahora) <= 0

// Está en tolerancia: ya llegó la hora reservada pero aún no vence
const enTolerancia = (a: Apartado, ahora: Date): boolean =>
  a.estado === 'Vigente' && ahora.getTime() >= inicioMs(a) && !yaVencio(a, ahora)

// Texto que se muestra en la columna Estado de la lista
const etiquetaEstado = (a: Apartado, ahora: Date): { texto: string; estilo: string } => {
  if (enTolerancia(a, ahora)) {
    return {
      texto: `En tolerancia · ${Math.ceil(minutosParaVencer(a, ahora))} min`,
      estilo: estadoStyles.Tolerancia
    }
  }
  return { texto: a.estado, estilo: estadoStyles[a.estado] }
}

// Texto para el detalle
const textoTiempoRestante = (a: Apartado, ahora: Date): string => {
  if (a.estado === 'Atendido') return 'Cliente llegó, no aplica'
  if (a.estado === 'Liberado') return 'Consola liberada manualmente'
  if (a.estado === 'Vencido') return 'Tolerancia vencida, consola liberada'
  if (enTolerancia(a, ahora)) {
    return `${Math.ceil(minutosParaVencer(a, ahora))} min para que se libere`
  }
  return `Inicia el ${formatoFecha(a.fecha)} a las ${a.hora}`
}

function FieldCard({
  label,
  children
}: {
  label: string
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="mb-3 text-xs font-semibold text-muted-foreground">{label}</p>
      {children}
    </div>
  )
}

function Badge({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <span className="rounded-lg border border-amber-500/70 bg-amber-950/40 px-3 py-1 text-xs font-bold text-amber-400">
      {children}
    </span>
  )
}

// Capa invisible para cerrar menús/calendarios al hacer clic fuera
function Backdrop({ onClose, label }: { onClose: () => void; label: string }): React.JSX.Element {
  return (
    <button
      type="button"
      aria-label={label}
      className="fixed inset-0 z-10 cursor-default"
      onClick={onClose}
    />
  )
}

// ---------- Calendario con días apartados ----------
function Calendario({
  fecha,
  apartados,
  onElegir
}: {
  fecha: string
  apartados: Apartado[]
  onElegir: (iso: string) => void
}): React.JSX.Element {
  const [mes, setMes] = useState<Date>(() => {
    const [y, m] = fecha.split('-').map(Number)
    return new Date(y, m - 1, 1)
  })

  const hoy = hoyISO()
  const hoyDate = new Date()
  const esMesActual =
    mes.getFullYear() === hoyDate.getFullYear() && mes.getMonth() === hoyDate.getMonth()

  const offset = (mes.getDay() + 6) % 7 // semana empieza en lunes
  const diasMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate()
  const celdas: (number | null)[] = [
    ...Array<null>(offset).fill(null),
    ...Array.from({ length: diasMes }, (_, i) => i + 1)
  ]

  const vigentes = apartados.filter((a) => a.estado === 'Vigente')
  const delDia = (iso: string): Apartado[] => vigentes.filter((a) => a.fecha === iso)
  const apartadosDelElegido = [...delDia(fecha)].sort((a, b) => a.hora.localeCompare(b.hora))

  const cambiarMes = (delta: number): void =>
    setMes(new Date(mes.getFullYear(), mes.getMonth() + delta, 1))

  return (
    <div className="absolute z-20 mt-2 w-full rounded-xl border border-border bg-card p-4 shadow-lg">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          disabled={esMesActual}
          onClick={() => cambiarMes(-1)}
          className="rounded-lg p-1 text-muted-foreground hover:bg-secondary disabled:opacity-30"
          aria-label="Mes anterior"
        >
          <ChevronLeft className="size-5" />
        </button>
        <p className="text-sm font-bold">
          {MESES[mes.getMonth()]} {mes.getFullYear()}
        </p>
        <button
          type="button"
          onClick={() => cambiarMes(1)}
          className="rounded-lg p-1 text-muted-foreground hover:bg-secondary"
          aria-label="Mes siguiente"
        >
          <ChevronRight className="size-5" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {DIAS_SEMANA.map((d, i) => (
          <span key={i} className="py-1 font-semibold text-muted-foreground">
            {d}
          </span>
        ))}
        {celdas.map((dia, i) => {
          if (dia === null) return <span key={`v-${i}`} />
          const iso = aISO(new Date(mes.getFullYear(), mes.getMonth(), dia))
          const pasado = iso < hoy
          const cantidad = delDia(iso).length
          const elegido = iso === fecha
          return (
            <button
              key={iso}
              type="button"
              disabled={pasado}
              onClick={() => onElegir(iso)}
              className={cn(
                'relative flex h-10 flex-col items-center justify-center rounded-lg text-sm',
                pasado ? 'cursor-not-allowed opacity-30' : 'hover:bg-secondary',
                iso === hoy && 'border border-primary/60',
                cantidad > 0 && !elegido && 'bg-amber-950/40 text-amber-400',
                elegido && 'bg-primary font-bold text-primary-foreground'
              )}
            >
              {dia}
              {cantidad > 0 && (
                <span
                  className={cn(
                    'absolute bottom-1 text-[9px] leading-none font-bold',
                    elegido ? 'text-primary-foreground' : 'text-amber-400'
                  )}
                >
                  ● {cantidad}
                </span>
              )}
            </button>
          )
        })}
      </div>

      <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
        <span className="rounded bg-amber-950/60 px-2 py-0.5 font-bold text-amber-400">● n</span>
        Día con apartados (n = cantidad)
      </div>

      <div className="mt-3 border-t border-border pt-3">
        <p className="mb-2 text-xs font-semibold text-muted-foreground">
          Apartados el {formatoFecha(fecha)}
        </p>
        {apartadosDelElegido.length === 0 ? (
          <p className="text-xs text-emerald-500">Sin apartados, todas las consolas libres.</p>
        ) : (
          <ul className="space-y-1">
            {apartadosDelElegido.map((a) => (
              <li
                key={a.id}
                className="flex justify-between rounded-lg bg-secondary px-3 py-2 text-xs"
              >
                <span>{nombreConsola(a.consola)}</span>
                <span className="font-semibold text-amber-400">{a.hora}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}

export function ApartadosPage(): React.JSX.Element {
  const [vista, setVista] = useState<Vista>('lista')
  const [apartados, setApartados] = useState<Apartado[]>(apartadosIniciales)
  const [seleccionado, setSeleccionado] = useState<string | null>(null)
  const [ahora, setAhora] = useState<Date>(new Date())

  // Formulario
  const [cliente, setCliente] = useState('')
  const [contacto, setContacto] = useState('')
  const [consola, setConsola] = useState('')
  const [fecha, setFecha] = useState<string>(hoyISO())
  const [hora, setHora] = useState('')
  const [error, setError] = useState('')
  const [intentado, setIntentado] = useState(false)
  const [menuConsolas, setMenuConsolas] = useState(false)
  const [calendarioAbierto, setCalendarioAbierto] = useState(false)
  const horaRef = useRef<HTMLInputElement>(null)

  // Reloj: actualiza la hora cada 10 segundos
  useEffect(() => {
    const timer = setInterval(() => setAhora(new Date()), 10_000)
    return () => clearInterval(timer)
  }, [])

  // Libera automáticamente los apartados cuya tolerancia ya venció
  useEffect(() => {
    setApartados((prev) => {
      if (!prev.some((a) => yaVencio(a, ahora))) return prev
      return prev.map((a) => (yaVencio(a, ahora) ? { ...a, estado: 'Vencido' as Estado } : a))
    })
  }, [ahora])

  const apartadoActivo = apartados.find((a) => a.id === seleccionado)
  const consolaElegida = buscarConsola(consola)
  const apartadosHoy = apartados.filter((a) => a.fecha === hoyISO())

  // Anticipos de hoy: solo Series X, sin contar los liberados manualmente
  const anticipoHoy =
    apartadosHoy.filter((a) => a.estado !== 'Liberado' && buscarConsola(a.consola)?.tipo === 'X')
      .length * ANTICIPO_X

  // Una consola está "apartada" mientras el apartado siga Vigente.
  // Al vencer la tolerancia pasa a "Vencido" y la consola vuelve a estar disponible.
  const apartadoDeConsola = (numero: string, dia: string): Apartado | undefined =>
    apartados.find((a) => a.consola === numero && a.fecha === dia && a.estado === 'Vigente')

  const abrirReloj = (): void => {
    try {
      horaRef.current?.showPicker()
    } catch {
      horaRef.current?.focus()
    }
  }

  const limpiarFormulario = (): void => {
    setCliente('')
    setContacto('')
    setConsola('')
    setFecha(hoyISO())
    setHora('')
    setError('')
    setIntentado(false)
    setMenuConsolas(false)
    setCalendarioAbierto(false)
  }

  const volverALista = (): void => {
    limpiarFormulario()
    setVista('lista')
  }

  const elegirFecha = (iso: string): void => {
    setFecha(iso)
    setCalendarioAbierto(false)
    setError('')
    // Si la consola elegida ya está apartada en esa fecha, se deselecciona
    if (consola && apartadoDeConsola(consola, iso)) setConsola('')
  }

  const guardarApartado = (): void => {
    setIntentado(true)

    if (!nombreValido(cliente)) {
      setError('Escribe el nombre y apellidos del cliente.')
      return
    }
    if (!telefonoValido(contacto)) {
      setError('El teléfono debe tener 10 dígitos.')
      return
    }
    if (!consola || !hora) {
      setError('Selecciona la consola y la hora de la reserva.')
      return
    }
    if (apartadoDeConsola(consola, fecha)) {
      setError('Esa consola ya está apartada ese día. Elige otra.')
      return
    }
    if (fecha === hoyISO() && hora < horaActual()) {
      setError('La hora reservada ya pasó. Elige una hora válida.')
      return
    }
    const nuevo: Apartado = {
      id: siguienteId(apartados),
      cliente: cliente.trim().replace(/\s+/g, ' '),
      contacto,
      consola,
      fecha,
      hora,
      estado: 'Vigente'
    }
    setApartados((prev) => [...prev, nuevo])
    setSeleccionado(nuevo.id)
    volverALista()
  }

  const cambiarEstado = (estado: Estado): void => {
    if (!apartadoActivo || apartadoActivo.estado !== 'Vigente') return
    setApartados((prev) => prev.map((a) => (a.id === apartadoActivo.id ? { ...a, estado } : a)))
    setVista('lista')
  }

  // ---------- Vista: Nuevo apartado ----------
  if (vista === 'nuevo') {
    const cond = consolaElegida ? condiciones[consolaElegida.tipo] : null

    return (
      <>
        <PageHeader title="Nuevo apartado" subtitle="Reserva una consola" />

        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <Panel className="space-y-4 p-6">
            <h2 className="text-lg font-bold uppercase">Crear apartado</h2>

            <FieldCard label="Cliente (nombre y apellidos)">
              <input
                className={cn(
                  inputBase,
                  intentado && !nombreValido(cliente) && 'border-red-500 focus:border-red-500'
                )}
                placeholder="Nombre y apellidos del cliente"
                autoComplete="off"
                value={cliente}
                onChange={(e) => {
                  setCliente(soloLetras(e.target.value))
                  setError('')
                }}
              />
              {intentado && !nombreValido(cliente) && (
                <p className="mt-2 text-xs text-red-500">
                  Escribe al menos un nombre y un apellido.
                </p>
              )}
            </FieldCard>

            <FieldCard label="Contacto (teléfono)">
              <input
                className={cn(
                  inputBase,
                  intentado && !telefonoValido(contacto) && 'border-red-500 focus:border-red-500'
                )}
                placeholder="10 dígitos, ej. 9931234567"
                inputMode="numeric"
                maxLength={10}
                autoComplete="off"
                value={contacto}
                onChange={(e) => {
                  setContacto(soloDigitos(e.target.value))
                  setError('')
                }}
              />
              <p
                className={cn(
                  'mt-2 text-xs',
                  intentado && !telefonoValido(contacto) ? 'text-red-500' : 'text-muted-foreground'
                )}
              >
                {contacto.length}/10 dígitos
              </p>
            </FieldCard>

            <FieldCard label="Consola disponible">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuConsolas((v) => !v)}
                  className={cn(
                    inputBase,
                    'flex items-center justify-between text-left',
                    !consola && 'text-muted-foreground'
                  )}
                >
                  <span>{consola ? nombreConsola(consola) : 'Seleccionar consola física'}</span>
                  <span className="flex size-6 items-center justify-center rounded-full border border-muted-foreground text-muted-foreground">
                    <ChevronDown
                      className={cn('size-4 transition-transform', menuConsolas && 'rotate-180')}
                    />
                  </span>
                </button>

                {menuConsolas && (
                  <>
                    <Backdrop label="Cerrar menú" onClose={() => setMenuConsolas(false)} />
                    <div className="absolute z-20 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-border bg-card p-2 shadow-lg">
                      {tiposOrden.map((tipo) => (
                        <div key={tipo} className="mb-1 last:mb-0">
                          <p className="px-3 pt-2 pb-1 text-xs font-bold tracking-wide text-amber-500 uppercase">
                            Series {tipo}
                          </p>
                          <ul>
                            {consolas
                              .filter((c) => c.tipo === tipo)
                              .map((c) => {
                                const ocupada = apartadoDeConsola(c.numero, fecha)
                                const elegida = consola === c.numero
                                return (
                                  <li key={c.numero}>
                                    <button
                                      type="button"
                                      disabled={!!ocupada}
                                      onClick={() => {
                                        setConsola(c.numero)
                                        setMenuConsolas(false)
                                        setError('')
                                      }}
                                      className={cn(
                                        'flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-sm',
                                        ocupada
                                          ? 'cursor-not-allowed opacity-50'
                                          : 'hover:bg-secondary',
                                        elegida && 'bg-secondary ring-1 ring-primary'
                                      )}
                                    >
                                      <span>{nombreConsola(c.numero)}</span>
                                      {ocupada ? (
                                        <span className="rounded-lg border border-red-500/70 bg-red-950/50 px-3 py-1 text-xs font-bold text-red-500">
                                          Apartada · {ocupada.hora}
                                        </span>
                                      ) : (
                                        <span className="rounded-lg border border-emerald-500/70 bg-emerald-950/60 px-3 py-1 text-xs font-bold text-emerald-500">
                                          Disponible
                                        </span>
                                      )}
                                    </button>
                                  </li>
                                )
                              })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </FieldCard>

            <FieldCard label="Hora reservada">
              <div className="relative">
                <div className="grid grid-cols-2 gap-3">
                  {/* Fecha: abre el calendario */}
                  <button
                    type="button"
                    onClick={() => setCalendarioAbierto((v) => !v)}
                    className={cn(inputBase, 'flex items-center justify-between text-left')}
                  >
                    <span>{textoFecha(fecha)}</span>
                    <CalendarDays className="size-4 text-muted-foreground" />
                  </button>

                  {/* Hora */}
                  <div className="relative">
                    <input
                      ref={horaRef}
                      type="time"
                      className={cn(
                        inputBase,
                        'pr-12 [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:opacity-0'
                      )}
                      value={hora}
                      onChange={(e) => {
                        setHora(e.target.value)
                        setError('')
                      }}
                      onClick={abrirReloj}
                    />
                    {!hora && (
                      <span className="pointer-events-none absolute inset-y-1 right-12 left-1 flex items-center rounded-lg bg-secondary px-3 text-sm text-muted-foreground">
                        Hora válida
                      </span>
                    )}
                    <button
                      type="button"
                      aria-label="Abrir selector de hora"
                      onClick={abrirReloj}
                      className="absolute top-1/2 right-4 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      <Clock className="size-4" />
                    </button>
                  </div>
                </div>

                {calendarioAbierto && (
                  <>
                    <Backdrop
                      label="Cerrar calendario"
                      onClose={() => setCalendarioAbierto(false)}
                    />
                    <Calendario fecha={fecha} apartados={apartados} onElegir={elegirFecha} />
                  </>
                )}
              </div>
            </FieldCard>

            {error && <p className="text-sm text-red-500">{error}</p>}
          </Panel>

          <Panel className="h-fit space-y-6 p-6">
            <div>
              <h2 className="text-lg font-bold uppercase">Condiciones</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                {consolaElegida
                  ? `Aplican para Series ${consolaElegida.tipo}`
                  : 'Selecciona una consola para ver sus condiciones'}
              </p>
            </div>
            {[
              ['Anticipo', cond?.anticipo ?? '—'],
              ['Vigencia', cond?.vigencia ?? '—'],
              ['Tolerancia', cond?.tolerancia ?? '—']
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between px-2">
                <span className="text-sm text-muted-foreground">{label}</span>
                <Badge>{value}</Badge>
              </div>
            ))}
            <p className="px-2 text-xs text-muted-foreground">
              Si el cliente no llega {TOLERANCIA_MIN} minutos después de la hora reservada, la
              consola se libera automáticamente.
            </p>
          </Panel>
        </div>

        <div className="mt-6 flex gap-4">
          <DemoButton secondary className="w-60" onClick={volverALista}>
            Volver
          </DemoButton>
          <DemoButton className="w-60" onClick={guardarApartado}>
            Guardar apartado
          </DemoButton>
        </div>
      </>
    )
  }

  // ---------- Vista: Resumen / Detalle ----------
  if (vista === 'detalle' && apartadoActivo) {
    const tipoApartado = buscarConsola(apartadoActivo.consola)?.tipo
    const puedeActuar = apartadoActivo.estado === 'Vigente'
    const filas: [string, string][] = [
      ['Cliente', apartadoActivo.cliente],
      ['Teléfono', formatoTelefono(apartadoActivo.contacto)],
      ['Consola', nombreConsola(apartadoActivo.consola)],
      ['Fecha', textoFecha(apartadoActivo.fecha)],
      ['Hora reservada', apartadoActivo.hora],
      ['Estado', etiquetaEstado(apartadoActivo, ahora).texto],
      ['Anticipo', tipoApartado ? condiciones[tipoApartado].anticipo : '—'],
      ['Tolerancia', TEXTO_TOLERANCIA]
    ]

    return (
      <>
        <PageHeader
          title="Resumen / Detalle de apartado"
          subtitle="Consulta de reserva, llegada y tolerancia"
        />

        <div className="grid gap-6 xl:grid-cols-[1.8fr_1fr]">
          <Panel className="p-5">
            <h2 className="mb-3 text-xl font-bold">Apartado registrado</h2>
            <div className="space-y-2">
              {filas.map(([label, value]) => (
                <div
                  key={label}
                  className="grid grid-cols-2 rounded-xl bg-secondary px-4 py-3 text-sm"
                >
                  <span className="text-muted-foreground">{label}</span>
                  <span className="font-semibold">{value}</span>
                </div>
              ))}
            </div>
          </Panel>

          <Panel className="h-fit space-y-4 p-6">
            <h2 className="text-sm font-bold tracking-wide text-amber-500 uppercase">
              Acciones disponibles
            </h2>
            <DemoButton
              className={cn('w-full', !puedeActuar && 'cursor-not-allowed opacity-50')}
              onClick={() => cambiarEstado('Atendido')}
            >
              Atender apartado
            </DemoButton>
            <button
              type="button"
              disabled={!puedeActuar}
              onClick={() => cambiarEstado('Liberado')}
              className={cn(
                'h-12 w-full rounded-xl border border-red-500/70 bg-red-950/50 px-4 text-left text-sm font-semibold text-white',
                !puedeActuar && 'cursor-not-allowed opacity-50'
              )}
            >
              Liberar consola
            </button>
            {!puedeActuar && (
              <p className="text-xs text-muted-foreground">
                Este apartado ya no está vigente, no hay acciones disponibles.
              </p>
            )}
          </Panel>
        </div>

        <div className="mt-6">
          <DemoButton secondary className="w-60" onClick={() => setVista('lista')}>
            Volver
          </DemoButton>
        </div>
      </>
    )
  }

  // ---------- Vista: Lista ----------
  return (
    <>
      <PageHeader title="Apartados" subtitle="Reservas normales del día" />
      <p className="mb-5 text-lg font-semibold">Hoy · {apartadosHoy.length} apartados</p>

      <div className="mb-8 grid grid-cols-3 gap-5">
        <StatCard label="HOY" value={String(apartadosHoy.length)} note="Mismo día" tone="amber" />
        <StatCard
          label="TOLERANCIA"
          value={`${TOLERANCIA_MIN} min`}
          note="Parámetro configurable"
          tone="orange"
        />
        <StatCard label="ANTICIPO" value={`$${anticipoHoy}`} note="Series X" tone="green" />
      </div>

      <h2 className="mb-5 text-xl font-bold">Registro de apartados</h2>
      <Panel className="overflow-x-auto p-4">
        <table className="w-full min-w-[600px] table-fixed border-separate border-spacing-2 text-sm">
          <thead className="text-muted-foreground">
            <tr>
              <th className="px-3 pb-2 text-left font-semibold">Elemento/Folio</th>
              <th className="px-3 pb-2 text-center font-semibold">Detalle registro</th>
              <th className="px-3 pb-2 text-center font-semibold">Estado</th>
            </tr>
          </thead>
          <tbody>
            {apartados.map((item) => {
              const activo = seleccionado === item.id
              const etiqueta = etiquetaEstado(item, ahora)
              return (
                <tr
                  key={item.id}
                  onClick={() => setSeleccionado(item.id)}
                  className="cursor-pointer"
                >
                  <td
                    className={cn(
                      'rounded-xl bg-secondary px-3 py-4 text-left text-muted-foreground',
                      activo && 'ring-2 ring-primary'
                    )}
                  >
                    {item.id}
                  </td>
                  <td
                    className={cn(
                      'rounded-xl bg-secondary px-3 py-4 text-center',
                      activo && 'ring-2 ring-primary'
                    )}
                  >
                    {detalleCorto(item)}
                  </td>
                  <td
                    className={cn(
                      'rounded-xl border px-3 py-4 text-center font-semibold',
                      etiqueta.estilo
                    )}
                  >
                    {etiqueta.texto}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Panel>

      <div className="mt-8 flex gap-8">
        <DemoButton
          secondary
          className={cn('w-60', !apartadoActivo && 'cursor-not-allowed opacity-50')}
          onClick={() => apartadoActivo && setVista('detalle')}
        >
          Ver detalle
        </DemoButton>
        <DemoButton className="w-60" onClick={() => setVista('nuevo')}>
          Nuevo apartado
        </DemoButton>
      </div>
    </>
  )
}