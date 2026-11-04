import { pedir } from '@/lib/api'

// ---------- Tipos (iguales a los DTO del backend) ----------

export type EstadoApartado = 'Vigente' | 'Atendido' | 'Liberado'

export interface ApartadoDto {
  claveApartado: number
  folio: string
  claveConsola: number
  numeroConsola: number
  tipoConsola: string
  nombreCliente: string
  telefonoCliente: string
  fechaHoraReservada: string
  estado: EstadoApartado
  toleranciaMinutos: number
}

export interface ConsolaDto {
  claveConsola: number
  numeroConsola: number
  tipoConsola: string
  estadoConsola: string
}

// ---------- Apartados ----------

export function obtenerApartados(signal?: AbortSignal): Promise<ApartadoDto[]> {
  return pedir<ApartadoDto[]>('/api/apartados', { signal })
}

export function crearApartado(datos: {
  nombreCliente: string
  telefonoCliente: string
  claveConsola: number
  fechaHoraReservada: string
}): Promise<ApartadoDto> {
  return pedir<ApartadoDto>('/api/apartados', { method: 'POST', body: datos })
}

export function atenderApartado(clave: number): Promise<ApartadoDto> {
  return pedir<ApartadoDto>(`/api/apartados/${clave}/atender`, { method: 'POST' })
}

export function liberarApartado(clave: number): Promise<ApartadoDto> {
  return pedir<ApartadoDto>(`/api/apartados/${clave}/liberar`, { method: 'POST' })
}

// ---------- Consolas (para el selector) ----------

export function obtenerConsolas(signal?: AbortSignal): Promise<ConsolaDto[]> {
  return pedir<ConsolaDto[]>('/api/consolas', { signal })
}
