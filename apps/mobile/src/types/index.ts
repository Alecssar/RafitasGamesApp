export type ConsoleType = 'Series S' | 'Series X';

export type ConsoleStatus = 'Disponible' | 'Ocupada' | 'Apartada' | 'Pausada';

export interface GameConsole {
  id: number;
  type: ConsoleType;
  status: ConsoleStatus;
}

export type SessionMode = 'Fijo' | 'Promoción' | 'Abierto';

export interface ActiveSession {
  consoleId: number;
  mode: SessionMode;
  /** Duración contratada en segundos (null en tiempo abierto). */
  contractedSec: number | null;
  /** Segundos consumidos antes de la última reanudación. */
  consumedSec: number;
  /** Marca de tiempo (ms) desde que corre; null si está pausada. */
  runningSince: number | null;
  controls: number;
  label: string;
}

export type BadgeTone = 'green' | 'yellow' | 'red' | 'orange' | 'gray';

export interface Reservation {
  id: string;
  client: string;
  phone: string;
  consoleId: number;
  time: string;
  status: 'Vigente' | 'Atendido';
}

export interface Transfer {
  id: string;
  description: string;
  amount: number;
  status: 'Pendiente' | 'Verificada';
}

export interface OvernightPayment {
  concept: string;
  amount: number;
  method: 'Efectivo' | 'Transferencia';
}

export interface Overnight {
  id: string;
  folio: string;
  consoles: { consoleId: number; people: number }[];
  date: string;
  client: string;
  payments: OvernightPayment[];
}

export interface CashCut {
  id: string;
  label: string;
  period: string;
  initialFund: number;
  cashCollected: number;
  transfers: number;
  withdrawals: number;
  difference: number;
}

export interface ArticleCount {
  name: string;
  system: number;
}
