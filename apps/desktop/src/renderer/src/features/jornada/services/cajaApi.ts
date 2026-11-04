import { nullSi, pedir } from '@/lib/api'

// ---------- Tipos (iguales a los DTO del backend de Caja) ----------

export interface ArticuloDto {
  claveTipoArticulo: number
  nombre: string
}

export interface ConteoArticuloDto {
  claveTipoArticulo: number
  cantidad: number
}

export interface ConteoArticuloDetalleDto {
  claveTipoArticulo: number
  nombre: string
  cantidad: number
}

export interface JornadaDto {
  claveJornada: number
  fechaHoraApertura: string
  fechaHoraCierre: string | null
  fondoInicial: number
  abierta: boolean
}

export interface ResumenCajaDto {
  claveJornada: number
  fechaHoraApertura: string
  fondoInicial: number
  cobrosEfectivo: number
  transferencias: number
  totalRetirado: number
  numeroRetiros: number
  efectivoEsperado: number
  conteoInicial: ConteoArticuloDetalleDto[]
}

export interface MovimientoCajaDto {
  fechaHora: string
  tipo: 'Cobro' | 'Transferencia' | 'Retiro'
  motivo: string
  monto: number
}

export interface RetiroDto {
  claveRetiro: number
  montoRetirado: number
  motivo: string
  fechaHoraRetiro: string
}

export interface ConteoComparadoDto {
  claveTipoArticulo: number
  nombre: string
  cantidadSistema: number
  cantidadFisica: number
  diferencia: number
}

export interface CorteDetalleDto {
  claveCorte: number
  folio: string
  claveJornada: number
  fondoInicial: number
  cobrosEfectivo: number
  transferencias: number
  totalRetirado: number
  efectivoEsperado: number
  efectivoContado: number
  diferencia: number
  estado: 'Precorte' | 'Cerrada'
  conteo: ConteoComparadoDto[]
}

export interface CorteResumenDto {
  claveCorte: number
  folio: string
  estado: string
}

// ---------- Jornada ----------

export function obtenerArticulos(signal?: AbortSignal): Promise<ArticuloDto[]> {
  return pedir<ArticuloDto[]>('/api/jornadas/articulos', { signal })
}

export function abrirJornada(
  fondoInicial: number,
  conteoInicial: ConteoArticuloDto[]
): Promise<JornadaDto> {
  return pedir<JornadaDto>('/api/jornadas/apertura', {
    method: 'POST',
    body: { fondoInicial, conteoInicial }
  })
}

// ---------- Caja y retiros ----------

/** null = no hay jornada abierta. */
export function obtenerResumenCaja(signal?: AbortSignal): Promise<ResumenCajaDto | null> {
  return nullSi(409, pedir<ResumenCajaDto>('/api/caja/resumen', { signal }))
}

/** null = no hay jornada abierta. */
export function obtenerMovimientos(signal?: AbortSignal): Promise<MovimientoCajaDto[] | null> {
  return nullSi(409, pedir<MovimientoCajaDto[]>('/api/caja/movimientos', { signal }))
}

export function registrarRetiro(montoRetirado: number, motivo: string): Promise<RetiroDto> {
  return pedir<RetiroDto>('/api/caja/retiros', {
    method: 'POST',
    body: { montoRetirado, motivo }
  })
}

// ---------- Cortes ----------

export function generarPrecorte(
  efectivoContado: number,
  conteoFinal: ConteoArticuloDto[]
): Promise<CorteDetalleDto> {
  return pedir<CorteDetalleDto>('/api/caja/cortes/precorte', {
    method: 'POST',
    body: { efectivoContado, conteoFinal }
  })
}

/** null = no hay precorte pendiente. */
export function obtenerPrecortePendiente(signal?: AbortSignal): Promise<CorteDetalleDto | null> {
  return nullSi(404, pedir<CorteDetalleDto>('/api/caja/cortes/pendiente', { signal }))
}

export function obtenerHistorialCortes(signal?: AbortSignal): Promise<CorteResumenDto[]> {
  return pedir<CorteResumenDto[]>('/api/caja/cortes', { signal })
}

/** null = el corte no existe. */
export function obtenerCorte(claveCorte: number, signal?: AbortSignal): Promise<CorteDetalleDto | null> {
  return nullSi(404, pedir<CorteDetalleDto>(`/api/caja/cortes/${claveCorte}`, { signal }))
}
