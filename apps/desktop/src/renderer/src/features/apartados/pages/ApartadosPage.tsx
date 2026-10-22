import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import calendarIcon from '@/assets/icons8-calendar-32.png'
import { DemoButton, PageHeader, Panel, StatCard } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'

// ---------- Tipos ----------
type Estado = 'Vigente' | 'Atendido' | 'Liberado'
type Vista = 'lista' | 'nuevo' | 'detalle' // pantallas de la página
type Tipo = 'X' | 'S' // Series X o Series S

type Apartado = {
  id: string
  cliente: string
  contacto: string
  consola: string
  hora: string
  estado: Estado
}

type Consola = { numero: string; tipo: Tipo }

// ---------- Datos fijos ----------
const TEXTO_TOLERANCIA = '10 minutos'

// 13 consolas: 6 Series X y 7 Series S
const consolas: Consola[] = [
  ...['01', '02', '03', '04', '05', '06'].map((numero) => ({ numero, tipo: 'X' as Tipo })),
  ...['07', '08', '09', '10', '11', '12', '13'].map((numero) => ({ numero, tipo: 'S' as Tipo }))
]
const tiposOrden: Tipo[] = ['X', 'S']

// Filas del panel "Condiciones"
const condiciones = [
  ['Anticipo', 'No aplica'],
  ['Vigencia', 'Solo mismo día'],
  ['Tolerancia', TEXTO_TOLERANCIA]
]

// Colores de cada estado en la tabla
const estadoStyles: Record<Estado, string> = {
  Vigente: 'border-emerald-500/70 bg-emerald-950/60 text-emerald-500',
  Atendido: 'border-sky-500/70 bg-sky-950/60 text-sky-400',
  Liberado: 'border-red-500/70 bg-red-950/60 text-red-500'
}

// Datos iniciales (viven en memoria mientras la app esté abierta)
const apartadosIniciales: Apartado[] = [
  {
    id: 'AP-001',
    cliente: 'Cliente ejemplo',
    contacto: '9931234567',
    consola: '04',
    hora: '18:30',
    estado: 'Vigente'
  },
  {
    id: 'AP-002',
    cliente: 'Cliente ejemplo',
    contacto: '9937654321',
    consola: '05',
    hora: '20:20',
    estado: 'Vigente'
  }
]

// ---------- Estilos reutilizados ----------
const inputBase =
  'flex h-11 w-full items-center justify-between rounded-xl border border-border bg-secondary px-4 text-left text-sm text-foreground outline-none placeholder:text-muted-foreground focus:border-primary'
const deshabilitado = 'cursor-not-allowed opacity-50'
const errorBorde = 'border-red-500 focus:border-red-500'

// ---------- Funciones de apoyo ----------

// Busca una consola por su número
const buscarConsola = (numero: string): Consola | undefined =>
  consolas.find((c) => c.numero === numero)

// Texto de la consola, ej. "Consola 04 · Series X"
const nombreConsola = (numero: string): string => {
  const c = buscarConsola(numero)
  return c ? `Consola ${c.numero} · Series ${c.tipo}` : `Consola ${numero}`
}

// Da formato al teléfono: 993 123 4567
const formatoTelefono = (v: string): string =>
  v.length === 10 ? `${v.slice(0, 3)} ${v.slice(3, 6)} ${v.slice(6)}` : v

// Genera el siguiente folio (AP-003, AP-004...) sin repetir
const siguienteId = (lista: Apartado[]): string => {
  const max = lista.reduce((m, a) => Math.max(m, Number(a.id.slice(3)) || 0), 0)
  return `AP-${String(max + 1).padStart(3, '0')}`
}

// ---------- Validaciones ----------
const LETRAS = 'A-Za-zÁÉÍÓÚÜÑáéíóúüñ'
const REGEX_NO_PERMITIDO = new RegExp(`[^${LETRAS}\\s]`, 'g')
const REGEX_NO_LETRA = new RegExp(`[^${LETRAS}]`, 'g')

// Deja solo letras y espacios (bloquea números y símbolos)
const soloLetras = (v: string): string => v.replace(REGEX_NO_PERMITIDO, '')

// Deja solo números, máximo 10
const soloDigitos = (v: string): string => v.replace(/\D/g, '').slice(0, 10)

// Nombre completo
const nombreValido = (v: string): boolean => {
  const partes = v.trim().split(/\s+/).filter(Boolean)
  return partes.length >= 2 && partes.every((p) => p.replace(REGEX_NO_LETRA, '').length >= 2)
}

