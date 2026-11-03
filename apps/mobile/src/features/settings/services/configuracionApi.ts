import { obtenerUrlBaseApi } from '../../../config/api';
import type { ConfiguracionNegocioApi } from '../../../types/configuracion';

/** Solo lectura. Cambiar precios o claves exige el login del Dueño (CU-08), que aún no existe. */
export async function obtenerConfiguracion(signal?: AbortSignal): Promise<ConfiguracionNegocioApi> {
  const baseUrl = obtenerUrlBaseApi().replace(/\/+$/, '');
  const respuesta = await fetch(`${baseUrl}/api/configuracion`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!respuesta.ok) {
    throw new Error(`Error HTTP ${respuesta.status}`);
  }

  const d = (await respuesta.json()) as Partial<ConfiguracionNegocioApi> | null;
  if (
    !d ||
    !Array.isArray(d.tarifas) ||
    !Array.isArray(d.promociones) ||
    !Array.isArray(d.controlesExtra) ||
    !Array.isArray(d.tiposArticulo)
  ) {
    throw new Error('La API devolvió la configuración con un formato inesperado');
  }
  return d as ConfiguracionNegocioApi;
}