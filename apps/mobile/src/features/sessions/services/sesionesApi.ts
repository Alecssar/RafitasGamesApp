
import { obtenerUrlBaseApi } from '../../../config/api';

export interface OpcionSesionDto {
  modalidad: string;
  etiqueta: string;
  duracionMinutos: number | null;
  claveTarifa: number | null;
  clavePromocion: number | null;
  precioBase: number | null;
  precioHora: number | null;
}

export interface CotizarSesionSolicitudDto {
  claveConsola: number;
  modalidad: string;
  cantidadControles: number;
  duracionMinutos: number | null;
  clavePromocion: number | null;
}

export interface CotizarSesionRespuestaDto {
  claveConsola: number;
  modalidad: string;
  duracionMinutos: number | null;
  claveTarifa: number | null;
  clavePromocion: number | null;
  cantidadControles: number;
  controlesIncluidos: number;
  controlesExtra: number;
  precioHoraAplicado: number | null;
  precioBase: number | null;
  precioControlesExtra: number;
  total: number | null;
  requierePagoPrevio: boolean;
}

async function procesarRespuesta(
  respuesta: Response
): Promise<unknown> {
  const datos: unknown = await respuesta.json();

  if (!respuesta.ok) {
    let mensaje = `Error HTTP ${respuesta.status}`;

    if (datos !== null && typeof datos === 'object') {
      const problema = datos as { detail?: unknown };

      if (typeof problema.detail === 'string') {
        mensaje = problema.detail;
      }
    }

    throw new Error(mensaje);
  }

  return datos;
}

export async function obtenerOpcionesSesion(
  claveConsola: number,
  signal?: AbortSignal
): Promise<OpcionSesionDto[]> {
  if (!Number.isInteger(claveConsola) || claveConsola <= 0) {
    throw new Error('Identificador de consola inválido.');
  }

  const baseUrl = obtenerUrlBaseApi();

  const respuesta = await fetch(
    `${baseUrl}/api/sesiones/opciones/${claveConsola}`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal,
    }
  );

  const datos = await procesarRespuesta(respuesta);

  if (!Array.isArray(datos)) {
    throw new Error('Formato de opciones inesperado.');
  }

  return datos as OpcionSesionDto[];
}

export async function cotizarSesion(
  solicitud: CotizarSesionSolicitudDto,
  signal?: AbortSignal
): Promise<CotizarSesionRespuestaDto> {
  const baseUrl = obtenerUrlBaseApi();

  const respuesta = await fetch(
    `${baseUrl}/api/sesiones/cotizacion`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(solicitud),
      signal,
    }
  );

  const datos = await procesarRespuesta(respuesta);

  if (datos === null || typeof datos !== 'object' ||
      Array.isArray(datos)) {
    throw new Error('Formato de cotización inesperado.');
  }

  return datos as CotizarSesionRespuestaDto;
}
