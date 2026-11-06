import { nullSi, pedir } from '@/lib/api'

// ---------- Tipos (iguales a los DTO del backend de Sesiones) ----------

export type Modalidad = 'Fijo' | 'Promoción' | 'Abierto'
export type MetodoPago = 'Efectivo' | 'Transferencia'

export interface ConsolaDto {
  claveConsola: number
  numeroConsola: number
  tipoConsola: string
  estadoConsola: string
  /** Ocupada por la sesión de una desvelada. */
  enDesvelada?: boolean
}

export interface OpcionSesionDto {
  modalidad: Modalidad
  etiqueta: string
  duracionMinutos: number | null
  claveTarifa: number | null
  clavePromocion: number | null
  precioBase: number | null
  precioHora: number | null
}

export interface CotizacionDto {
  claveConsola: number
  modalidad: Modalidad
  duracionMinutos: number | null
  claveTarifa: number | null
  clavePromocion: number | null
  cantidadControles: number
  controlesIncluidos: number
  controlesExtra: number
  precioHoraAplicado: number | null
  precioBase: number | null
  precioControlesExtra: number
  total: number | null
  requierePagoPrevio: boolean
  montoAnticipo: number | null
}

export interface RegistroDto {
  claveSesionJuego: number
  claveConsola: number
  estadoSesion: string
  modalidad: string
}

export interface SesionDto {
  claveSesionJuego: number
  claveConsola: number
  modalidadSesion: string
  estadoSesion: string
  fechaHoraInicio: string | null
  cantidadControles: number
}

export interface MonitoreoDto {
  claveSesionJuego: number
  claveConsola: number
  modalidad: string
  estadoSesion: string
  duracionContratadaMinutos: number | null
  tiempoEfectivoSegundos: number
  tiempoRestanteSegundos: number | null
  cantidadControles: number
  claveDesvelada?: number | null
  liberacionDesvelada?: string | null
}

export interface CierreDto {
  claveSesionJuego: number
  tiempoEfectivoSegundos: number
  horasCobradas: number
  importeHoras: number
  importeControlesExtra: number
  total: number
}

export interface CotizacionControlesDto {
  cantidadActual: number
  cantidadAgregar: number
  importeAdicional: number
}

export interface OpcionesCambioDto {
  claveConsolaActual: number
  numeroConsolaActual: number
  serieActual: string
  consolasDisponibles: {
    claveConsola: number
    numeroConsola: number
    tipoConsola: string
    serie: string
    compatible: boolean
  }[]
}

// ---------- Llamadas ----------

export const obtenerConsolas = (signal?: AbortSignal): Promise<ConsolaDto[]> =>
  pedir<ConsolaDto[]>('/api/consolas', { signal })

export const obtenerOpciones = (claveConsola: number, signal?: AbortSignal): Promise<OpcionSesionDto[]> =>
  pedir<OpcionSesionDto[]>(`/api/sesiones/opciones/${claveConsola}`, { signal })

export const cotizarSesion = (datos: {
  claveConsola: number
  modalidad: Modalidad
  cantidadControles: number
  duracionMinutos: number | null
  clavePromocion: number | null
}): Promise<CotizacionDto> => pedir<CotizacionDto>('/api/sesiones/cotizacion', { method: 'POST', body: datos })

export const registrarSesion = (
  c: CotizacionDto,
  extra: { metodoPago?: MetodoPago; claveDesvelada?: number | null } = {}
): Promise<RegistroDto> =>
  pedir<RegistroDto>('/api/sesiones', {
    method: 'POST',
    body: {
      claveConsola: c.claveConsola,
      modalidad: c.modalidad,
      cantidadControles: c.cantidadControles,
      // Fijo manda la duración; Promoción manda solo la promoción.
      duracionMinutos: c.modalidad === 'Fijo' ? c.duracionMinutos : null,
      clavePromocion: c.modalidad === 'Promoción' ? c.clavePromocion : null,
      metodoPago: extra.metodoPago ?? null,
      claveDesvelada: extra.claveDesvelada ?? null
    }
  })

