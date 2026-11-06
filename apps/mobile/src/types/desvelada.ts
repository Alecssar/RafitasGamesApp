export interface DesveladaResumenApi {
  claveDesvelada: number;
  nombreCliente: string;
  telefonoCliente: string;
  fechaHoraProgramada: string;
  estadoDesvelada: string;
  totalConsolas: number;
  totalPersonas: number;
  total: number;
  pagado: number;
  saldo: number;
}

export interface DesveladaConsolaApi {
  claveConsola: number;
  numeroConsola: number;
  tipoConsola: string;
  cantidadPersonas: number;
  precioPorPersona: number;
  subtotal: number;
}

export interface DesveladaPagoApi {
  clavePago: number;
  montoPagado: number;
  metodoPago: string;
  estadoVerificacionTransferencia: string | null;
  fechaHoraPago: string;
}

export interface DesveladaDetalleApi {
  claveDesvelada: number;
  nombreCliente: string;
  telefonoCliente: string;
  fechaHoraProgramada: string;
  estadoDesvelada: string;
  total: number;
  pagado: number;
  saldo: number;
  anticipoMinimo: number;
  anticipoCubierto: boolean;
  consolas: DesveladaConsolaApi[];
  pagos: DesveladaPagoApi[];
}

export interface DesveladaConsolaSolicitudApi {
  claveConsola: number;
  cantidadPersonas: number;
  /** Tipo elegido por el encargado (Series S / X). */
  claveTipoConsola?: number | null;
}

export interface CotizarDesveladaSolicitudApi {
  fechaHoraProgramada: string; // ISO UTC, con "Z": new Date(...).toISOString()
  consolas: DesveladaConsolaSolicitudApi[];
}

export interface RegistrarDesveladaSolicitudApi extends CotizarDesveladaSolicitudApi {
  nombreCliente: string;
  telefonoCliente: string;
}

export interface CotizarDesveladaConsolaApi {
  claveConsola: number;
  numeroConsola: number;
  tipoConsola: string;
  cantidadPersonas: number;
  claveTarifa: number;
  precioPorPersona: number;
  subtotal: number;
}

export interface CotizarDesveladaRespuestaApi {
  fechaHoraProgramada: string;
  consolas: CotizarDesveladaConsolaApi[];
  totalPersonas: number;
  total: number;
  porcentajeAnticipo: number;
  anticipoMinimo: number;
}

export interface RegistrarDesveladaRespuestaApi {
  claveDesvelada: number;
  estadoDesvelada: string;
  fechaHoraProgramada: string;
  totalConsolas: number;
  totalPersonas: number;
  total: number;
  anticipoMinimo: number;
  pagado: number;
  saldo: number;
}

export interface RegistrarPagoDesveladaSolicitudApi {
  monto: number;
  metodoPago: 'Efectivo' | 'Transferencia';
}

export interface RegistrarPagoDesveladaRespuestaApi {
  clavePago: number;
  claveDesvelada: number;
  estadoDesvelada: string;
  total: number;
  anticipoMinimo: number;
  pagado: number;
  saldo: number;
  anticipoCubierto: boolean;
  confirmadaEnEstePago: boolean;
}

export interface ConfirmarDesveladaRespuestaApi {
  claveDesvelada: number;
  estadoDesvelada: string;
  total: number;
  anticipoMinimo: number;
  pagado: number;
  saldo: number;
}