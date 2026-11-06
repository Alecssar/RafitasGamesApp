import { useEffect, useMemo, useState } from 'react'
import { ChevronDown, Minus, Plus } from 'lucide-react'
import { DemoButton, PageHeader, Panel } from '@/components/ui/desktop-ui'
import { cn } from '@/lib/utils'
import { esCancelacion, mensajeError } from '@/lib/api'
import {
  asignarTipoConsola,
  obtenerTiposConsola,
  tipoCorto,
  type TipoConsolaDto,
  cotizarSesion,
  dinero,
  nombreConsola,
  obtenerConsolas,
  obtenerOpciones,
  type ConsolaDto,
  type CotizacionDto,
  type Modalidad,
  type OpcionSesionDto
} from '../services/sesionesApi'

const CONTROLES_INCLUIDOS = 2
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
  claveConsolaInicial,
  claveDesvelada,
  onVolver,
  onContinuar
}: {
  claveConsolaInicial?: number
  claveDesvelada?: number
  onVolver: () => void
  onContinuar: (cotizacion: CotizacionDto, consola: ConsolaDto) => void
}): React.JSX.Element {
  const [consolas, setConsolas] = useState<ConsolaDto[]>([])
  const [clave, setClave] = useState<number | null>(claveConsolaInicial ?? null)
  const [opciones, setOpciones] = useState<OpcionSesionDto[]>([])
  // La desvelada ya está pagada: su sesión es de tiempo abierto y cierra en $0.
  const [modalidad, setModalidad] = useState<Modalidad>(claveDesvelada ? 'Abierto' : 'Fijo')
  const [indice, setIndice] = useState(0)
  const [controles, setControles] = useState(CONTROLES_INCLUIDOS)
  const [error, setError] = useState('')
  const [cotizando, setCotizando] = useState(false)
  // Las consolas físicas pueden cambiar de S a X: el encargado elige el tipo cada vez.
  const [tipos, setTipos] = useState<TipoConsolaDto[]>([])
  const [tipo, setTipo] = useState<number | null>(null)
  const [recargar, setRecargar] = useState(0)

  useEffect(() => {
    const control = new AbortController()
    obtenerTiposConsola(control.signal)
      .then(setTipos)
      .catch(() => setTipos([]))
    return () => control.abort()
  }, [])

  const elegirTipo = async (claveTipo: number): Promise<void> => {
    if (clave === null) return
    try {
      const actualizada = await asignarTipoConsola(clave, claveTipo)
      setConsolas((lista) => lista.map((c) => (c.claveConsola === actualizada.claveConsola ? actualizada : c)))
      setTipo(claveTipo)
      setIndice(0)
      setRecargar((n) => n + 1)
      setError('')
    } catch (e) {
      setError(mensajeError(e, 'No se pudo asignar el tipo de consola.'))
    }
  }

  // Consolas disponibles (y la que venga preseleccionada desde Apartados/Desveladas)
  useEffect(() => {
    const control = new AbortController()
    obtenerConsolas(control.signal)
      .then((lista) => {
        const libres = lista
          .filter((c) => c.estadoConsola === 'Disponible' || c.claveConsola === claveConsolaInicial)
          .sort((a, b) => a.numeroConsola - b.numeroConsola)
        setConsolas(libres)
        setClave((actual) => actual ?? libres[0]?.claveConsola ?? null)
      })
      .catch((e) => {
        if (!esCancelacion(e)) setError(mensajeError(e, 'No se pudieron cargar las consolas.'))
      })
    return () => control.abort()
  }, [claveConsolaInicial])

  // Opciones vigentes (duraciones, promociones y tarifa por hora) de la consola elegida
  useEffect(() => {
    if (clave === null) return
    const control = new AbortController()
    setOpciones([])
    obtenerOpciones(clave, control.signal)
      .then(setOpciones)
      .catch((e) => {
        if (!esCancelacion(e)) setError(mensajeError(e, 'No se pudieron cargar las tarifas.'))
      })
    return () => control.abort()
  }, [clave, recargar])

  const consola = consolas.find((c) => c.claveConsola === clave) ?? null
  const deModalidad = useMemo(() => opciones.filter((o) => o.modalidad === modalidad), [opciones, modalidad])
  const hayPromos = opciones.some((o) => o.modalidad === 'Promoción')
  const opcion = deModalidad[indice] ?? deModalidad[0]
  const extras = Math.max(0, controles - CONTROLES_INCLUIDOS)
  const pagoPrevio = modalidad !== 'Abierto' && !claveDesvelada

  const tarifa = !opcion
    ? '—'
    : modalidad === 'Abierto'
      ? `${dinero(opcion.precioHora ?? 0)} por hora`
      : dinero(opcion.precioBase ?? 0)
  const duracion =
    modalidad === 'Abierto' ? 'Sin límite' : opcion?.duracionMinutos ? `${opcion.duracionMinutos / 60} horas` : '—'

  const elegirModalidad = (m: Modalidad): void => {
    setModalidad(m)
    setIndice(0)
    setError('')
  }

  const continuar = async (): Promise<void> => {
    if (cotizando) return
    if (tipo === null) return setError('Elige si la consola es Series S o Series X.')
    if (!consola || !opcion) return setError('Selecciona consola y una opción vigente.')
    setCotizando(true)
    setError('')
    try {
      const cotizacion = await cotizarSesion({
        claveConsola: consola.claveConsola,
        modalidad,
        cantidadControles: controles,
        duracionMinutos: modalidad === 'Fijo' ? opcion.duracionMinutos : null,
        clavePromocion: modalidad === 'Promoción' ? opcion.clavePromocion : null
      })
      onContinuar(cotizacion, consola)
    } catch (e) {
      setError(mensajeError(e, 'No se pudo calcular la sesión.'))
    } finally {
      setCotizando(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Iniciar sesión / Configurar sesión"
        subtitle={claveDesvelada ? `Sesión de la desvelada #${claveDesvelada} · ya pagada` : 'Datos previos'}
      />

      <div className="grid gap-6 xl:grid-cols-[1.7fr_1fr]">
        <Panel className="space-y-5 p-5">
          <div>
            <p className={etiqueta}>Consola</p>
            <div className="relative">
              <select
                value={clave ?? ''}
                disabled={!!claveDesvelada}
                onChange={(e) => {
                  setClave(Number(e.target.value))
                  setIndice(0)
                  setTipo(null)
                }}
                className={cn(campo, 'appearance-none outline-none [color-scheme:dark]')}
              >
                {consolas.length === 0 && <option value="">Sin consolas disponibles</option>}
                {consolas.map((c) => (
                  <option key={c.claveConsola} value={c.claveConsola}>
                    {nombreConsola(c.numeroConsola)}
                  </option>
                ))}
              </select>
              <ChevronDown className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground" />
            </div>
          </div>

          <div>
            <p className={etiqueta}>Tipo de consola</p>
            <div className="grid grid-cols-2 gap-3">
              {tipos.map((t) => (
                <button
                  key={t.claveTipoConsola}
                  type="button"
                  onClick={() => void elegirTipo(t.claveTipoConsola)}
                  className={claseModalidad(tipo === t.claveTipoConsola)}
                >
                  {tipoCorto(t.nombre)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className={etiqueta}>Modalidad</p>
            <div className="grid grid-cols-3 gap-3">
              <button
                type="button"
                disabled={!!claveDesvelada}
                onClick={() => elegirModalidad('Fijo')}
                className={claseModalidad(modalidad === 'Fijo')}
              >
                Tiempo fijo / normal
              </button>
              <button
                type="button"
                disabled={!hayPromos || !!claveDesvelada}
                title={hayPromos ? undefined : 'Sin promociones vigentes para esta consola'}
                onClick={() => elegirModalidad('Promoción')}
                className={claseModalidad(modalidad === 'Promoción')}
              >
                Promoción
              </button>
              <button
                type="button"
                onClick={() => elegirModalidad('Abierto')}
                className={claseModalidad(modalidad === 'Abierto')}
              >
                Tiempo abierto
              </button>
            </div>
            {!hayPromos && opciones.length > 0 && !claveDesvelada && (
              <p className="mt-2 text-[11px] text-amber-500">Esta consola no tiene promociones vigentes.</p>
            )}
          </div>

          {modalidad !== 'Abierto' && (
            <div>
              <p className={etiqueta}>{modalidad === 'Fijo' ? 'Duración' : 'Promoción'}</p>
              <div className="relative">
                <select
                  value={indice}
                  onChange={(e) => setIndice(Number(e.target.value))}
                  className={cn(campo, 'appearance-none outline-none [color-scheme:dark]')}
                >
                  {deModalidad.length === 0 && <option value={0}>Sin opciones vigentes</option>}
                  {deModalidad.map((o, i) => (
                    <option key={`${o.etiqueta}-${i}`} value={i}>
                      {o.etiqueta} · {dinero(o.precioBase ?? 0)}
                    </option>
                  ))}
                </select>
                <ChevronDown className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground" />
              </div>
            </div>
          )}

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
                Hasta {CONTROLES_INCLUIDOS} incluidos · {pagoPrevio ? 'los extra se pagan junto con el pago previo' : 'los extra se cobran al terminar'}
              </p>
            </div>
            <div>
              <p className={etiqueta}>Duración</p>
              <div className={campo}>{duracion}</div>
            </div>
          </div>

          <div>
            <p className={etiqueta}>Condición</p>
            <div className={campo}>
              {claveDesvelada ? 'Pagada con la desvelada' : pagoPrevio ? 'Pago previo requerido' : 'Pago al terminar'}
            </div>
          </div>
        </Panel>

        <div className="space-y-6">
          <Panel className="space-y-3 p-5">
            <span className="inline-block rounded-lg border border-emerald-500/60 bg-emerald-500/10 px-3 py-1 text-xs text-emerald-500">
              {consola ? 'Disponible' : 'Sin consola'}
            </span>
            <h2 className="text-lg font-bold">Todo listo para continuar</h2>
            <p className="text-sm text-muted-foreground">
              {pagoPrevio
                ? 'La sesión aún no inicia. El pago se registra antes del inicio.'
                : 'La sesión inicia al confirmar en el resumen.'}
            </p>
          </Panel>

          <Panel className="space-y-4 p-5">
            <h2 className="text-lg font-bold uppercase">Cálculo automático</h2>
            {[
              ['Cargo base', tarifa],
              ['Controles extra', String(extras)],
              ['Cobro', claveDesvelada ? 'Ya pagado' : pagoPrevio ? 'Previo (fijo / promoción)' : 'Al terminar']
            ].map(([titulo, valor]) => (
              <div key={titulo} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">{titulo}</span>
                <Pill>{valor}</Pill>
              </div>
            ))}
          </Panel>
        </div>
      </div>

      {error && <p className="mt-4 text-sm text-red-500">{error}</p>}
      <div className="mt-6 flex flex-wrap gap-4">
        <DemoButton className="w-fit" onClick={() => void continuar()}>
          {cotizando ? 'Calculando…' : 'Continuar al resumen'}
        </DemoButton>
        <DemoButton secondary className="w-fit" onClick={onVolver}>
          Cancelar configuración
        </DemoButton>
      </div>
    </>
  )
}
