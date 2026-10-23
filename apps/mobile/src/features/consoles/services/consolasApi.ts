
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
}

export interface ConsolaVista extends GameConsole {
  claveConsola: number;
  numeroConsola: number;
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
  };
}

export async function obtenerConsolas(
  signal?: AbortSignal
): Promise<ConsolaVista[]> {
  const baseUrl = process.env.EXPO_PUBLIC_API_URL;

  if (!baseUrl) {
    throw new Error('EXPO_PUBLIC_API_URL no está configurada');
  }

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