// Teléfono válido: exactamente 10 dígitos
const telefonoValido = (v: string): boolean => /^\d{10}$/.test(v)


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

// consola (verde si está libre, roja si está apartada)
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

// Página principal 

export function ApartadosPage(): React.JSX.Element {
  // Pantalla actual, lista de apartados y fila seleccionada
  const [vista, setVista] = useState<Vista>('lista')
  const [apartados, setApartados] = useState<Apartado[]>(apartadosIniciales)
  const [seleccionado, setSeleccionado] = useState<string | null>(null)

  // Campos del formulario
  const [cliente, setCliente] = useState('')
  const [contacto, setContacto] = useState('')
  const [consola, setConsola] = useState('')
  const [hora, setHora] = useState('')
  const [menuConsolas, setMenuConsolas] = useState(false) // menú de consolas abierto/cerrado
  const [error, setError] = useState('') // mensaje de error general
  const [intentado, setIntentado] = useState(false) // true después de pulsar "Guardar"

  //  detalle apartado
  const apartadoActivo = apartados.find((a) => a.id === seleccionado)

  // Errores por campo (solo se muestran después de intentar guardar)
  const errorNombre = intentado && !nombreValido(cliente)
  const errorTelefono = intentado && !telefonoValido(contacto)

  // alerta (si está ocupada)
  const apartadoDeConsola = (numero: string): Apartado | undefined =>
    apartados.find((a) => a.consola === numero && a.estado === 'Vigente')

  // Borra todos los campos del formulario
  const limpiarFormulario = (): void => {
    setCliente('')
    setContacto('')
    setConsola('')
    setHora('')
    setMenuConsolas(false)
    setError('')
    setIntentado(false)
  }

  // Limpia el formulario y regresa a la lista
  const volverALista = (): void => {
    limpiarFormulario()
    setVista('lista')
  }

  // Valida los datos y guarda el nuevo apartado
  const guardarApartado = (): void => {
    setIntentado(true)

    if (!nombreValido(cliente)) {
      setError('Escribe el nombre completo del cliente (nombre y apellido).')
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
    if (apartadoDeConsola(consola)) {
      setError('Esa consola ya está apartada. Elige otra.')
      return
    }

    const nuevo: Apartado = {
      id: siguienteId(apartados),
      cliente: cliente.trim().replace(/\s+/g, ' '), // quita espacios de más
      contacto,
      consola,
      hora,
      estado: 'Vigente'
    }
    setApartados((prev) => [...prev, nuevo])
    setSeleccionado(nuevo.id)
    volverALista()
  }

  // Cambia el estado del apartado 
  const cambiarEstado = (estado: Estado): void => {
    if (!apartadoActivo || apartadoActivo.estado !== 'Vigente') return
    setApartados((prev) => prev.map((a) => (a.id === apartadoActivo.id ? { ...a, estado } : a)))
    setVista('lista')
  }

  //Nuevo apartado
  if (vista === 'nuevo') {
    return (
      <>
        <PageHeader title="Nuevo apartado" subtitle="Reserva una consola para hoy" />

        <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
          <Panel className="space-y-4 p-6">
            <h2 className="text-lg font-bold uppercase">Crear apartado</h2>

            {/* Nombre: solo letras, nombre y apellido */}
            <FieldCard label="Cliente">
              <input
                className={cn(inputBase, errorNombre && errorBorde)}
                placeholder="Nombre del cliente"
                autoComplete="off"
                value={cliente}
                onChange={(e) => {
                  setCliente(soloLetras(e.target.value))
                  setError('')
                }}
              />
              <p
                className={cn(
                  'mt-2 text-xs',
                  errorNombre ? 'text-red-500' : 'text-muted-foreground'
                )}
              >
              </p>
            </FieldCard>

            {/* Teléfono: solo números, 10 dígitos */}
            <FieldCard label="Contacto">
              <input
                className={cn(inputBase, errorTelefono && errorBorde)}
                placeholder="Número de contacto"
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
                  errorTelefono ? 'text-red-500' : 'text-muted-foreground'
                )}
              >
                {contacto.length}/10 dígitos
              </p>
            </FieldCard>

            {/* Menú desplegable de consolas, agrupadas por Series */}
            <FieldCard label="Consola disponible">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuConsolas((v) => !v)}
                  className={cn(inputBase, !consola && 'text-muted-foreground')}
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
                    {/* Capa invisible: cierra el menú al hacer clic fuera */}
                    <button
                      type="button"
                      aria-label="Cerrar menú"
                      className="fixed inset-0 z-10 cursor-default"
                      onClick={() => setMenuConsolas(false)}
                    />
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
                                const ocupada = apartadoDeConsola(c.numero)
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
                                        ocupada ? deshabilitado : 'hover:bg-secondary',
                                        consola === c.numero && 'bg-secondary ring-1 ring-primary'
                                      )}
                                    >
                                      <span>{nombreConsola(c.numero)}</span>
                                      <Disponibilidad
                                        ocupada={!!ocupada}
                                        texto={ocupada ? `Apartada · ${ocupada.hora}` : 'Disponible'}
                                      />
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

            {/* Hora de la reserva (siempre es para hoy) */}
            <FieldCard label="Hora reservada">
              <div className={cn(inputBase, 'gap-3')}>
                <span className="text-muted-foreground">Hoy ·</span>
                <input
                  type="time"
                  className="h-full flex-1 bg-transparent text-sm text-foreground outline-none [color-scheme:dark] [&::-webkit-calendar-picker-indicator]:opacity-0"
                  value={hora}
                  onChange={(e) => {
                    setHora(e.target.value)
                    setError('')
                  }}
                />
                <img src={calendarIcon} alt="Calendario" className="size-5 shrink-0 object-contain" />
              </div>
            </FieldCard>

            {error && <p className="text-sm text-red-500">{error}</p>}
          </Panel>

          {/* Panel lateral con las condiciones */}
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

  // Resumen / Detalle de apartado
  if (vista === 'detalle' && apartadoActivo) {
    const puedeActuar = apartadoActivo.estado === 'Vigente' // solo se actúa sobre apartados vigentes
    const filas: [string, string][] = [
      ['Cliente', apartadoActivo.cliente],
      ['Teléfono', formatoTelefono(apartadoActivo.contacto)],
      ['Consola', nombreConsola(apartadoActivo.consola)],
      ['Hora reservada', apartadoActivo.hora],
      ['Estado', apartadoActivo.estado],
      ['Tolerancia', TEXTO_TOLERANCIA]
    ]

    return (
      <>
        <PageHeader
          title="Resumen / Detalle de apartado"
          subtitle="Consulta de reserva, llegada y tolerancia"
        />

        <div className="grid gap-6 xl:grid-cols-[1.8fr_1fr]">
          {/* Datos del apartado */}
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

          {/* Acciones: atender (cliente llegó) o liberar la consola */}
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

  //Vista de Lista 
  return (
    <>
      <PageHeader title="Apartados" subtitle="Reservas normales del día" />
      <p className="mb-5 text-lg font-semibold">Hoy · {apartados.length} apartados</p>

      {/* Tarjetas de resumen */}
      <div className="mb-8 grid grid-cols-3 gap-5">
        <StatCard label="HOY" value={String(apartados.length)} note="Mismo día" tone="amber" />
        <StatCard label="TOLERANCIA" value="10 min" note="Parámetro configurable" tone="orange" />
        <StatCard label="ANTICIPO" value="$0" note="Sin cambios" tone="green" />
      </div>

      {/* Tabla de apartados: al hacer clic en una fila se selecciona */}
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
              const anillo = seleccionado === item.id && 'ring-2 ring-primary' // resalta la fila elegida
              return (
                <tr
                  key={item.id}
                  onClick={() => setSeleccionado(item.id)}
                  className="cursor-pointer"
                >
                  <td
                    className={cn(
                      'rounded-xl bg-secondary px-3 py-4 text-left text-muted-foreground',
                      anillo
                    )}
                  >
                    {item.id}
                  </td>
                  <td className={cn('rounded-xl bg-secondary px-3 py-4 text-center', anillo)}>
                    Consola {item.consola} - {item.hora} - {item.cliente}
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

      {/* "Ver detalle" solo funciona si hay una fila seleccionada */}
      <div className="mt-8 flex gap-8">
        <DemoButton
          secondary
          className={cn('w-40', !apartadoActivo && deshabilitado)}
          onClick={() => apartadoActivo && setVista('detalle')}
        >
          Ver detalle
        </DemoButton>
        <DemoButton className="w-48" onClick={() => setVista('nuevo')}>
          Nuevo apartado
        </DemoButton>
      </div>
    </>
  )
}
