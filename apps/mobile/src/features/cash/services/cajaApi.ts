import { notify } from '../../../utils/alerts';
import { obtenerUrlBaseApi } from '../../../config/api';

// ---------- Tipos (iguales a los DTO del backend de Caja) ----------

export interface ArticuloDto {
  claveTipoArticulo: number;
  nombre: string;
}

export interface ConteoArticuloDto {
  claveTipoArticulo: number;
  cantidad: number;
}

export interface ConteoArticuloDetalleDto {
  claveTipoArticulo: number;
  nombre: string;
  cantidad: number;
}

export interface JornadaDto {
  claveJornada: number;
  fechaHoraApertura: string;
  fechaHoraCierre: string | null;
  fondoInicial: number;
  abierta: boolean;
}

export interface ResumenCajaDto {
  claveJornada: number;
  fechaHoraApertura: string;
  fondoInicial: number;
  cobrosEfectivo: number;
  transferencias: number;
  totalRetirado: number;
  numeroRetiros: number;
  efectivoEsperado: number;
  conteoInicial: ConteoArticuloDetalleDto[];
}

export interface RetiroDto {
  claveRetiro: number;
  montoRetirado: number;
  motivo: string;
  fechaHoraRetiro: string;
}

export type TipoPagoInicial = 'PagoInicial' | 'PagoRestante';
export type TipoPagoRegistrado = 'PagoCompleto' | 'Anticipo' | 'PagoRestante';
export type MetodoPago = 'Efectivo' | 'Transferencia';

export interface ResumenPagoDesveladaDto {
  claveDesvelada: number;
  nombreCliente: string;
  numeroPersonas: number;
  total: number;
  pagado: number;
  saldo: number;
  anticipoMinimo: number;
  tipoPago: TipoPagoInicial;
}

export interface PagoRegistradoDto {
  clavePago: number;
  claveDesvelada: number;
  tipoPago: TipoPagoRegistrado;
  montoPagado: number;
  metodoPago: MetodoPago;
  estadoVerificacionTransferencia: string | null;
  fechaHoraPago: string;
  total: number;
  pagado: number;
  saldoPosterior: number;
}

export interface ConteoComparadoDto {
  claveTipoArticulo: number;
  nombre: string;
  cantidadSistema: number;
  cantidadFisica: number;
  diferencia: number;
}

export interface CorteDetalleDto {
  claveCorte: number;
  folio: string;
  claveJornada: number;
  fechaHoraApertura: string;
  fechaHoraCierre: string | null;
  fondoInicial: number;
  cobrosEfectivo: number;
  transferencias: number;
  totalRetirado: number;
  efectivoEsperado: number;
  efectivoContado: number;
  diferencia: number;
  efectivoFinalCaja: number | null;
  fechaHoraPrecorte: string;
  fechaHoraConfirmacion: string | null;
  estado: 'Precorte' | 'Cerrada';
  conteo: ConteoComparadoDto[];
}

export interface CorteResumenDto {
  claveCorte: number;
  folio: string;
  claveJornada: number;
  fechaHoraApertura: string;
  fechaHoraCierre: string | null;
  diferencia: number;
  estado: string;
}

// ---------- Utilidades internas ----------

/** Error de la API con su código HTTP (para distinguir 404 / 409). */
export class CajaApiError extends Error {
  constructor(message: string, public readonly status: number) {
    super(message);
    this.name = 'CajaApiError';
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
      if (typeof problema.detail === 'string') {
        mensaje = problema.detail;
      }
    }
    throw new CajaApiError(mensaje, respuesta.status);
  }

  if (datos === null || typeof datos !== 'object') {
    throw new Error('La API devolvió un formato inesperado.');
  }
  return datos as T;
}

/** Devuelve null cuando la API responde con el código indicado. */
async function nullSi<T>(status: number, promesa: Promise<T>): Promise<T | null> {
  try {
    return await promesa;
  } catch (e) {
    if (e instanceof CajaApiError && e.status === status) return null;
    throw e;
  }
}

function validarClave(clave: number, nombre: string): void {
  if (!Number.isInteger(clave) || clave <= 0) {
    throw new Error(`Identificador de ${nombre} inválido.`);
  }
}

// ---------- Jornada ----------

export function obtenerArticulos(signal?: AbortSignal): Promise<ArticuloDto[]> {
  return pedir<ArticuloDto[]>('/api/jornadas/articulos', { signal });
}

/** null = no hay jornada abierta. */
export function obtenerJornadaActual(signal?: AbortSignal): Promise<JornadaDto | null> {
  return nullSi(404, pedir<JornadaDto>('/api/jornadas/actual', { signal }));
}

