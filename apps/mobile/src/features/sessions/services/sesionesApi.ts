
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
  montoAnticipo?: number | null;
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

  if (
    datos === null ||
    typeof datos !== 'object' ||
    Array.isArray(datos)
  ) {
    throw new Error('Formato de cotización inesperado.');
  }

  return datos as CotizarSesionRespuestaDto;
}

export interface MonitoreoSesionRespuestaDto {
  claveSesionJuego: number;
  claveConsola: number;
  modalidad: string;
  estadoSesion: string;
  fechaHoraConsulta: string;
  duracionContratadaMinutos: number | null;
  tiempoTranscurridoSegundos: number;
  tiempoPausadoSegundosEstimado: number;
  tiempoEfectivoSegundos: number;
  tiempoRestanteSegundos: number | null;
  cantidadControles: number;
  claveDesvelada?: number | null;
  liberacionDesvelada?: string | null;
}

export async function obtenerMonitoreoSesion(
  claveSesionJuego: number,
  signal?: AbortSignal
): Promise<MonitoreoSesionRespuestaDto> {
  if (!Number.isInteger(claveSesionJuego) || claveSesionJuego <= 0) {
    throw new Error('Identificador de sesión inválido.');
  }

  const baseUrl = obtenerUrlBaseApi();

  const respuesta = await fetch(
    `${baseUrl}/api/sesiones/${claveSesionJuego}/monitoreo`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal,
    }
  );

  const datos = await procesarRespuesta(respuesta);

  if (
    datos === null ||
    typeof datos !== 'object' ||
    Array.isArray(datos)
  ) {
    throw new Error('Formato de monitoreo inesperado.');
  }

  return datos as MonitoreoSesionRespuestaDto;
}

export interface ConsultarSesionRespuestaDto {
  claveSesionJuego: number;
  claveConsola: number;
  claveJornada: number;
  modalidadSesion: string;
  estadoSesion: string;
  fechaHoraInicio: string | null;
  fechaHoraFin: string | null;
  duracionContratadaMinutos: number | null;
  tiempoPausadoMinutos: number;
  fechaHoraInicioPausa: string | null;
  cantidadControles: number;
}

export async function pausarSesion(
  claveSesionJuego: number
): Promise<ConsultarSesionRespuestaDto> {
  if (!Number.isInteger(claveSesionJuego) || claveSesionJuego <= 0) {
    throw new Error('Identificador de sesión inválido.');
  }

  const respuesta = await fetch(
    `${obtenerUrlBaseApi()}/api/sesiones/${claveSesionJuego}/pausar`,
    {
      method: 'POST',
      headers: { Accept: 'application/json' },
    }
  );

  return (
    await procesarRespuesta(respuesta)
  ) as ConsultarSesionRespuestaDto;
}

export async function reanudarSesion(
  claveSesionJuego: number
): Promise<ConsultarSesionRespuestaDto> {
  if (!Number.isInteger(claveSesionJuego) || claveSesionJuego <= 0) {
    throw new Error('Identificador de sesión inválido.');
  }

  const respuesta = await fetch(
    `${obtenerUrlBaseApi()}/api/sesiones/${claveSesionJuego}/reanudar`,
    {
      method: 'POST',
      headers: { Accept: 'application/json' },
    }
  );

  return (
    await procesarRespuesta(respuesta)
  ) as ConsultarSesionRespuestaDto;
}

export async function obtenerSesionActivaPorConsola(
  claveConsola: number,
  signal?: AbortSignal
): Promise<ConsultarSesionRespuestaDto> {
  if (!Number.isInteger(claveConsola) || claveConsola <= 0) {
    throw new Error('Identificador de consola inválido.');
  }

  const respuesta = await fetch(
    `${obtenerUrlBaseApi()}/api/sesiones/activa/consola/${claveConsola}`,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
      signal,
    }
  );

  const datos = await procesarRespuesta(respuesta);

  if (
    datos === null ||
    typeof datos !== 'object' ||
    Array.isArray(datos)
  ) {
    throw new Error('Formato de sesión inesperado.');
  }

  return datos as ConsultarSesionRespuestaDto;
}
export interface RegistrarSesionSolicitudDto
  extends CotizarSesionSolicitudDto {
  claveDesvelada?: number | null;
  metodoPago?: 'Efectivo' | 'Transferencia';
  claveSesionJuego?: number;
}

export interface RegistrarSesionRespuestaDto {
  claveSesionJuego: number;
  claveConsola: number;
  claveJornada: number;
  modalidad: string;
  estadoSesion: string;
  cantidadControles: number;
  duracionMinutos: number | null;
  total: number | null;
  requierePagoPrevio: boolean;
}

export async function registrarSesion(
  solicitud: RegistrarSesionSolicitudDto
): Promise<RegistrarSesionRespuestaDto> {
  const respuesta = await fetch(
    `${obtenerUrlBaseApi()}/api/sesiones`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(solicitud),
    }
  );

  const datos = await procesarRespuesta(respuesta);

  if (
    datos === null ||
    typeof datos !== 'object' ||
    Array.isArray(datos) ||
    typeof (datos as Partial<RegistrarSesionRespuestaDto>)
      .claveSesionJuego !== 'number'
  ) {
    throw new Error('Formato de registro de sesión inesperado.');
  }

  return datos as RegistrarSesionRespuestaDto;
}

export interface CotizarCierreSesionRespuestaDto {
  claveSesionJuego: number;
  tiempoEfectivoSegundos: number;
  horasCobradas: number;
  importeHoras: number;
  importeControlesExtra: number;
  total: number;
}

