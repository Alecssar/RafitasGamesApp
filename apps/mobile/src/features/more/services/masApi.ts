import { obtenerUrlBaseApi } from '../../../config/api';

// Servicios de la pestaña "Más": apartados, transferencias, tarifas y seguridad.

// ---------- Tipos (iguales a los DTO del backend) ----------

export interface ApartadoDto {
  claveApartado: number;
  folio: string;
  claveConsola: number;
  numeroConsola: number;
  tipoConsola: string;
  nombreCliente: string;
  telefonoCliente: string;
  fechaHoraReservada: string;
  estado: 'Vigente' | 'Atendido' | string;
  toleranciaMinutos: number;
}

export interface TransferenciaDto {
  clavePago: number;
  folio: string;
  montoPagado: number;
  origen: string;
  descripcion: string;
  estado: 'Pendiente' | 'Verificada' | string;
  fechaHoraPago: string;
}

export interface TarifaOpcionDto {
  clave: string;
  descripcion: string;
  precioActual: number;
}

export interface ConfiguracionTarifasDto {
  tarifas: TarifaOpcionDto[];
  precioControlExtra: number | null;
}

export interface EstadoClavesDto {
  claveDuenoConfigurada: boolean;
  claveEncargadoConfigurada: boolean;
}

// ---------- Utilidad interna ----------

export class MasApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'MasApiError';
  }
}

async function pedir<T>(
  ruta: string,
  opciones: { method?: 'GET' | 'POST'; body?: unknown; signal?: AbortSignal } = {}
): Promise<T> {
  const { method = 'GET', body, signal } = opciones;
  const respuesta = await fetch(`${obtenerUrlBaseApi()}${ruta}`, {
    method,
    headers: {
      Accept: 'application/json',
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  let datos: unknown = null;
  try {
    datos = await respuesta.json();
  } catch {
    datos = null;
  }

  if (!respuesta.ok) {
    let mensaje = `Error HTTP ${respuesta.status}`;
    if (datos !== null && typeof datos === 'object') {
      const problema = datos as { detail?: unknown };
      if (typeof problema.detail === 'string') mensaje = problema.detail;
    }
    throw new MasApiError(mensaje, respuesta.status);
  }

  return datos as T;
}

// ---------- Apartados ----------

export function obtenerApartados(signal?: AbortSignal): Promise<ApartadoDto[]> {
  return pedir<ApartadoDto[]>('/api/apartados', { signal });
}

/** null = el apartado no existe. */
export async function obtenerApartado(clave: number, signal?: AbortSignal): Promise<ApartadoDto | null> {
  if (!Number.isInteger(clave) || clave <= 0) throw new Error('Identificador de apartado inválido.');
  try {
    return await pedir<ApartadoDto>(`/api/apartados/${clave}`, { signal });
  } catch (e) {
    if (e instanceof MasApiError && e.status === 404) return null;
    throw e;
  }
}

export function crearApartado(datos: {
  nombreCliente: string;
  telefonoCliente: string;
  claveConsola: number;
  fechaHoraReservada: string;
}): Promise<ApartadoDto> {
  return pedir<ApartadoDto>('/api/apartados', { method: 'POST', body: datos });
}

export function atenderApartado(clave: number): Promise<ApartadoDto> {
  return pedir<ApartadoDto>(`/api/apartados/${clave}/atender`, { method: 'POST' });
}

// ---------- Transferencias ----------

export function obtenerTransferencias(signal?: AbortSignal): Promise<TransferenciaDto[]> {
  return pedir<TransferenciaDto[]>('/api/transferencias', { signal });
}

export function verificarTransferencia(clavePago: number): Promise<TransferenciaDto> {
  return pedir<TransferenciaDto>(`/api/transferencias/${clavePago}/verificar`, { method: 'POST' });
}

// ---------- Tarifas ----------

export function obtenerTarifas(signal?: AbortSignal): Promise<ConfiguracionTarifasDto> {
  return pedir<ConfiguracionTarifasDto>('/api/tarifas', { signal });
}

export function actualizarTarifas(datos: {
  claveTarifa: string | null;
  nuevoPrecio: number | null;
  nuevoPrecioControlExtra: number | null;
}): Promise<ConfiguracionTarifasDto> {
  return pedir<ConfiguracionTarifasDto>('/api/tarifas', { method: 'POST', body: datos });
}

// ---------- Seguridad ----------

export function obtenerEstadoClaves(signal?: AbortSignal): Promise<EstadoClavesDto> {
  return pedir<EstadoClavesDto>('/api/seguridad/claves', { signal });
}

export function actualizarClaves(datos: {
  claveActualDueno: string | null;
  nuevaClaveDueno: string | null;
  nuevaClaveEncargado: string | null;
}): Promise<EstadoClavesDto> {
  return pedir<EstadoClavesDto>('/api/seguridad/claves', { method: 'POST', body: datos });
}

// ---------- Formato ----------

/** "18:30" en hora local. */
/** true si la clave corresponde al rol (Dueño / Encargado). */
export function verificarClave(rol: 'Dueño' | 'Encargado', clave: string): Promise<boolean> {
  return pedir<boolean>('/api/seguridad/verificar', { method: 'POST', body: { rol, clave } });
}

export function horaLocal(iso: string): string {
  const f = new Date(iso);
  if (Number.isNaN(f.getTime())) return iso;
  return `${String(f.getHours()).padStart(2, '0')}:${String(f.getMinutes()).padStart(2, '0')}`;
}

/** "Hoy", "Mañana" o "dd/mm". */
export function diaLocal(iso: string): string {
  const f = new Date(iso);
  if (Number.isNaN(f.getTime())) return '';
  const hoy = new Date();
  const manana = new Date();
  manana.setDate(hoy.getDate() + 1);
  const mismoDia = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  if (mismoDia(f, hoy)) return 'Hoy';
  if (mismoDia(f, manana)) return 'Mañana';
  return `${String(f.getDate()).padStart(2, '0')}/${String(f.getMonth() + 1).padStart(2, '0')}`;
}

export function mensajeError(e: unknown, porDefecto: string): string {
  return e instanceof Error && e.message ? e.message : porDefecto;
}