export function abrirJornada(fondoInicial: number, conteoInicial: ConteoArticuloDto[]): Promise<JornadaDto> {
  return pedir<JornadaDto>('/api/jornadas/apertura', {
    method: 'POST',
    body: { fondoInicial, conteoInicial },
  });
}

// ---------- Caja y retiros ----------

/** null = no hay jornada abierta. */
export function obtenerResumenCaja(signal?: AbortSignal): Promise<ResumenCajaDto | null> {
  return nullSi(409, pedir<ResumenCajaDto>('/api/caja/resumen', { signal }));
}

export function registrarRetiro(montoRetirado: number, motivo: string): Promise<RetiroDto> {
  return pedir<RetiroDto>('/api/caja/retiros', {
    method: 'POST',
    body: { montoRetirado, motivo },
  });
}

// ---------- Pagos de desvelada ----------

export function obtenerResumenPagoDesvelada(
  claveDesvelada: number,
  signal?: AbortSignal
): Promise<ResumenPagoDesveladaDto> {
  validarClave(claveDesvelada, 'desvelada');
  return pedir<ResumenPagoDesveladaDto>(`/api/caja/desveladas/${claveDesvelada}/pago`, { signal });
}

export function registrarPagoDesvelada(
  claveDesvelada: number,
  montoRecibido: number,
  metodoPago: MetodoPago
): Promise<PagoRegistradoDto> {
  validarClave(claveDesvelada, 'desvelada');
  return pedir<PagoRegistradoDto>(`/api/caja/desveladas/${claveDesvelada}/pagos`, {
    method: 'POST',
    body: { montoRecibido, metodoPago },
  });
}

// ---------- Cortes ----------

export function generarPrecorte(efectivoContado: number, conteoFinal: ConteoArticuloDto[]): Promise<CorteDetalleDto> {
  return pedir<CorteDetalleDto>('/api/caja/cortes/precorte', {
    method: 'POST',
    body: { efectivoContado, conteoFinal },
  });
}

/** null = no hay precorte pendiente. */
export function obtenerPrecortePendiente(signal?: AbortSignal): Promise<CorteDetalleDto | null> {
  return nullSi(404, pedir<CorteDetalleDto>('/api/caja/cortes/pendiente', { signal }));
}

export function confirmarCierre(claveCorte: number): Promise<CorteDetalleDto> {
  validarClave(claveCorte, 'corte');
  return pedir<CorteDetalleDto>(`/api/caja/cortes/${claveCorte}/cierre`, { method: 'POST' });
}

export function obtenerHistorialCortes(signal?: AbortSignal): Promise<CorteResumenDto[]> {
  return pedir<CorteResumenDto[]>('/api/caja/cortes', { signal });
}

/** null = el corte no existe. */
export function obtenerCorte(claveCorte: number, signal?: AbortSignal): Promise<CorteDetalleDto | null> {
  validarClave(claveCorte, 'corte');
  return nullSi(404, pedir<CorteDetalleDto>(`/api/caja/cortes/${claveCorte}`, { signal }));
}

// ---------- Formato ----------

/** La API manda fechas en UTC; aquí se muestran en hora local: 30/10/2026 01:30 */
export function fechaHoraLocal(iso: string | null | undefined): string {
  if (!iso) return '—';
  const f = new Date(iso);
  if (Number.isNaN(f.getTime())) return iso;
  const dos = (n: number): string => String(n).padStart(2, '0');
  return `${dos(f.getDate())}/${dos(f.getMonth() + 1)}/${f.getFullYear()} ${dos(f.getHours())}:${dos(f.getMinutes())}`;
}

/** Convierte "1,300.50" o "$1300" en número; NaN si está vacío. */
export function leerMonto(texto: string): number {
  const limpio = texto.replace(/[^0-9.]/g, '');
  return limpio === '' ? Number.NaN : Number(limpio);
}

/** Mensaje legible de cualquier error. */
export function mensajeError(e: unknown, porDefecto: string): string {
  return e instanceof Error && e.message ? e.message : porDefecto;
}

/**
 * Regla del local: sin caja (jornada) abierta no se registra nada.
 * Devuelve true si se puede continuar; si no, avisa y devuelve false.
 */
export async function exigirCajaAbierta(): Promise<boolean> {
  try {
    if (await obtenerResumenCaja()) return true;
    notify('Caja cerrada', 'Primero abre la caja en Caja → Apertura de jornada.');
  } catch (e) {
    notify('No se pudo revisar la caja', mensajeError(e, 'Intenta nuevamente.'));
  }
  return false;
}