export interface FinalizarSesionSolicitudDto {
  metodoPago: 'Efectivo' | 'Transferencia';
  totalConfirmado: number;
  montoRecibido: number;
}

export async function cotizarCierreSesion(
  claveSesionJuego: number
): Promise<CotizarCierreSesionRespuestaDto> {
  if (!Number.isInteger(claveSesionJuego) || claveSesionJuego <= 0) {
    throw new Error('Identificador de sesión inválido.');
  }

  const respuesta = await fetch(
    `${obtenerUrlBaseApi()}/api/sesiones/${claveSesionJuego}/cierre`,
    { headers: { Accept: 'application/json' } }
  );

  return await procesarRespuesta(
    respuesta
  ) as CotizarCierreSesionRespuestaDto;
}

export async function finalizarSesion(
  claveSesionJuego: number,
  solicitud: FinalizarSesionSolicitudDto
): Promise<ConsultarSesionRespuestaDto> {
  if (!Number.isInteger(claveSesionJuego) || claveSesionJuego <= 0) {
    throw new Error('Identificador de sesión inválido.');
  }

  const respuesta = await fetch(
    `${obtenerUrlBaseApi()}/api/sesiones/${claveSesionJuego}/finalizar`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(solicitud),
    }
  );

  return await procesarRespuesta(respuesta) as ConsultarSesionRespuestaDto;
}
export interface CotizarControlesRespuestaDto {
  claveSesionJuego: number;
  cantidadActual: number;
  cantidadAgregar: number;
  cantidadResultante: number;
  precioUnitarioControlExtra: number;
  importeAdicional: number;
  importeControlesExtraTotal: number;
}

export interface AgregarControlesSolicitudDto {
  cantidadEsperada: number;
  cantidadAgregar: number;
  importeAdicionalConfirmado: number;
  metodoPago?: 'Efectivo' | 'Transferencia';
}

export async function cotizarAgregarControles(
  claveSesionJuego: number,
  cantidadAgregar: number
): Promise<CotizarControlesRespuestaDto> {
  if (!Number.isInteger(claveSesionJuego) || claveSesionJuego <= 0 ||
      !Number.isInteger(cantidadAgregar) || cantidadAgregar < 1 || cantidadAgregar > 5) {
    throw new Error('Identificadores o cantidad de controles inválidos.');
  }
  const respuesta = await fetch(
    `${obtenerUrlBaseApi()}/api/sesiones/${claveSesionJuego}/controles/cotizacion?cantidadAgregar=${cantidadAgregar}`,
    { method: 'GET', headers: { Accept: 'application/json' } }
  );
  return await procesarRespuesta(respuesta) as CotizarControlesRespuestaDto;
}

export async function agregarControlesSesion(
  claveSesionJuego: number,
  solicitud: AgregarControlesSolicitudDto
): Promise<ConsultarSesionRespuestaDto> {
  if (!Number.isInteger(claveSesionJuego) || claveSesionJuego <= 0) {
    throw new Error('Identificador de sesión inválido.');
  }
  const respuesta = await fetch(
    `${obtenerUrlBaseApi()}/api/sesiones/${claveSesionJuego}/controles`,
    {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(solicitud),
    }
  );
  return await procesarRespuesta(respuesta) as ConsultarSesionRespuestaDto;
}


// Opciones de cambio originadas en la BD; no son el catálogo de ejemplo de Desktop.
export interface ConsolaDestinoCambioDto {
  claveConsola: number;
  numeroConsola: number;
  tipoConsola: string;
  serie: string;
  compatible: boolean;
}

export interface OpcionesCambioConsolaRespuestaDto {
  claveSesionJuego: number;
  claveConsolaActual: number;
  numeroConsolaActual: number;
  serieActual: string;
  consolasDisponibles: ConsolaDestinoCambioDto[];
}

export async function obtenerOpcionesCambioConsola(
  claveSesionJuego: number
): Promise<OpcionesCambioConsolaRespuestaDto> {
  if (!Number.isInteger(claveSesionJuego) || claveSesionJuego <= 0) {
    throw new Error('Identificador de sesión inválido.');
  }
  const respuesta = await fetch(
    `${obtenerUrlBaseApi()}/api/sesiones/${claveSesionJuego}/cambio-consola/opciones`,
    { method: 'GET', headers: { Accept: 'application/json' } }
  );
  const datos = await procesarRespuesta(respuesta);
  if (!datos || typeof datos !== 'object' || Array.isArray(datos) ||
      !Array.isArray((datos as Partial<OpcionesCambioConsolaRespuestaDto>).consolasDisponibles)) {
    throw new Error('Respuesta de destinos de consola inválida.');
  }
  return datos as OpcionesCambioConsolaRespuestaDto;
}

export async function cambiarConsolaSesion(
  claveSesionJuego: number,
  claveConsolaOrigenEsperada: number,
  claveConsolaDestino: number
): Promise<ConsultarSesionRespuestaDto> {
  if (![claveSesionJuego, claveConsolaOrigenEsperada, claveConsolaDestino]
      .every(n => Number.isInteger(n) && n > 0) ||
      claveConsolaOrigenEsperada === claveConsolaDestino) {
    throw new Error('Identificadores de consola inválidos.');
  }
  const respuesta = await fetch(
    `${obtenerUrlBaseApi()}/api/sesiones/${claveSesionJuego}/cambiar-consola`,
    {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({ claveConsolaOrigenEsperada, claveConsolaDestino }),
    }
  );
  return await procesarRespuesta(respuesta) as ConsultarSesionRespuestaDto;
}
