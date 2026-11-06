// Rutas de la demo. La navegación es local (sin librerías externas) para
// mantener el proyecto ligero; cada ruta indica qué pestaña queda resaltada.

import type { Overnight, SessionMode } from '../types/index';
import type { CotizarSesionRespuestaDto } from '../features/sessions/services/sesionesApi';
export type TabKey = 'inicio' | 'consolas' | 'caja' | 'mas';

export type RouteParams = {
  Dashboard: undefined;
  Consoles: undefined;
  SessionConfig: {
  consoleId: number;
  claveDesvelada?: number;
};


SessionSummary: {
  consoleId: number;
  mode: SessionMode;
  optionIndex: number;
  controls: number;
  cotizacion?: CotizarSesionRespuestaDto;
  numeroConsola?: number;
  tipoConsola?: 'Series S' | 'Series X';
  claveDesvelada?: number;
};


  SessionActive: {
  consoleId: number;
  claveSesionJuego?: number;
};
  /** Pago de una desvelada existente (overnightId) o de una nueva aún no guardada (draft). */
RegisterPayment:
  | {
      origen: 'desvelada';
      overnightId?: string;
      draft?: Omit<Overnight, 'id' | 'folio'>;
      claveDesvelada?: number;
    }
  | {
      origen: 'sesion';
      claveSesionJuego: number;
    };
  /** Pago previo (Tiempo fijo / Promoción) antes de iniciar la sesión. */
  SessionPayment: {
    cotizacion: CotizarSesionRespuestaDto;
    numeroConsola?: number;
    tipoConsola?: string;
  };
  Transfers: undefined;
  Reservations: undefined;
  NewReservation: undefined;
  ReservationDetail: { id: string };
  Overnights: undefined;
  NewOvernight: undefined;
  OvernightDetail: { id: string };
  CashDay: undefined;
  OpenDay: undefined;
  PreCut: undefined;
  CutReview: { counted: number; physical: number[] };
  CutHistory: undefined;
  PendingPayments: undefined;
  CutDetail: { id: string };
  Stats: undefined;
  Settings: undefined;
  Rates: undefined;
  Promotions: undefined;
  Catalog: undefined;
  Security: undefined;
  More: undefined;
};

export type RouteName = keyof RouteParams;

export type Route = {
  [K in RouteName]: { name: K; params: RouteParams[K] };
}[RouteName];

export const ROUTE_TAB: Record<RouteName, TabKey> = {
  Dashboard: 'inicio',
  Consoles: 'consolas',
  SessionConfig: 'consolas',
  SessionSummary: 'consolas',
  SessionActive: 'consolas',
  RegisterPayment: 'caja',
  SessionPayment: 'consolas',
  Transfers: 'mas',
  Reservations: 'mas',
  NewReservation: 'mas',
  ReservationDetail: 'mas',
  Overnights: 'mas',
  NewOvernight: 'mas',
  OvernightDetail: 'mas',
  CashDay: 'caja',
  OpenDay: 'caja',
  PreCut: 'caja',
  CutReview: 'caja',
  CutHistory: 'caja',
  PendingPayments: 'caja',
  CutDetail: 'caja',
  Stats: 'caja',
  Settings: 'mas',
  Rates: 'mas',
  Promotions: 'mas',
  Catalog: 'mas',
  Security: 'mas',
  More: 'mas',
};

export const TAB_ROOT: Record<TabKey, RouteName> = {
  inicio: 'Dashboard',
  consolas: 'Consoles',
  caja: 'CashDay',
  mas: 'More',
};
