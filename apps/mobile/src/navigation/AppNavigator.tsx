import React from 'react';

import { CashDayScreen } from '../screens/CashDayScreen';
import { ConsolesScreen } from '../screens/ConsolesScreen';
import { DashboardScreen } from '../screens/DashboardScreen';
import { LoginScreen } from '../screens/LoginScreen';
import { MoreScreen } from '../screens/MoreScreen';
import { StatsScreen } from '../screens/StatsScreen';
import { CutDetailScreen } from '../screens/cash/CutDetailScreen';
import { CutHistoryScreen } from '../screens/cash/CutHistoryScreen';
import { CutReviewScreen } from '../screens/cash/CutReviewScreen';
import { OpenDayScreen } from '../screens/cash/OpenDayScreen';
import { PreCutScreen } from '../screens/cash/PreCutScreen';
import { NewOvernightScreen } from '../screens/overnights/NewOvernightScreen';
import { OvernightDetailScreen } from '../screens/overnights/OvernightDetailScreen';
import { OvernightsScreen } from '../screens/overnights/OvernightsScreen';
import { RegisterPaymentScreen } from '../screens/payments/RegisterPaymentScreen';
import { TransfersScreen } from '../screens/payments/TransfersScreen';
import { NewReservationScreen } from '../screens/reservations/NewReservationScreen';
import { ReservationDetailScreen } from '../screens/reservations/ReservationDetailScreen';
import { ReservationsScreen } from '../screens/reservations/ReservationsScreen';
import { SessionActiveScreen } from '../screens/sessions/SessionActiveScreen';
import { SessionConfigScreen } from '../screens/sessions/SessionConfigScreen';
import { SessionSummaryScreen } from '../screens/sessions/SessionSummaryScreen';
import { CatalogScreen } from '../screens/settings/CatalogScreen';
import { PromotionsScreen } from '../screens/settings/PromotionsScreen';
import { RatesScreen } from '../screens/settings/RatesScreen';
import { SecurityScreen } from '../screens/settings/SecurityScreen';
import { SettingsScreen } from '../screens/settings/SettingsScreen';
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
