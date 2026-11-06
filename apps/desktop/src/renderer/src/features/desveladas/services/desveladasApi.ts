import { nullSi, pedir } from '@/lib/api'

// ---------- Tipos (iguales a los DTO del backend de Desveladas) ----------

export interface DesveladaResumenDto {
  claveDesvelada: number
  nombreCliente: string
  telefonoCliente: string
  fechaHoraProgramada: string
  estadoDesvelada: string
  totalConsolas: number
  totalPersonas: number
  total: number
  pagado: number
  saldo: number
}

export interface DesveladaDetalleDto extends Omit<DesveladaResumenDto, 'totalConsolas' | 'totalPersonas'> {
  consolas: {
    claveConsola: number
    numeroConsola: number
    tipoConsola: string
    cantidadPersonas: number
    precioPorPersona: number
    subtotal: number
  }[]
  pagos: { clavePago: number; montoPagado: number; metodoPago: string; fechaHoraPago: string }[]
}

export interface CotizacionDesveladaDto {
  consolas: {
    claveConsola: number
    numeroConsola: number
    tipoConsola: string
    cantidadPersonas: number
    precioPorPersona: number
    subtotal: number
  }[]
  totalPersonas: number
  total: number
  porcentajeAnticipo: number
  anticipoMinimo: number
}

/** claveTipoConsola: Series S / X, lo elige el encargado (null = aún sin elegir). */
export type FilaDesvelada = { claveConsola: number; cantidadPersonas: number; claveTipoConsola: number | null }

// ---------- Llamadas ----------

export const obtenerDesveladas = (signal?: AbortSignal): Promise<DesveladaResumenDto[]> =>
  pedir<DesveladaResumenDto[]>('/api/desveladas', { signal })

export const obtenerDesvelada = (clave: number, signal?: AbortSignal): Promise<DesveladaDetalleDto | null> =>
  nullSi(404, pedir<DesveladaDetalleDto>(`/api/desveladas/${clave}`, { signal }))

export const cotizarDesvelada = (
  fechaHoraProgramada: string,
  consolas: FilaDesvelada[],
  signal?: AbortSignal
): Promise<CotizacionDesveladaDto> =>
  pedir<CotizacionDesveladaDto>('/api/desveladas/cotizacion', {
    method: 'POST',
    body: { fechaHoraProgramada, consolas },
    signal
  })

export const registrarDesvelada = (datos: {
  nombreCliente: string
  telefonoCliente: string
  fechaHoraProgramada: string
  consolas: FilaDesvelada[]
}): Promise<{ claveDesvelada: number; total: number; anticipoMinimo: number }> =>
  pedir('/api/desveladas', { method: 'POST', body: datos })

export const pagarDesvelada = (
  clave: number,
  monto: number,
  metodoPago: 'Efectivo' | 'Transferencia'
): Promise<{ estadoDesvelada: string; pagado: number; saldo: number }> =>
  pedir(`/api/desveladas/${clave}/pagos`, { method: 'POST', body: { monto, metodoPago } })

/** Regla del negocio: la desvelada es siempre hoy a las 21:00 (hora local). */
export const fechaDesveladaHoy = (): string => {
  const hoy = new Date()
  return new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate(), 21, 0).toISOString()
}

export const folioDesvelada = (clave: number): string => `DV-${String(clave).padStart(4, '0')}`
