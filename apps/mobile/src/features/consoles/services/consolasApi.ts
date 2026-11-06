import { obtenerUrlBaseApi } from '../../../config/api';
import type {
  ConsoleStatus,
  ConsoleType,
  GameConsole,
} from '../../../types/index';

export interface ConsolaApiDto {
  claveConsola: number;
  numeroConsola: number;
  tipoConsola: string;
  estadoConsola: string;
  enDesvelada?: boolean;
}

export interface ConsolaVista extends GameConsole {
  claveConsola: number;
  numeroConsola: number;
  /** Ocupada por la sesión de una desvelada. */
  enDesvelada?: boolean;
}

function adaptarConsola(dto: ConsolaApiDto): ConsolaVista {
  let type: ConsoleType;

  switch (dto.tipoConsola) {
    case 'Xbox Series S':
      type = 'Series S';
      break;
    case 'Xbox Series X':
      type = 'Series X';
      break;
    default:
      throw new Error(`Tipo de consola desconocido: ${dto.tipoConsola}`);
  }

  const estados: ConsoleStatus[] = [
    'Disponible',
    'Ocupada',
    'Apartada',
    'Pausada',
  ];

  if (!estados.includes(dto.estadoConsola as ConsoleStatus)) {
    throw new Error(`Estado desconocido: ${dto.estadoConsola}`);
  }

  return {
    id: dto.numeroConsola,
    claveConsola: dto.claveConsola,
    numeroConsola: dto.numeroConsola,
    type,
    status: dto.estadoConsola as ConsoleStatus,
    enDesvelada: dto.enDesvelada ?? false,
  };
}

export async function obtenerConsolas(
  signal?: AbortSignal
): Promise<ConsolaVista[]> {
    const baseUrl = obtenerUrlBaseApi();
    const response = await fetch(
    `${baseUrl.replace(/\/+$/, '')}/api/consolas`,
    {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    }
  );

  if (!response.ok) {
    throw new Error(`Error HTTP ${response.status}`);
  }

  const data: unknown = await response.json();

  if (!Array.isArray(data)) {
    throw new Error('La API devolvió un formato inesperado');
  }

  return data.map((item: unknown) => {
    if (typeof item !== 'object' || item === null) {
      throw new Error('Registro de consola inválido');
    }

    const dto = item as Record<string, unknown>;

    if (
      typeof dto.claveConsola !== 'number' ||
      !Number.isInteger(dto.claveConsola) ||
      typeof dto.numeroConsola !== 'number' ||
      !Number.isInteger(dto.numeroConsola) ||
      typeof dto.tipoConsola !== 'string' ||
      typeof dto.estadoConsola !== 'string'
    ) {
      throw new Error('Campos de consola inválidos');
    }

    return adaptarConsola(dto as unknown as ConsolaApiDto);
  });
}

export async function obtenerConsolaPorClave(
  claveConsola: number,
  signal?: AbortSignal
): Promise<ConsolaVista> {
  if (!Number.isInteger(claveConsola) || claveConsola <= 0) {
    throw new Error('Identificador de consola inválido.');
  }

  const baseUrl = obtenerUrlBaseApi();

  const respuesta = await fetch(
    `${baseUrl.replace(/\/+$/, '')}/api/consolas/${claveConsola}`,
    {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal,
    }
  );

  if (!respuesta.ok) {
    throw new Error(`Error HTTP ${respuesta.status}`);
  }

  const data: unknown = await respuesta.json();

  if (data === null || typeof data !== 'object' ||
      Array.isArray(data)) {
    throw new Error('Respuesta de consola inválida.');
  }

  const dto = data as Record<string, unknown>;

  if (
    !Number.isInteger(dto.claveConsola) ||
    !Number.isInteger(dto.numeroConsola) ||
    typeof dto.tipoConsola !== 'string' ||
    typeof dto.estadoConsola !== 'string'
  ) {
    throw new Error('Datos de consola inválidos.');
  }

  return adaptarConsola(dto as unknown as ConsolaApiDto);
}

// ---------- Tipo de consola (lo elige el encargado al usarla) ----------

export interface TipoConsolaDto {
  claveTipoConsola: number;
  nombre: string;
}

export async function obtenerTiposConsola(signal?: AbortSignal): Promise<TipoConsolaDto[]> {
  const r = await fetch(`${obtenerUrlBaseApi().replace(/\/+$/, '')}/api/configuracion/promociones/tipos-consola`, {
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!r.ok) throw new Error(`Error HTTP ${r.status}`);
  return (await r.json()) as TipoConsolaDto[];
}

export async function asignarTipoConsola(claveConsola: number, claveTipoConsola: number): Promise<ConsolaVista> {
  const r = await fetch(`${obtenerUrlBaseApi().replace(/\/+$/, '')}/api/consolas/${claveConsola}/tipo`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({ claveTipoConsola }),
  });
  const datos: unknown = await r.json().catch(() => null);
  if (!r.ok) {
    const detalle = (datos as { detail?: string } | null)?.detail;
    throw new Error(detalle ?? `Error HTTP ${r.status}`);
  }
  return adaptarConsola(datos as ConsolaApiDto);
}

/** "Xbox Series S" -> "Series S" */
export const tipoCorto = (nombre: string): string => nombre.replace(/^Xbox\s+/i, '');
