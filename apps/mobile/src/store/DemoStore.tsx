// Estado local de la demo (en memoria). NO hay persistencia ni backend:
// al cerrar la app todo vuelve a los valores de src/data/mockData.ts.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { CONTROLS_MAX } from '../constants/business';
import {
  mockCashCuts,
  mockConsoles,
  mockOvernights,
  mockReservations,
  mockSessions,
  mockTransfers,
} from '../data/mockData';
import type {
  ActiveSession,
  CashCut,
  GameConsole,
  Overnight,
  OvernightPayment,
  Reservation,
  SessionMode,
  Transfer,
} from '../types/index';

interface NewSessionInput {
  consoleId: number;
  mode: SessionMode;
  contractedSec: number | null;
  controls: number;
  label: string;
}

interface DemoStore {
  isLoggedIn: boolean;
  login: () => void;
  logout: () => void;

  consoles: GameConsole[];
  sessions: ActiveSession[];
  startSession: (input: NewSessionInput) => void;
  togglePause: (consoleId: number) => void;
  addControl: (consoleId: number) => boolean;
  finishSession: (consoleId: number) => void;

  reservations: Reservation[];
  addReservation: (r: Omit<Reservation, 'id' | 'status'>) => void;
  attendReservation: (id: string) => void;

  transfers: Transfer[];
  verifyTransfer: (id: string) => void;
  addTransfer: (description: string, amount: number) => void;

  overnights: Overnight[];
  addOvernightPayment: (id: string, payment: OvernightPayment) => void;
  createOvernight: (o: Omit<Overnight, 'id' | 'folio'>) => string;

  cashCuts: CashCut[];
  addCashCut: (cut: Omit<CashCut, 'id' | 'label'>) => void;
}

const Ctx = createContext<DemoStore | null>(null);

export function DemoStoreProvider({ children }: { children: React.ReactNode }) {
  const [isLoggedIn, setLoggedIn] = useState(false);
  const [consoles, setConsoles] = useState<GameConsole[]>(mockConsoles);
  const [sessions, setSessions] = useState<ActiveSession[]>(mockSessions);
  const [reservations, setReservations] = useState<Reservation[]>(mockReservations);
  const [transfers, setTransfers] = useState<Transfer[]>(mockTransfers);
  const [overnights, setOvernights] = useState<Overnight[]>(mockOvernights);
  const [cashCuts, setCashCuts] = useState<CashCut[]>(mockCashCuts);

  const setConsoleStatus = useCallback((id: number, status: GameConsole['status']) => {
    setConsoles((list) => list.map((c) => (c.id === id ? { ...c, status } : c)));
  }, []);

  const resetAll = useCallback(() => {
    setConsoles(mockConsoles);
    setSessions(mockSessions);
    setReservations(mockReservations);
    setTransfers(mockTransfers);
    setOvernights(mockOvernights);
    setCashCuts(mockCashCuts);
  }, []);

  const value = useMemo<DemoStore>(
    () => ({
      isLoggedIn,
      // DEMO ONLY - reemplazar con autenticación API posteriormente
      login: () => setLoggedIn(true),
      // Cerrar sesión: limpia el estado local de la demo y vuelve al Login.
      logout: () => {
        setLoggedIn(false);
        resetAll();
      },

      consoles,
      sessions,
      startSession: (input) => {
        setSessions((list) => [
          ...list.filter((s) => s.consoleId !== input.consoleId),
          { ...input, consumedSec: 0, runningSince: Date.now() },
        ]);
        setConsoleStatus(input.consoleId, 'Ocupada');
      },
      togglePause: (consoleId) => {
        const current = sessions.find((s) => s.consoleId === consoleId);
        if (!current) return;
        const pausing = current.runningSince !== null;
        setSessions((list) =>
          list.map((s) => {
            if (s.consoleId !== consoleId) return s;
            if (s.runningSince === null) {
              return { ...s, runningSince: Date.now() };
            }
            // Durante la pausa el cronómetro se detiene y no consume tiempo contratado.
            return {
              ...s,
              consumedSec: s.consumedSec + (Date.now() - s.runningSince) / 1000,
              runningSince: null,
            };
          }),
        );
        // El estado visible de la consola acompaña a la pausa.
        setConsoleStatus(consoleId, pausing ? 'Pausada' : 'Ocupada');
      },
      addControl: (consoleId) => {
        const s = sessions.find((x) => x.consoleId === consoleId);
        if (!s || s.controls >= CONTROLS_MAX) return false;
        setSessions((list) =>
          list.map((x) => (x.consoleId === consoleId ? { ...x, controls: x.controls + 1 } : x)),
        );
        return true;
      },
      finishSession: (consoleId) => {
        setSessions((list) => list.filter((s) => s.consoleId !== consoleId));
        setConsoleStatus(consoleId, 'Disponible');
      },

      reservations,
      addReservation: (r) => {
        setReservations((list) => [
          { ...r, id: `AP-${String(list.length + 1).padStart(3, '0')}`, status: 'Vigente' },
          ...list,
        ]);
        setConsoleStatus(r.consoleId, 'Apartada');
      },
      attendReservation: (id) => {
        setReservations((list) => list.map((r) => (r.id === id ? { ...r, status: 'Atendido' } : r)));
      },

      transfers,
      verifyTransfer: (id) => {
        setTransfers((list) => list.map((t) => (t.id === id ? { ...t, status: 'Verificada' } : t)));
      },
      // Una transferencia queda "Pendiente" hasta que el Dueño la verifica.
      // No pausa la consola ni la jornada, y no lleva comprobante adjunto.
      addTransfer: (description, amount) => {
        setTransfers((list) => [
          ...list,
          { id: `TR-${String(list.length + 1).padStart(3, '0')}`, description, amount, status: 'Pendiente' },
        ]);
      },

      overnights,
      addOvernightPayment: (id, payment) => {
        setOvernights((list) =>
          list.map((o) => (o.id === id ? { ...o, payments: [...o.payments, payment] } : o)),
        );
      },
      createOvernight: (o) => {
        const id = `DES-${String(overnights.length + 1).padStart(3, '0')}`;
        const folio = `DV-${String(46 + overnights.length - 2).padStart(4, '0')}`;
        setOvernights((list) => [...list, { ...o, id, folio }]);
        return id;
      },

      cashCuts,
      addCashCut: (cut) => {
        setCashCuts((list) => [
          { ...cut, id: `COR-${String(list.length + 1).padStart(3, '0')}`, label: 'Jornada cerrada · hoy' },
          ...list,
        ]);
      },
    }),
    [isLoggedIn, consoles, sessions, reservations, transfers, overnights, cashCuts, resetAll, setConsoleStatus],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDemoStore(): DemoStore {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useDemoStore debe usarse dentro de DemoStoreProvider');
  return ctx;
}

/** Re-render cada segundo (para cronómetros). */
export function useTick(active = true): number {
  const [t, setT] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const id = setInterval(() => setT(Date.now()), 1000);
    return () => clearInterval(id);
  }, [active]);
  return t;
}

/** Segundos consumidos (sin contar pausas). */
export function sessionElapsed(s: ActiveSession, now: number): number {
  return s.consumedSec + (s.runningSince ? (now - s.runningSince) / 1000 : 0);
}
