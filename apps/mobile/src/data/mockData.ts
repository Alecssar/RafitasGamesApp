// ============================================================
// DEMO DATA
// Reemplazar por datos de API posteriormente.
//
// TODO lo que está en este archivo es ficticio y solo sirve para
// que la demo se vea poblada durante la presentación. Los únicos
// datos reales del negocio viven en src/constants/business.ts.
// ============================================================

import type {
  ActiveSession,
  ArticleCount,
  CashCut,
  GameConsole,
  Overnight,
  Reservation,
  Transfer,
} from '../types/index';

// DEMO DATA - distribución temporal para presentación.
// Reemplazar con datos reales de API/BD.
// (Se sabe que hay Series S y Series X, pero no la distribución exacta
// entre las 13 consolas; esta es la que aparece en el Figma.)
export const mockConsoles: GameConsole[] = [
  { id: 1, type: 'Series S', status: 'Disponible' },
  { id: 2, type: 'Series X', status: 'Ocupada' },
  { id: 3, type: 'Series S', status: 'Disponible' },
  { id: 4, type: 'Series X', status: 'Apartada' },
  { id: 5, type: 'Series S', status: 'Disponible' },
  { id: 6, type: 'Series S', status: 'Ocupada' },
  { id: 7, type: 'Series S', status: 'Disponible' },
  { id: 8, type: 'Series X', status: 'Ocupada' },
  { id: 9, type: 'Series S', status: 'Apartada' },
  { id: 10, type: 'Series X', status: 'Disponible' },
  { id: 11, type: 'Series S', status: 'Ocupada' },
  { id: 12, type: 'Series X', status: 'Pausada' },
  { id: 13, type: 'Series S', status: 'Ocupada' },
];

// DEMO DATA - sesiones en curso para las consolas ocupadas/pausadas.
// Los segundos restantes se calculan al abrir la app.
const now = Date.now();
export const mockSessions: ActiveSession[] = [
  { consoleId: 2, mode: 'Fijo', contractedSec: 2 * 3600, consumedSec: 0, runningSince: now - 47 * 60 * 1000, controls: 2, label: 'Fijo · 2 horas' },
  { consoleId: 6, mode: 'Promoción', contractedSec: 3 * 3600, consumedSec: 0, runningSince: now - (3 * 3600 - 5058) * 1000, controls: 2, label: 'Promoción · 3 horas' },
  { consoleId: 8, mode: 'Abierto', contractedSec: null, consumedSec: 0, runningSince: now - 38 * 60 * 1000, controls: 3, label: 'Tiempo abierto' },
  { consoleId: 11, mode: 'Fijo', contractedSec: 1 * 3600, consumedSec: 0, runningSince: now - 12 * 60 * 1000, controls: 2, label: 'Fijo · 1 hora' },
  { consoleId: 12, mode: 'Fijo', contractedSec: 2 * 3600, consumedSec: 50 * 60, runningSince: null, controls: 4, label: 'Fijo · 2 horas' },
  { consoleId: 13, mode: 'Promoción', contractedSec: 5 * 3600, consumedSec: 0, runningSince: now - 95 * 60 * 1000, controls: 2, label: 'Promoción · 5 horas' },
];

// DEMO DATA - apartados del día.
export const mockReservations: Reservation[] = [
  { id: 'AP-001', client: 'Cliente ejemplo', phone: '55 0000 0001', consoleId: 4, time: '18:30', status: 'Vigente' },
  { id: 'AP-002', client: 'Cliente ejemplo 2', phone: '55 0000 0002', consoleId: 9, time: '20:00', status: 'Vigente' },
  { id: 'AP-003', client: 'Cliente ejemplo 3', phone: '55 0000 0003', consoleId: 3, time: '16:00', status: 'Atendido' },
];

// DEMO DATA - transferencias (sin comprobante por imagen/archivo).
export const mockTransfers: Transfer[] = [
  { id: 'TR-001', description: 'Pago registrado · ejemplo', amount: 120, status: 'Pendiente' },
  { id: 'TR-002', description: 'Pago de sesión · ejemplo', amount: 80, status: 'Verificada' },
  { id: 'TR-003', description: 'Pago de desvelada · ejemplo', amount: 150, status: 'Pendiente' },
];

