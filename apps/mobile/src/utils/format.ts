/** $1,330.00 */
export function money(value: number, decimals = 2): string {
  const sign = value < 0 ? '−' : '';
  const abs = Math.abs(value);
  const fixed = abs.toFixed(decimals);
  const [int, dec] = fixed.split('.');
  const withCommas = int.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${sign}$${withCommas}${dec ? `.${dec}` : ''}`;
}

/** 01:24:18 */
export function clock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, '0')).join(':');
}

/** "Consola 03" */
export function consoleName(id: number): string {
  return `Consola ${String(id).padStart(2, '0')}`;
}

/** "03" */
export function pad2(id: number): string {
  return String(id).padStart(2, '0');
}
