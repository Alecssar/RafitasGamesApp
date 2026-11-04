
import { obtenerUrlBaseApi } from '../../../config/api';
import type { TipoArticuloConfigApi } from '../../../types/configuracion';

export interface GuardarArticuloSolicitud {
  nombre: string;
}

async function solicitar<T>(
  url: string,
  metodo: 'POST' | 'PUT',
  datos?: GuardarArticuloSolicitud,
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
      // Se conserva el mensaje HTTP si la respuesta no contiene JSON.
    }

    throw new Error(mensaje);
  }

  return respuesta.json() as Promise<T>;
}

export async function crearArticulo(
  datos: GuardarArticuloSolicitud,
): Promise<TipoArticuloConfigApi> {
  const baseUrl = obtenerUrlBaseApi().replace(/\/+$/, '');

  return solicitar<TipoArticuloConfigApi>(
    `${baseUrl}/api/configuracion/articulos`,
    'POST',
    datos,
  );
}

export async function editarArticulo(
  claveTipoArticulo: number,
  datos: GuardarArticuloSolicitud,
): Promise<TipoArticuloConfigApi> {
  const baseUrl = obtenerUrlBaseApi().replace(/\/+$/, '');

  return solicitar<TipoArticuloConfigApi>(
    `${baseUrl}/api/configuracion/articulos/${claveTipoArticulo}`,
    'PUT',
    datos,
  );
}

export async function terminarArticulo(
  claveTipoArticulo: number,
): Promise<TipoArticuloConfigApi> {
  const baseUrl = obtenerUrlBaseApi().replace(/\/+$/, '');

  return solicitar<TipoArticuloConfigApi>(
    `${baseUrl}/api/configuracion/articulos/${claveTipoArticulo}/terminar`,
    'POST',
  );
}
