// ============================================================
// DATOS CONFIRMADOS DEL NEGOCIO (levantamiento de Rafitas Games)
// Estos valores NO son mock. Cuando exista la API se leerán de
// la configuración administrativa del Dueño.
// ============================================================

import type { ConsoleType } from '../types/index';

export const BUSINESS_NAME = 'Rafitas Games';

/** Consolas físicas del establecimiento (dato real). */
export const TOTAL_CONSOLES = 13;

/** Tarifa por hora según tipo de consola. */
export const HOURLY_RATE: Record<ConsoleType, number> = {
  'Series S': 16,
  'Series X': 19,
};

/** Promociones confirmadas (solo Series S). */
export const PROMOTIONS: { type: ConsoleType; hours: number; price: number }[] = [
  { type: 'Series S', hours: 3, price: 40 },
  { type: 'Series S', hours: 5, price: 60 },
];

/** Desvelada: cobro por persona. */
export const OVERNIGHT_PRICE_PER_PERSON: Record<ConsoleType, number> = {
  'Series S': 120,
  'Series X': 150,
};

export const OVERNIGHT_MAX_PEOPLE_PER_CONSOLE = 4;
export const OVERNIGHT_MIN_DEPOSIT_RATE = 0.3;

/** Controles por sesión. */
export const CONTROLS_INCLUDED = 2;
export const CONTROLS_MAX = 5;
export const EXTRA_CONTROL_PRICE = 5;

/** Tolerancia de apartados y desveladas (minutos). */
export const TOLERANCE_MINUTES = 10;

export const PAYMENT_METHODS = ['Efectivo', 'Transferencia'] as const;
