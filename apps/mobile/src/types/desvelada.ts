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
  consolas: DesveladaConsolaApi[];
  pagos: DesveladaPagoApi[];
}