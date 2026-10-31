export interface TarifaConfigApi {
  claveTarifa: number;
  tipoConsola: string;
  tipoServicio: string;
  precio: number;
  vigenciaDesde: string;
  vigenciaHasta: string | null;
  vigente: boolean;
}

export interface PromocionConfigApi {
  clavePromocion: number;
  tipoConsola: string;
  duracionHoras: number;
  precio: number;
  vigenciaDesde: string;
  vigenciaHasta: string | null;
  vigente: boolean;
}

export interface ControlExtraConfigApi {
  clavePrecioControlExtra: number;
  precioPorControl: number;
  vigenciaDesde: string;
  vigenciaHasta: string | null;
  vigente: boolean;
}

export interface TipoArticuloConfigApi {
  claveTipoArticulo: number;
  nombre: string;
}

export interface ConfiguracionNegocioApi {
  tarifas: TarifaConfigApi[];
  promociones: PromocionConfigApi[];
  controlesExtra: ControlExtraConfigApi[];
  tiposArticulo: TipoArticuloConfigApi[];
}