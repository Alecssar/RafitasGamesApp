export interface IngresosPorOrigenApi {
  cantidad: number;
  ingresos: number;
}

export interface FormasPagoApi {
  efectivo: number;
  transferencias: number;
}

export interface CorteHistorialApi {
  claveCorte: number;
  fechaHoraPrecorte: string;
  efectivoEsperado: number;
  efectivoContado: number;
  diferencia: number;
  confirmado: boolean;
}

export interface ConsolasResumenApi {
  totalConsolas: number;
  disponibles: number;
  ocupadas: number;
  apartadas: number;
  pausadas: number;
}

export interface EstadisticasApi {
  desde: string;
  hasta: string;
  ingresosTotales: number;
  sesionesNormales: IngresosPorOrigenApi;
  desveladas: IngresosPorOrigenApi;
  formasPago: FormasPagoApi;
  cortes: CorteHistorialApi[];
  estadoConsolas: ConsolasResumenApi;
  sinDatos: boolean;
}