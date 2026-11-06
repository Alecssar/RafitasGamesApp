import React from 'react';

import { CashDayScreen } from '../features/cash/screens/CashDayScreen';
import { ConsolesScreen } from '../features/consoles/screens/ConsolesScreen';
import { DashboardScreen } from '../features/dashboard/screens/DashboardScreen';
import { LoginScreen } from '../features/auth/screens/LoginScreen';
import { MoreScreen } from '../features/more/screens/MoreScreen';
import { StatsScreen } from '../features/stats/screens/StatsScreen';
import { CutDetailScreen } from '../features/cash/screens/CutDetailScreen';
import { CutHistoryScreen } from '../features/cash/screens/CutHistoryScreen';
import { CutReviewScreen } from '../features/cash/screens/CutReviewScreen';
import { OpenDayScreen } from '../features/cash/screens/OpenDayScreen';
import { PendingPaymentsScreen } from '../features/cash/screens/PendingPaymentsScreen';
import { PreCutScreen } from '../features/cash/screens/PreCutScreen';
import { NewOvernightScreen } from '../features/overnights/screens/NewOvernightScreen';
import { OvernightDetailScreen } from '../features/overnights/screens/OvernightDetailScreen';
import { OvernightsScreen } from '../features/overnights/screens/OvernightsScreen';
import { RegisterPaymentScreen } from '../features/payments/screens/RegisterPaymentScreen';
import { SessionPaymentScreen } from '../features/payments/screens/SessionPaymentScreen';
import { TransfersScreen } from '../features/payments/screens/TransfersScreen';
import { NewReservationScreen } from '../features/reservations/screens/NewReservationScreen';
import { ReservationDetailScreen } from '../features/reservations/screens/ReservationDetailScreen';
import { ReservationsScreen } from '../features/reservations/screens/ReservationsScreen';
import { SessionActiveScreen } from '../features/sessions/screens/SessionActiveScreen';
import { SessionConfigScreen } from '../features/sessions/screens/SessionConfigScreen';
import { SessionSummaryScreen } from '../features/sessions/screens/SessionSummaryScreen';
import { CatalogScreen } from '../features/settings/screens/CatalogScreen';
import { PromotionsScreen } from '../features/settings/screens/PromotionsScreen';
import { RatesScreen } from '../features/settings/screens/RatesScreen';
import { SecurityScreen } from '../features/settings/screens/SecurityScreen';
import { SettingsScreen } from '../features/settings/screens/SettingsScreen';
import { useDemoStore } from '../store/DemoStore';
import { NavigationProvider, useNavigation } from './NavigationContext';
import type { RouteName } from './routes';

// Pantallas del Figma (código M-xx entre paréntesis).
const SCREENS: Record<RouteName, React.ComponentType> = {
  Dashboard: DashboardScreen, // Frame 11
  Consoles: ConsolesScreen, // M-03
  SessionConfig: SessionConfigScreen, // M-04
  SessionSummary: SessionSummaryScreen, // M-05
  SessionActive: SessionActiveScreen, // M-06
  RegisterPayment: RegisterPaymentScreen, // M-07A / B / C
  SessionPayment: SessionPaymentScreen, // M-07 · pago previo de sesión
  Transfers: TransfersScreen, // M-08
  Reservations: ReservationsScreen, // M-09
  NewReservation: NewReservationScreen, // M-10
  ReservationDetail: ReservationDetailScreen, // M-11
  Overnights: OvernightsScreen, // M-12
  NewOvernight: NewOvernightScreen, // M-13
  OvernightDetail: OvernightDetailScreen, // M-14A / B
  CashDay: CashDayScreen, // M-15
  OpenDay: OpenDayScreen, // M-16
  PreCut: PreCutScreen, // M-17
  CutReview: CutReviewScreen, // M-18
  CutHistory: CutHistoryScreen, // M-19
  PendingPayments: PendingPaymentsScreen, // Entrada a M-07 desde Caja
  CutDetail: CutDetailScreen, // M-20
  Stats: StatsScreen, // M-21
  Settings: SettingsScreen, // M-22
  Rates: RatesScreen, // M-23
  Promotions: PromotionsScreen, // M-24
  Catalog: CatalogScreen, // M-25
  Security: SecurityScreen, // M-26
  More: MoreScreen, // M-00
};

function CurrentScreen() {
  const { route } = useNavigation();
  const Screen = SCREENS[route.name];
  // La key reinicia el estado local de la pantalla al cambiar de ruta/parámetros.
  return <Screen key={`${route.name}:${JSON.stringify(route.params ?? {})}`} />;
}

export function AppNavigator() {
  const { isLoggedIn } = useDemoStore();
  if (!isLoggedIn) return <LoginScreen />; // M-01
  // Al iniciar sesión se crea una navegación nueva que arranca en el Dashboard.
  return (
    <NavigationProvider>
      <CurrentScreen />
    </NavigationProvider>
  );
}