/** null = la consola no tiene sesión activa. */
export const obtenerSesionActiva = (claveConsola: number, signal?: AbortSignal): Promise<SesionDto | null> =>
  nullSi(404, pedir<SesionDto>(`/api/sesiones/activa/consola/${claveConsola}`, { signal }))

export const obtenerMonitoreo = (claveSesion: number, signal?: AbortSignal): Promise<MonitoreoDto> =>
  pedir<MonitoreoDto>(`/api/sesiones/${claveSesion}/monitoreo`, { signal })

export const pausarSesion = (claveSesion: number): Promise<SesionDto> =>
  pedir<SesionDto>(`/api/sesiones/${claveSesion}/pausar`, { method: 'POST' })

export const reanudarSesion = (claveSesion: number): Promise<SesionDto> =>
  pedir<SesionDto>(`/api/sesiones/${claveSesion}/reanudar`, { method: 'POST' })

export const cotizarCierre = (claveSesion: number): Promise<CierreDto> =>
  pedir<CierreDto>(`/api/sesiones/${claveSesion}/cierre`)

export const finalizarSesion = (
  claveSesion: number,
  datos: { metodoPago: MetodoPago; totalConfirmado: number; montoRecibido: number }
): Promise<SesionDto> => pedir<SesionDto>(`/api/sesiones/${claveSesion}/finalizar`, { method: 'POST', body: datos })

export const cotizarControles = (claveSesion: number, cantidadAgregar: number): Promise<CotizacionControlesDto> =>
  pedir<CotizacionControlesDto>(`/api/sesiones/${claveSesion}/controles/cotizacion?cantidadAgregar=${cantidadAgregar}`)

export const agregarControles = (
  claveSesion: number,
  datos: {
    cantidadEsperada: number
    cantidadAgregar: number
    importeAdicionalConfirmado: number
    metodoPago?: MetodoPago
  }
): Promise<SesionDto> => pedir<SesionDto>(`/api/sesiones/${claveSesion}/controles`, { method: 'POST', body: datos })

export const opcionesCambio = (claveSesion: number): Promise<OpcionesCambioDto> =>
  pedir<OpcionesCambioDto>(`/api/sesiones/${claveSesion}/cambio-consola/opciones`)

export const cambiarConsola = (
  claveSesion: number,
  claveConsolaOrigenEsperada: number,
  claveConsolaDestino: number
): Promise<SesionDto> =>
  pedir<SesionDto>(`/api/sesiones/${claveSesion}/cambiar-consola`, {
    method: 'POST',
    body: { claveConsolaOrigenEsperada, claveConsolaDestino }
  })

// ---------- Utilidades ----------

export const nombreConsola = (n: number): string => `Consola ${String(n).padStart(2, '0')}`

export const serieDe = (tipo: string): 'S' | 'X' => (/series\s*x/i.test(tipo) ? 'X' : 'S')

export const dinero = (n: number): string =>
  `$${n.toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export const reloj = (total: number): string => {
  const t = Math.max(0, Math.floor(total))
  return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60]
    .map((n) => String(n).padStart(2, '0'))
    .join(':')
}

// ---------- Tipo de consola (lo elige el encargado al usarla) ----------

export interface TipoConsolaDto {
  claveTipoConsola: number
  nombre: string
}

export const obtenerTiposConsola = (signal?: AbortSignal): Promise<TipoConsolaDto[]> =>
  pedir<TipoConsolaDto[]>('/api/configuracion/promociones/tipos-consola', { signal })

/** Solo se puede cambiar si la consola está Disponible. */
export const asignarTipoConsola = (claveConsola: number, claveTipoConsola: number): Promise<ConsolaDto> =>
  pedir<ConsolaDto>(`/api/consolas/${claveConsola}/tipo`, { method: 'POST', body: { claveTipoConsola } })

/** "Xbox Series S" -> "Series S" */
export const tipoCorto = (nombre: string): string => nombre.replace(/^Xbox\s+/i, '')
