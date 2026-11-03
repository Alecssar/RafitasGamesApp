import { obtenerUrlBaseApi } from '../../../config/api';
import type {
  DesveladaConsolaApi,
  DesveladaDetalleApi,
  DesveladaPagoApi,
  DesveladaResumenApi,
} from '../../../types/desvelada';

const esNumero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const esTexto = (v: unknown): v is string => typeof v === 'string';

function aRegistro(valor: unknown, mensaje: string): Record<string, unknown> {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) {
    throw new Error(mensaje);
  }
  return valor as Record<string, unknown>;
}

function leerResumen(valor: unknown): DesveladaResumenApi {
  const d = aRegistro(valor, 'Registro de desvelada inválido');
  if (
    !esNumero(d.claveDesvelada) ||
    !esTexto(d.nombreCliente) ||
    !esTexto(d.telefonoCliente) ||
    !esTexto(d.fechaHoraProgramada) ||
    !esTexto(d.estadoDesvelada) ||
    !esNumero(d.totalConsolas) ||
    !esNumero(d.totalPersonas) ||
    !esNumero(d.total) ||
    !esNumero(d.pagado) ||
    !esNumero(d.saldo)
  ) {
    throw new Error('Campos de desvelada inválidos');
  }
  return d as unknown as DesveladaResumenApi;
}

function leerConsola(valor: unknown): DesveladaConsolaApi {
  const c = aRegistro(valor, 'Consola de desvelada inválida');
  if (
    !esNumero(c.claveConsola) ||
    !esNumero(c.numeroConsola) ||
    !esTexto(c.tipoConsola) ||
    !esNumero(c.cantidadPersonas) ||
    !esNumero(c.precioPorPersona) ||
    !esNumero(c.subtotal)
  ) {
    throw new Error('Campos de consola de desvelada inválidos');
  }
  return c as unknown as DesveladaConsolaApi;
}

function leerPago(valor: unknown): DesveladaPagoApi {
  const p = aRegistro(valor, 'Pago de desvelada inválido');
  const verificacion = p.estadoVerificacionTransferencia;
  if (
    !esNumero(p.clavePago) ||
    !esNumero(p.montoPagado) ||
    !esTexto(p.metodoPago) ||
    !esTexto(p.fechaHoraPago) ||
    !(verificacion === null || verificacion === undefined || esTexto(verificacion))
  ) {
    throw new Error('Campos de pago inválidos');
  }
  return {
    clavePago: p.clavePago,
    montoPagado: p.montoPagado,
    metodoPago: p.metodoPago,
    estadoVerificacionTransferencia: verificacion ?? null,
    fechaHoraPago: p.fechaHoraPago,
  };
}

function leerDetalle(valor: unknown): DesveladaDetalleApi {
  const d = aRegistro(valor, 'Respuesta de desvelada inválida');
  if (
    !esNumero(d.claveDesvelada) ||
    !esTexto(d.nombreCliente) ||
    !esTexto(d.telefonoCliente) ||
    !esTexto(d.fechaHoraProgramada) ||
    !esTexto(d.estadoDesvelada) ||
    !esNumero(d.total) ||
    !esNumero(d.pagado) ||
    !esNumero(d.saldo) ||
    !esNumero(d.anticipoMinimo) ||
    typeof d.anticipoCubierto !== 'boolean' ||
    !Array.isArray(d.consolas) ||
    !Array.isArray(d.pagos)
  ) {
    throw new Error('Datos de desvelada inválidos');
  }
  return {
    claveDesvelada: d.claveDesvelada,
    nombreCliente: d.nombreCliente,
    telefonoCliente: d.telefonoCliente,
    fechaHoraProgramada: d.fechaHoraProgramada,
    estadoDesvelada: d.estadoDesvelada,
    total: d.total,
    pagado: d.pagado,
    saldo: d.saldo,
    anticipoMinimo: d.anticipoMinimo,
    anticipoCubierto: d.anticipoCubierto,
    consolas: d.consolas.map(leerConsola),
    pagos: d.pagos.map(leerPago),
  };
}

export async function obtenerDesveladas(signal?: AbortSignal): Promise<DesveladaResumenApi[]> {
  const baseUrl = obtenerUrlBaseApi().replace(/\/+$/, '');
  const respuesta = await fetch(`${baseUrl}/api/desveladas`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!respuesta.ok) {
    throw new Error(`Error HTTP ${respuesta.status}`);
  }

  const data: unknown = await respuesta.json();
  if (!Array.isArray(data)) {
    throw new Error('La API devolvió un formato inesperado');
  }
  return data.map(leerResumen);
}

/** Devuelve null si la desvelada no existe (404). */
export async function obtenerDesveladaPorClave(
  clave: number,
  signal?: AbortSignal
): Promise<DesveladaDetalleApi | null> {
  if (!Number.isInteger(clave) || clave <= 0) {
    throw new Error('Identificador de desvelada inválido.');
  }

  const baseUrl = obtenerUrlBaseApi().replace(/\/+$/, '');
  const respuesta = await fetch(`${baseUrl}/api/desveladas/${clave}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (respuesta.status === 404) {
    return null;
  }
  if (!respuesta.ok) {
    throw new Error(`Error HTTP ${respuesta.status}`);
  }
  return leerDetalle(await respuesta.json());
}

/** La API manda fechas en UTC (terminan en "Z"); aquí se muestran en hora local. */
export function formatearFechaHora(iso: string): string {
  const f = new Date(iso);
  if (Number.isNaN(f.getTime())) return iso;
  const dos = (n: number): string => String(n).padStart(2, '0');
  return `${dos(f.getDate())}/${dos(f.getMonth() + 1)}/${f.getFullYear()} ${dos(f.getHours())}:${dos(f.getMinutes())}`;
}