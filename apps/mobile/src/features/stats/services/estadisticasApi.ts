import { obtenerUrlBaseApi } from '../../../config/api';
import type { EstadisticasApi } from '../../../types/estadisticas';

export type PeriodoEstadisticas = 'dia' | 'semana' | 'mes' | 'rango';

const inicioDelDia = (f: Date): Date => new Date(f.getFullYear(), f.getMonth(), f.getDate());
const sumarDias = (f: Date, n: number): Date => new Date(f.getFullYear(), f.getMonth(), f.getDate() + n);

/**
 * Límites del periodo en hora local, convertidos a UTC (la API trabaja en UTC).
 * La semana empieza el lunes. "hasta" es exclusivo.
 */
export function rangoDelPeriodo(
  periodo: PeriodoEstadisticas,
  ancla: Date = new Date(),
  rango?: { desde: Date; hasta: Date }
): { desde: string; hasta: string } {
  let desde: Date;
  let hasta: Date;

  if (periodo === 'dia') {
    desde = inicioDelDia(ancla);
    hasta = sumarDias(desde, 1);
  } else if (periodo === 'semana') {
    const diasDesdeLunes = (ancla.getDay() + 6) % 7;
    desde = sumarDias(inicioDelDia(ancla), -diasDesdeLunes);
    hasta = sumarDias(desde, 7);
  } else if (periodo === 'mes') {
    desde = new Date(ancla.getFullYear(), ancla.getMonth(), 1);
    hasta = new Date(ancla.getFullYear(), ancla.getMonth() + 1, 1);
  } else {
    const r = rango ?? { desde: ancla, hasta: ancla };
    desde = inicioDelDia(r.desde);
    hasta = sumarDias(inicioDelDia(r.hasta), 1);
  }

  return { desde: desde.toISOString(), hasta: hasta.toISOString() };
}

const esNumero = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

export async function obtenerEstadisticas(
  rango: { desde: string; hasta: string },
  signal?: AbortSignal
): Promise<EstadisticasApi> {
  const baseUrl = obtenerUrlBaseApi().replace(/\/+$/, '');
  const consulta = `desde=${encodeURIComponent(rango.desde)}&hasta=${encodeURIComponent(rango.hasta)}`;

  const respuesta = await fetch(`${baseUrl}/api/estadisticas?${consulta}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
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

  const d = (await respuesta.json()) as Partial<EstadisticasApi> | null;
  if (
    !d ||
    !esNumero(d.ingresosTotales) ||
    !d.sesionesNormales ||
    !d.desveladas ||
    !d.formasPago ||
    !Array.isArray(d.cortes) ||
    !d.estadoConsolas
  ) {
    throw new Error('La API devolvió estadísticas con un formato inesperado');
  }
  return d as EstadisticasApi;
}