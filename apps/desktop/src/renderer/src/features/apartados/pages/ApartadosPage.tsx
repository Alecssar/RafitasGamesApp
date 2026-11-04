import { useCallback, useEffect, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCalendar } from '@fortawesome/free-regular-svg-icons'
import { faCircleChevronDown } from '@fortawesome/free-solid-svg-icons'
import { DemoButton, PageHeader, Panel, StatCard } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'
import { esCancelacion, horaLocal, mensajeError } from '@/lib/api'
import {
  atenderApartado,
  crearApartado,
  liberarApartado,
  obtenerApartados,
  obtenerConsolas,
  type ApartadoDto,
  type ConsolaDto,
  type EstadoApartado
} from '../services/apartadosApi'

// ---------- Tipos ----------
type Estado = EstadoApartado
type Vista = 'lista' | 'nuevo' | 'detalle'
type Apartado = {
  clave: number
  id: string
  cliente: string
  contacto: string
  claveConsola: number
  consola: string
  hora: string
  hoy: boolean
  estado: Estado
}

// ---------- Datos fijos ----------
const TOLERANCIA = '10 minutos'
const condiciones = [
  ['Anticipo', 'No aplica'],
  ['Vigencia', 'Solo mismo día'],
  ['Tolerancia', TOLERANCIA]
]
const estadoStyles: Record<Estado, string> = {
  Vigente: 'border-emerald-500/70 bg-emerald-950/60 text-emerald-500',
  Atendido: 'border-sky-500/70 bg-sky-950/60 text-sky-400',
  Liberado: 'border-red-500/70 bg-red-950/60 text-red-500'
}
const formVacio = { cliente: '', contacto: '', consola: '', hora: '' }

// ---------- Estilos reutilizados ----------
const inputBase =
  'flex h-11 w-full items-center justify-between rounded-xl border border-border bg-secondary px-4 text-left text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary'
const deshabilitado = 'cursor-not-allowed opacity-50'
const errorBorde = 'border-red-500 focus:border-red-500'

// ---------- Funciones de apoyo ----------
const nombreConsola = (n: string): string => `Consola ${n}`
const formatoTelefono = (v: string): string =>
  v.length === 10 ? `${v.slice(0, 3)} ${v.slice(3, 6)} ${v.slice(6)}` : v
const dosDigitos = (n: number): string => String(n).padStart(2, '0')
const esHoy = (iso: string): boolean => new Date(iso).toDateString() === new Date().toDateString()

// Convierte lo que manda la API al formato que usa esta pantalla
const aVista = (a: ApartadoDto): Apartado => ({
  clave: a.claveApartado,
  id: a.folio,
  cliente: a.nombreCliente,
  contacto: a.telefonoCliente,
  claveConsola: a.claveConsola,
  consola: dosDigitos(a.numeroConsola),
  hora: horaLocal(a.fechaHoraReservada),
  hoy: esHoy(a.fechaHoraReservada),
  estado: a.estado
})

// "18:30" -> fecha de hoy a esa hora (hora local)
const hoyALas = (hora: string): Date => {
  const [h, m] = hora.split(':').map(Number)
  const f = new Date()
  f.setHours(h, m, 0, 0)
  return f
}

// ---------- Validaciones ----------
const LETRAS = 'A-Za-zÁÉÍÓÚÜÑáéíóúüñ'
const soloLetras = (v: string): string => v.replace(new RegExp(`[^${LETRAS}\\s]`, 'g'), '')
const soloDigitos = (v: string): string => v.replace(/\D/g, '').slice(0, 10)
const nombreValido = (v: string): boolean => {
  const partes = v.trim().split(/\s+/).filter(Boolean)
  return partes.length >= 2 && partes.every((p) => p.replace(new RegExp(`[^${LETRAS}]`, 'g'), '').length >= 2)
}
const telefonoValido = (v: string): boolean => /^\d{10}$/.test(v)

// ---------- Componentes pequeños ----------

