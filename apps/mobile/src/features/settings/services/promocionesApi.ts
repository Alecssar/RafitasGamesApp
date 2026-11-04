
import { obtenerUrlBaseApi } from '../../../config/api';
import type { PromocionConfigApi } from '../../../types/configuracion';

export interface TipoConsolaOpcionApi {
  claveTipoConsola: number;
  nombre: string;
}

export interface GuardarPromocionSolicitud {
  claveTipoConsola: number;
  duracionHoras: number;
  precio: number;
  vigenciaDesde: string | null;
  vigenciaHasta: string | null;
}

async function solicitar<T>(
  url: string,
  metodo: 'POST' | 'PUT',
  datos?: GuardarPromocionSolicitud,
): Promise<T> {
  const respuesta = await fetch(url, {
    method: metodo,
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: datos ? JSON.stringify(datos) : undefined,
  });

  if (!respuesta.ok) {
    let mensaje = `Error HTTP ${respuesta.status}`;

    try {
      const error = await respuesta.json();
      mensaje = error.mensaje || error.detail || error.title || mensaje;
    } catch {
      // Se conserva el mensaje HTTP.
    }

    throw new Error(mensaje);
  }

  return respuesta.json() as Promise<T>;
}

export async function obtenerTiposConsola(): Promise<TipoConsolaOpcionApi[]> {
  const baseUrl = obtenerUrlBaseApi().replace(/\/+$/, '');

  const respuesta = await fetch(
    `${baseUrl}/api/configuracion/promociones/tipos-consola`,
    { headers: { Accept: 'application/json' } },
  );

  if (!respuesta.ok) {
    throw new Error(`Error HTTP ${respuesta.status}`);
  }

  return respuesta.json() as Promise<TipoConsolaOpcionApi[]>;
}

export async function crearPromocion(
  datos: GuardarPromocionSolicitud,
): Promise<PromocionConfigApi> {
  const baseUrl = obtenerUrlBaseApi().replace(/\/+$/, '');

  return solicitar(
    `${baseUrl}/api/configuracion/promociones`,
    'POST',
    datos,
  );
}

export async function reemplazarPromocion(
  clavePromocion: number,
  datos: GuardarPromocionSolicitud,
): Promise<PromocionConfigApi> {
  const baseUrl = obtenerUrlBaseApi().replace(/\/+$/, '');

  return solicitar(
    `${baseUrl}/api/configuracion/promociones/${clavePromocion}`,
    'PUT',
    datos,
  );
}

export async function terminarPromocion(
  clavePromocion: number,
): Promise<PromocionConfigApi> {
  const baseUrl = obtenerUrlBaseApi().replace(/\/+$/, '');

  return solicitar(
    `${baseUrl}/api/configuracion/promociones/${clavePromocion}/terminar`,
    'POST',
  );
}

export async function obtenerPromociones(): Promise<PromocionConfigApi[]> {
  const baseUrl = obtenerUrlBaseApi().replace(/\/+$/, '');

  const respuesta = await fetch(
    `${baseUrl}/api/configuracion/promociones`,
    {
      headers: { Accept: 'application/json' },
    },
  );

  if (!respuesta.ok) {
    throw new Error(`Error HTTP ${respuesta.status}`);
  }

  return respuesta.json() as Promise<PromocionConfigApi[]>;
}