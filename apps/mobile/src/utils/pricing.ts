import {
  CONTROLS_INCLUDED,
  EXTRA_CONTROL_PRICE,
  HOURLY_RATE,
  PROMOTIONS,
} from '../constants/business';
import type { ConsoleType, SessionMode } from '../types/index';
import { money } from './format';

export interface SessionOption {
  label: string;
  hours: number | null;
  price: number | null;
  disabled?: boolean;
}

/** Opciones vigentes según modalidad y tipo de consola (solo tarifas confirmadas). */
export function sessionOptions(type: ConsoleType, mode: SessionMode): SessionOption[] {
  const rate = HOURLY_RATE[type];
  if (mode === 'Fijo') {
    return [1, 2, 3, 4, 5].map((h) => ({
      label: `${h} ${h === 1 ? 'hora' : 'horas'} · ${money(rate * h, 0)}`,
      hours: h,
      price: rate * h,
    }));
  }
  if (mode === 'Promoción') {
    const promos = PROMOTIONS.filter((p) => p.type === type);
    if (promos.length === 0) {
      return [{ label: `Sin promoción vigente para ${type}`, hours: null, price: null, disabled: true }];
    }
    return promos.map((p) => ({ label: `${p.hours} horas · ${money(p.price, 0)}`, hours: p.hours, price: p.price }));
  }
  return [{ label: `Tiempo abierto · ${money(rate, 0)} por hora`, hours: null, price: null }];
}

export function extraControls(controls: number): number {
  return Math.max(0, controls - CONTROLS_INCLUDED);
}

export function extraControlsCost(controls: number): number {
  return extraControls(controls) * EXTRA_CONTROL_PRICE;
}

export function modeLabel(mode: SessionMode, option: SessionOption): string {
  if (mode === 'Abierto') return 'Tiempo abierto';
  return `${mode} · ${option.hours} ${option.hours === 1 ? 'hora' : 'horas'}`;
}
