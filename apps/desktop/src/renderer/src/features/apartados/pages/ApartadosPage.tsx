import { useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { faCalendar } from '@fortawesome/free-regular-svg-icons'
import { faCircleChevronDown } from '@fortawesome/free-solid-svg-icons'
import { DemoButton, PageHeader, Panel, StatCard } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'

// ---------- Tipos ----------
type Estado = 'Vigente' | 'Atendido' | 'Liberado'
type Vista = 'lista' | 'nuevo' | 'detalle'
type Apartado = {
  id: string
  cliente: string
  contacto: string
  consola: string
  hora: string
  estado: Estado
}

// ---------- Datos fijos ----------
const TOLERANCIA = '10 minutos'
const consolas = Array.from({ length: 13 }, (_, i) => String(i + 1).padStart(2, '0'))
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
const apartadosIniciales: Apartado[] = [
  { id: 'AP-001', cliente: 'Cliente ejemplo', contacto: '9931234567', consola: '04', hora: '18:30', estado: 'Vigente' },
  { id: 'AP-002', cliente: 'Cliente ejemplo', contacto: '9937654321', consola: '05', hora: '20:20', estado: 'Vigente' }
]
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
const siguienteId = (lista: Apartado[]): string => {
  const max = lista.reduce((m, a) => Math.max(m, Number(a.id.slice(3)) || 0), 0)
  return `AP-${String(max + 1).padStart(3, '0')}`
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
  const [apartados, setApartados] = useState<Apartado[]>(apartadosIniciales)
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

  const apartadoDeConsola = (n: string): Apartado | undefined =>
    apartados.find((a) => a.consola === n && a.estado === 'Vigente')

  // Actualiza un campo del formulario y limpia el error
  const setCampo = (campo: keyof typeof formVacio, valor: string): void => {
    setForm((f) => ({ ...f, [campo]: valor }))
    setError('')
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

  const guardarApartado = (): void => {
    setIntentado(true)
    const msg = !nombreValido(cliente)
      ? 'Escribe el nombre completo del cliente (nombre y apellido).'
      : !telefonoValido(contacto)
        ? 'El teléfono debe tener 10 dígitos.'
        : !consola || !hora
          ? 'Selecciona la consola y la hora de la reserva.'
          : apartadoDeConsola(consola)
            ? 'Esa consola ya está apartada. Elige otra.'
            : ''
    if (msg) return setError(msg)

    const nuevo: Apartado = {
      id: siguienteId(apartados),
      cliente: cliente.trim().replace(/\s+/g, ' '),
      contacto,
      consola,
      hora,
      estado: 'Vigente'
    }
    setApartados((prev) => [...prev, nuevo])
    setSeleccionado(nuevo.id) // queda seleccionado: "Ver detalle" aparece
    volverALista()
  }

  const cambiarEstado = (estado: Estado): void => {
    if (apartadoActivo?.estado !== 'Vigente') return
    setApartados((prev) => prev.map((a) => (a.id === apartadoActivo.id ? { ...a, estado } : a)))
    setVista('lista')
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
                  <span>{consola ? nombreConsola(consola) : 'Seleccionar consola física'}</span>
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
                      {consolas.map((n) => {
                        const ocupada = apartadoDeConsola(n)
                        return (
                          <li key={n}>
                            <button
                              type="button"
                              disabled={!!ocupada}
                              onClick={() => {
                                setCampo('consola', n)
                                setMenuConsolas(false)
                              }}
                              className={cn(
                                'flex w-full items-center justify-between rounded-lg px-3 py-3 text-left text-sm',
                                ocupada ? deshabilitado : 'hover:bg-secondary',
                                consola === n && 'bg-secondary ring-1 ring-primary'
                              )}
                            >
                              <span>{nombreConsola(n)}</span>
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
          <DemoButton className="w-48" onClick={guardarApartado}>
            Guardar apartado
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
          </Panel>
        </div>

        <div className="mt-6">
          <DemoButton secondary className="w-40" onClick={() => setVista('lista')}>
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
      <p className="mb-5 text-lg font-semibold">Hoy · {apartados.length} apartados</p>

      <div className="mb-8 grid grid-cols-3 gap-5">
        <StatCard label="HOY" value={String(apartados.length)} note="Mismo día" tone="amber" />
        <StatCard label="TOLERANCIA" value="10 min" note="Parámetro configurable" tone="orange" />
        <StatCard label="ANTICIPO" value="$0" note="Sin cambios" tone="green" />
      </div>

      {/* Clic en una fila la selecciona; otro clic en la misma la deselecciona */}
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
                    {nombreConsola(item.consola)} - {item.hora} - {item.cliente}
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
        <DemoButton className="w-48" onClick={() => setVista('nuevo')}>
          Nuevo apartado
        </DemoButton>
        {apartadoActivo && (
          <DemoButton secondary className="w-40" onClick={() => setVista('detalle')}>
            Ver detalle
          </DemoButton>
        )}
      </div>
    </>
  )
}