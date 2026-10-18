import { OVERNIGHT_MIN_DEPOSIT_RATE, OVERNIGHT_PRICE_PER_PERSON } from '../constants/business';
import type { GameConsole, Overnight } from '../types/index';

type Draft = Pick<Overnight, 'consoles' | 'payments'>;

export function overnightTotal(o: Pick<Overnight, 'consoles'>, consoles: GameConsole[]): number {
  return o.consoles.reduce((sum, item) => {
    const c = consoles.find((x) => x.id === item.consoleId);
    return sum + (c ? OVERNIGHT_PRICE_PER_PERSON[c.type] * item.people : 0);
  }, 0);
}

export function overnightPaid(o: Draft): number {
  return o.payments.reduce((s, p) => s + p.amount, 0);
}

export function overnightPeople(o: Pick<Overnight, 'consoles'>): number {
  return o.consoles.reduce((s, c) => s + c.people, 0);
}

/** Anticipo mínimo: 30 % del total. */
export function minDeposit(total: number): number {
  return Math.ceil(total * OVERNIGHT_MIN_DEPOSIT_RATE);
}

/** "4 personas · Xbox Series S" o "6 personas · 2 consolas". */
export function overnightSummary(o: Pick<Overnight, 'consoles'>, consoles: GameConsole[], xboxPrefix = true): string {
  const people = overnightPeople(o);
  if (o.consoles.length === 1) {
    const c = consoles.find((x) => x.id === o.consoles[0].consoleId);
    return `${people} personas · ${xboxPrefix ? 'Xbox ' : ''}${c?.type ?? ''}`;
  }
  return `${people} personas · ${o.consoles.length} consolas`;
}
