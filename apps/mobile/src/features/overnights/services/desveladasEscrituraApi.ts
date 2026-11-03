import { obtenerUrlBaseApi } from '../../../config/api';
import type {
  CotizarDesveladaRespuestaApi,
  CotizarDesveladaSolicitudApi,
  RegistrarDesveladaRespuestaApi,
  RegistrarDesveladaSolicitudApi,
  RegistrarPagoDesveladaRespuestaApi,
  RegistrarPagoDesveladaSolicitudApi,
  ConfirmarDesveladaRespuestaApi
} from '../../../types/desvelada';

/** POST con JSON. Si el servidor rechaza, lanza un Error con su mensaje ("detail"). */
async function enviarJson<T>(ruta: string, cuerpo: unknown, signal?: AbortSignal): Promise<T> {
  const baseUrl = obtenerUrlBaseApi().replace(/\/+$/, '');
  const respuesta = await fetch(`${baseUrl}${ruta}`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(cuerpo),
    signal,
  });

  if (!respuesta.ok) {
    let detalle = `Error HTTP ${respuesta.status}`;
    try {
      const problema = (await respuesta.json()) as { detail?: unknown };
      if (typeof problema.detail === 'string' && problema.detail) detalle = problema.detail;
    } catch {
      // la respuesta no traía JSON
    }
    throw new Error(detalle);
  }

  return (await respuesta.json()) as T;
}

export function cotizarDesvelada(
  solicitud: CotizarDesveladaSolicitudApi,
  signal?: AbortSignal
): Promise<CotizarDesveladaRespuestaApi> {
  return enviarJson('/api/desveladas/cotizacion', solicitud, signal);
}

export function registrarDesvelada(
  solicitud: RegistrarDesveladaSolicitudApi,
  signal?: AbortSignal
): Promise<RegistrarDesveladaRespuestaApi> {
  return enviarJson('/api/desveladas', solicitud, signal);
}

export function registrarPagoDesvelada(
  claveDesvelada: number,
  solicitud: RegistrarPagoDesveladaSolicitudApi,
  signal?: AbortSignal
): Promise<RegistrarPagoDesveladaRespuestaApi> {
  if (!Number.isInteger(claveDesvelada) || claveDesvelada <= 0) {
    return Promise.reject(new Error('Identificador de desvelada inválido.'));
  }
  return enviarJson(`/api/desveladas/${claveDesvelada}/pagos`, solicitud, signal);
}

export interface ConsolaOpcionApi {
  claveConsola: number;
  numeroConsola: number;
  tipoConsola: string;
}

/** Consolas físicas. No se filtra por estado: una desvelada no compromete la consola de antemano. */
export async function obtenerConsolasParaDesvelada(signal?: AbortSignal): Promise<ConsolaOpcionApi[]> {
  const baseUrl = obtenerUrlBaseApi().replace(/\/+$/, '');
  const respuesta = await fetch(`${baseUrl}/api/consolas`, {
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

  return data.map((item: unknown) => {
    const c = item as Record<string, unknown> | null;
    if (
      typeof c?.claveConsola !== 'number' ||
      typeof c.numeroConsola !== 'number' ||
      typeof c.tipoConsola !== 'string'
    ) {
      throw new Error('Registro de consola inválido');
    }
    return {
      claveConsola: c.claveConsola,
      numeroConsola: c.numeroConsola,
      tipoConsola: c.tipoConsola,
    };
  });
}

/** Botón "Confirmar": el servidor exige el anticipo mínimo y que no haya conflicto de consola. */
export function confirmarDesvelada(
  claveDesvelada: number,
  signal?: AbortSignal
): Promise<ConfirmarDesveladaRespuestaApi> {
  if (!Number.isInteger(claveDesvelada) || claveDesvelada <= 0) {
    return Promise.reject(new Error('Identificador de desvelada inválido.'));
  }
  return enviarJson(`/api/desveladas/${claveDesvelada}/confirmar`, {}, signal);
}