// Tarjeta de campo con título y texto de ayuda opcional
function Campo({
  label,
  hint,
  error,
  children
}: {
  label: string
  hint?: string
  error?: boolean
  children: React.ReactNode
}): React.JSX.Element {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="mb-3 text-xs font-semibold text-muted-foreground">{label}</p>
      {children}
      {hint && (
        <p className={cn('mt-2 text-xs', error ? 'text-red-500' : 'text-muted-foreground')}>{hint}</p>
      )}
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

function Disponibilidad({ texto, ocupada }: { texto: string; ocupada: boolean }): React.JSX.Element {
  return (
    <span
      className={cn(
        'rounded-lg border px-3 py-1 text-xs font-bold',
        ocupada
          ? 'border-red-500/70 bg-red-950/50 text-red-500'
          : 'border-emerald-500/70 bg-emerald-950/60 text-emerald-500'
      )}
    >
      {texto}
    </span>
  )
}

// ---------- Página principal ----------
export function ApartadosPage(): React.JSX.Element {
  const [vista, setVista] = useState<Vista>('lista')
  const [apartados, setApartados] = useState<Apartado[]>([])
  const [consolas, setConsolas] = useState<ConsolaDto[]>([])
  const [cargando, setCargando] = useState(true)
  const [errorCarga, setErrorCarga] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [aviso, setAviso] = useState('')
  const [seleccionado, setSeleccionado] = useState<string | null>(null)
  const [form, setForm] = useState(formVacio)
  const [menuConsolas, setMenuConsolas] = useState(false)
  const [error, setError] = useState('')
  const [intentado, setIntentado] = useState(false)
  const horaRef = useRef<HTMLInputElement>(null)

  const { cliente, contacto, consola, hora } = form
  const apartadoActivo = apartados.find((a) => a.id === seleccionado)
  const errorNombre = intentado && !nombreValido(cliente)
  const errorTelefono = intentado && !telefonoValido(contacto)

  const apartadosHoy = apartados.filter((a) => a.hoy)
  const consolaElegida = consolas.find((c) => String(c.claveConsola) === consola)

  const apartadoDeConsola = (clave: number): Apartado | undefined =>
    apartados.find((a) => a.claveConsola === clave && a.estado === 'Vigente' && a.hoy)

  // Trae apartados y consolas de la API
  const cargar = useCallback(async (signal?: AbortSignal): Promise<void> => {
    setCargando(true)
    setErrorCarga('')
    try {
      const [lista, listaConsolas] = await Promise.all([
        obtenerApartados(signal),
        obtenerConsolas(signal)
      ])
      setApartados(lista.map(aVista))
      setConsolas([...listaConsolas].sort((a, b) => a.numeroConsola - b.numeroConsola))
    } catch (e) {
      if (esCancelacion(e)) return
      setErrorCarga(mensajeError(e, 'No se pudieron cargar los apartados.'))
    } finally {
      if (!signal?.aborted) setCargando(false)
    }
  }, [])

  useEffect(() => {
    const control = new AbortController()
    void cargar(control.signal)
    return () => control.abort()
  }, [cargar])

  // Actualiza un campo del formulario y limpia el error
  const setCampo = (campo: keyof typeof formVacio, valor: string): void => {
    setForm((f) => ({ ...f, [campo]: valor }))
    setError('')
    setAviso('')
  }

  const abrirSelectorHora = (): void => {
    try {
      horaRef.current?.showPicker()
    } catch {
      horaRef.current?.focus()
    }
  }

  // Limpia el formulario y regresa a la lista
  const volverALista = (): void => {
    setForm(formVacio)
    setMenuConsolas(false)
    setError('')
    setIntentado(false)
    setVista('lista')
  }

  const guardarApartado = async (): Promise<void> => {
    if (guardando) return
    setIntentado(true)
    const msg = !nombreValido(cliente)
      ? 'Escribe el nombre completo del cliente (nombre y apellido).'
      : !telefonoValido(contacto)
        ? 'El teléfono debe tener 10 dígitos.'
        : !consola || !hora
          ? 'Selecciona la consola y la hora de la reserva.'
          : hoyALas(hora).getTime() <= Date.now()
            ? 'La hora reservada ya pasó. Elige una hora más tarde.'
            : ''
    if (msg) return setError(msg)

    // El backend revisa que no choque con otro apartado de la misma consola
    setGuardando(true)
    try {
      const creado = await crearApartado({
        nombreCliente: cliente.trim().replace(/\s+/g, ' '),
        telefonoCliente: contacto,
        claveConsola: Number(consola),
        fechaHoraReservada: hoyALas(hora).toISOString()
      })
      const nuevo = aVista(creado)
      setApartados((prev) => [...prev, nuevo])
      setSeleccionado(nuevo.id) // queda seleccionado: "Ver detalle" aparece
      volverALista()
      setAviso(`Apartado ${nuevo.id} guardado.`)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo guardar el apartado.'))
    } finally {
      setGuardando(false)
    }
  }

  const cambiarEstado = async (estado: Estado): Promise<void> => {
    if (apartadoActivo?.estado !== 'Vigente' || guardando) return
    setGuardando(true)
    setError('')
    try {
      const accion = estado === 'Atendido' ? atenderApartado : liberarApartado
      const actualizado = aVista(await accion(apartadoActivo.clave))
      setApartados((prev) => prev.map((a) => (a.clave === actualizado.clave ? actualizado : a)))
      setAviso(
        estado === 'Atendido'
          ? `Apartado ${actualizado.id} atendido. Ya puedes iniciar la sesión en Consolas.`
          : `Apartado ${actualizado.id} liberado.`
      )
      setVista('lista')
    } catch (e) {
      setError(mensajeError(e, 'No se pudo actualizar el apartado.'))
      void cargar()
    } finally {
      setGuardando(false)
    }
  }

  // ---------- Vista: Nuevo apartado ----------
  if (vista === 'nuevo') {
    return (
      <>
        <PageHeader title="Nuevo apartado" subtitle="Reserva una consola para hoy" />

        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <Panel className="space-y-4 p-6">
            <h2 className="text-lg font-bold uppercase">Crear apartado</h2>

            <Campo label="Cliente (nombre completo)" hint="Nombre y apellido, sin números." error={errorNombre}>
              <input
                className={cn(inputBase, errorNombre && errorBorde)}
                placeholder="Nombre del cliente"
                autoComplete="off"
                value={cliente}
                onChange={(e) => setCampo('cliente', soloLetras(e.target.value))}
              />
            </Campo>

            <Campo label="Contacto" hint={`${contacto.length}/10 dígitos`} error={errorTelefono}>
              <input
                className={cn(inputBase, errorTelefono && errorBorde)}
                placeholder="Número de contacto"
                inputMode="numeric"
                maxLength={10}
                autoComplete="off"
                value={contacto}
                onChange={(e) => setCampo('contacto', soloDigitos(e.target.value))}
              />
            </Campo>

            <Campo label="Consola disponible">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuConsolas((v) => !v)}
                  className={cn(inputBase, !consola && 'text-muted-foreground')}
                >
                  <span>
                    {consolaElegida
                      ? `${nombreConsola(dosDigitos(consolaElegida.numeroConsola))} · ${consolaElegida.tipoConsola}`
                      : 'Seleccionar consola física'}
                  </span>
                  <FontAwesomeIcon
                    icon={faCircleChevronDown}
                    style={{ color: 'rgb(255, 255, 255)' }}
                    className={cn('transition-transform', menuConsolas && 'rotate-180')}
                  />
                </button>

                {menuConsolas && (
                  <>
                    {/* Capa invisible: cierra el menú al hacer clic fuera */}
                    <button
                      type="button"
                      aria-label="Cerrar menú"
                      className="fixed inset-0 z-10 cursor-default"
                      onClick={() => setMenuConsolas(false)}
                    />
                    <ul className="absolute z-20 mt-2 max-h-80 w-full overflow-y-auto rounded-xl border border-border bg-card p-2 shadow-lg">
                      {consolas.length === 0 && (
                        <li className="px-3 py-3 text-sm text-muted-foreground">
                          No hay consolas registradas.
                        </li>
                      )}
                      {consolas.map((c) => {
                        const clave = String(c.claveConsola)
                        // Se puede apartar otra vez si hay 1 hora de separación (lo revisa el backend)
                        const ocupada = apartadoDeConsola(c.claveConsola)
                        return (
                          <li key={clave}>
                            <button
                              type="button"
                              onClick={() => {
                                setCampo('consola', clave)
                                setMenuConsolas(false)
                              }}
                              className={cn(
                                'flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-sm hover:bg-secondary',
                                consola === clave && 'bg-secondary ring-1 ring-primary'
                              )}
                            >
                              <span>
                                {nombreConsola(dosDigitos(c.numeroConsola))}
                                <span className="ml-2 text-xs text-muted-foreground">{c.tipoConsola}</span>
                              </span>
                              <Disponibilidad
                                ocupada={!!ocupada}
                                texto={ocupada ? `Apartada · ${ocupada.hora}` : 'Disponible'}
                              />
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </>
                )}
              </div>
            </Campo>

            <Campo label="Hora reservada">
              <div className={cn(inputBase, 'gap-3')}>
                <span className="text-muted-foreground">Hoy ·</span>
                <input
                  ref={horaRef}
                  type="time"
                  className="h-full flex-1 bg-transparent text-sm text-foreground outline-none [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:hidden"
                  value={hora}
                  onChange={(e) => setCampo('hora', e.target.value)}
                />
                <button
                  type="button"
                  aria-label="Elegir hora"
                  onClick={abrirSelectorHora}
                  className="flex items-center justify-center"
                >
                  <FontAwesomeIcon icon={faCalendar} style={{ color: 'rgb(255, 255, 255)' }} />
                </button>
              </div>
            </Campo>

            {error && <p className="text-sm text-red-500">{error}</p>}
          </Panel>

          <Panel className="h-fit space-y-6 p-6">
            <h2 className="text-lg font-bold uppercase">Condiciones</h2>
            {condiciones.map(([label, value]) => (
              <div key={label} className="flex items-center justify-between px-2">
                <span className="text-sm text-muted-foreground">{label}</span>
                <Badge>{value}</Badge>
              </div>
            ))}
          </Panel>
        </div>

        <div className="mt-6 flex gap-4">
          <DemoButton secondary className="w-40" onClick={volverALista}>
            Volver
          </DemoButton>
          <DemoButton className="w-48" onClick={() => void guardarApartado()}>
            {guardando ? 'Guardando…' : 'Guardar apartado'}
          </DemoButton>
        </div>
      </>
    )
  }

  // ---------- Vista: Resumen / Detalle ----------
  if (vista === 'detalle' && apartadoActivo) {
    const puedeActuar = apartadoActivo.estado === 'Vigente'
    const filas = [
      ['Cliente', apartadoActivo.cliente],
      ['Teléfono', formatoTelefono(apartadoActivo.contacto)],
      ['Consola', nombreConsola(apartadoActivo.consola)],
      ['Hora reservada', apartadoActivo.hora],
      ['Estado', apartadoActivo.estado],
      ['Tolerancia', TOLERANCIA]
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
                <div key={label} className="grid grid-cols-2 rounded-xl bg-secondary px-4 py-3 text-sm">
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
              className={cn('w-full', !puedeActuar && deshabilitado)}
              onClick={() => void cambiarEstado('Atendido')}
            >
              {guardando ? 'Guardando…' : 'Atender apartado'}
            </DemoButton>
            <button
              type="button"
              disabled={!puedeActuar || guardando}
              onClick={() => void cambiarEstado('Liberado')}
              className={cn(
                'h-12 w-full rounded-xl border border-red-500/70 bg-red-950/50 px-4 text-left text-sm font-semibold text-white',
                !puedeActuar && deshabilitado
              )}
            >
              Liberar consola
            </button>
            {!puedeActuar && (
              <p className="text-xs text-muted-foreground">
                Este apartado ya no está vigente, no hay acciones disponibles.
              </p>
            )}
            {error && <p className="text-sm text-red-500">{error}</p>}
          </Panel>
        </div>

        <div className="mt-6">
          <DemoButton
            secondary
            className="w-40"
            onClick={() => {
              setError('')
              setVista('lista')
            }}
          >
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
        <StatCard label="TOLERANCIA" value="10 min" note="Parámetro configurable" tone="orange" />
        <StatCard label="ANTICIPO" value="$0" note="Sin cambios" tone="green" />
      </div>

      {/* Clic en una fila la selecciona; otro clic en la misma la deselecciona */}
      <h2 className="mb-5 text-xl font-bold">Registro de apartados</h2>
      {aviso && <p className="mb-4 text-sm text-emerald-500">{aviso}</p>}
      {errorCarga && (
        <div className="mb-4 flex items-center gap-4">
          <p className="text-sm text-red-500">{errorCarga}</p>
          <DemoButton secondary className="w-40" onClick={() => void cargar()}>
            Reintentar
          </DemoButton>
        </div>
      )}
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
            {!cargando && !errorCarga && apartados.length === 0 && (
              <tr>
                <td colSpan={3} className="px-3 py-6 text-center text-muted-foreground">
                  Todavía no hay apartados registrados.
                </td>
              </tr>
            )}
            {cargando && apartados.length === 0 && (
              <tr>
                <td colSpan={3} className="px-3 py-6 text-center text-muted-foreground">
                  Cargando apartados…
                </td>
              </tr>
            )}
            {apartados.map((item) => {
              const anillo = seleccionado === item.id && 'ring-2 ring-primary'
              return (
                <tr
                  key={item.id}
                  onClick={() => setSeleccionado((a) => (a === item.id ? null : item.id))}
                  className="cursor-pointer"
                >
                  <td className={cn('rounded-xl bg-secondary px-3 py-4 text-left text-muted-foreground', anillo)}>
                    {item.id}
                  </td>
                  <td className={cn('rounded-xl bg-secondary px-3 py-4 text-center', anillo)}>
                    {nombreConsola(item.consola)} - {item.hoy ? item.hora : `${item.hora} (otro día)`} - {item.cliente}
                  </td>
                  <td
                    className={cn(
                      'rounded-xl border px-3 py-4 text-center font-semibold',
                      estadoStyles[item.estado]
                    )}
                  >
                    {item.estado}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </Panel>

      {/* "Ver detalle" solo aparece si hay un apartado seleccionado */}
      <div className="mt-8 flex gap-8">
        <DemoButton
          className="w-48"
          onClick={() => {
            setAviso('')
            setVista('nuevo')
          }}
        >
          Nuevo apartado
        </DemoButton>
        {apartadoActivo && (
          <DemoButton
            secondary
            className="w-40"
            onClick={() => {
              setAviso('')
              setVista('detalle')
            }}
          >
            Ver detalle
          </DemoButton>
        )}
      </div>
    </>
  )
}