// DEMO DATA - desveladas próximas.
export const mockOvernights: Overnight[] = [
  {
    id: 'DES-001',
    folio: 'DV-0041',
    consoles: [
      { consoleId: 1, people: 3 },
      { consoleId: 2, people: 3 },
    ],
    date: 'Vie · 22:00',
    client: 'Cliente ejemplo',
    payments: [
      { concept: 'Anticipo', amount: 243, method: 'Efectivo' },
      { concept: 'Pago restante', amount: 567, method: 'Transferencia' },
    ],
  },
  {
    id: 'DES-002',
    folio: 'DV-0045',
    consoles: [{ consoleId: 3, people: 4 }],
    date: 'Sáb · 22:00',
    client: 'Cliente ejemplo 2',
    payments: [{ concept: 'Anticipo', amount: 144, method: 'Efectivo' }],
  },
  {
    id: 'DES-003',
    folio: 'DV-0046',
    consoles: [{ consoleId: 10, people: 2 }],
    date: 'Sáb · 22:00',
    client: 'Cliente ejemplo 3',
    payments: [{ concept: 'Pago completo', amount: 300, method: 'Efectivo' }],
  },
];

// DEMO DATA - jornada / caja actual.
export const mockCashDay = {
  status: 'Abierta' as const,
  initialFund: 500,
  cashCollected: 980,
  withdrawals: [100, 50],
  transfers: 350,
};

// DEMO DATA - artículos controlados y conteo inicial de la jornada.
export const mockArticleCounts: ArticleCount[] = [
  { name: 'Controles', system: 10 },
  { name: 'Astros A10', system: 6 },
  { name: 'Pilas', system: 24 },
  { name: 'Cargadores', system: 4 },
];

// DEMO DATA - catálogo de tipos de artículo.
export const mockCatalog = [
  { name: 'Control', description: 'Artículo reusable existente' },
  { name: 'Astro A10', description: 'Artículo reusable existente' },
  { name: 'Pilas', description: 'Tipo registrado de ejemplo' },
  { name: 'Cargador', description: 'Tipo registrado de ejemplo' },
  { name: 'Cable', description: 'Tipo registrado de ejemplo' },
];

// DEMO DATA - historial de cortes.
export const mockCashCuts: CashCut[] = [
  { id: 'COR-001', label: 'Jornada cerrada · ejemplo', period: 'Jornada 15/10 · 10:00–22:00', initialFund: 500, cashCollected: 1120, transfers: 260, withdrawals: 200, difference: 0 },
  { id: 'COR-002', label: 'Jornada cerrada · ejemplo', period: 'Jornada 14/10 · 10:00–22:00', initialFund: 500, cashCollected: 860, transfers: 410, withdrawals: 100, difference: -20 },
  { id: 'COR-003', label: 'Jornada cerrada · ejemplo', period: 'Jornada 13/10 · 10:00–22:00', initialFund: 500, cashCollected: 940, transfers: 180, withdrawals: 150, difference: 10 },
];

// DEMO DATA - estadísticas por periodo.
export const mockStats = {
  día: { sessions: 18, income: 1330 + 350, overnights: 1, overnightIncome: 480, normalIncome: 1200, bars: [0.46, 0.65, 0.38, 0.76, 0.55, 0.94] },
  semana: { sessions: 112, income: 9840, overnights: 4, overnightIncome: 2130, normalIncome: 7710, bars: [0.52, 0.71, 0.6, 0.84, 0.9, 0.98, 0.66] },
  mes: { sessions: 468, income: 41250, overnights: 15, overnightIncome: 8040, normalIncome: 33210, bars: [0.72, 0.81, 0.69, 0.95] },
  rango: { sessions: 230, income: 19870, overnights: 7, overnightIncome: 3780, normalIncome: 16090, bars: [0.6, 0.4, 0.75, 0.66, 0.88] },
};
