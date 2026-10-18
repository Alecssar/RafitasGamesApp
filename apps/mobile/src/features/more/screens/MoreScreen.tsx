import { Feather } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { ScreenContainer } from '../../../components/ScreenContainer';
import { StatusDot } from '../../../components/StatusBadge';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation } from '../../../navigation/NavigationContext';
import type { RouteName } from '../../../navigation/routes';
import { useDemoStore } from '../../../store/DemoStore';
import type { BadgeTone } from '../../../types/index';
import { confirmAction } from '../../../utils/alerts';

const ITEMS: { title: string; description: string; tone: BadgeTone; route: RouteName }[] = [
  { title: 'Apartados', description: 'Reservas del mismo día', tone: 'orange', route: 'Reservations' },
  { title: 'Desveladas', description: 'Reservas nocturnas y anticipos', tone: 'yellow', route: 'Overnights' },
  { title: 'Pagos / Transferencias', description: 'Consulta y verificación de pagos', tone: 'green', route: 'Transfers' },
  { title: 'Estadísticas', description: 'Indicadores por periodo', tone: 'green', route: 'Stats' },
  { title: 'Configuración', description: 'Tarifas, promociones, artículos y claves', tone: 'red', route: 'Settings' },
];

export function MoreScreen() {
  const { navigate } = useNavigation();
  const { logout } = useDemoStore();

  return (
    <ScreenContainer title="Más opciones" titleFont="lato">
      {ITEMS.map((item) => (
        <Pressable
          key={item.title}
          onPress={() => navigate(item.route as 'Reservations')}
          accessibilityRole="button"
          accessibilityLabel={`${item.title}. ${item.description}`}
          style={({ pressed }) => [styles.card, pressed && { backgroundColor: '#1C1D22' }]}
        >
          <Text style={styles.title}>{item.title} →</Text>
          <Text style={styles.desc}>{item.description}</Text>
          <StatusDot label="Módulo" tone={item.tone} small />
        </Pressable>
      ))}

      <Pressable
        onPress={() =>
          confirmAction('Cerrar sesión', 'Se pedirá nuevamente el código de acceso.', 'Cerrar sesión', logout)
        }
        accessibilityRole="button"
        accessibilityLabel="Cerrar sesión"
        style={({ pressed }) => [styles.logout, pressed && { opacity: 0.85 }]}
      >
        <View style={styles.logoutRow}>
          <Feather name="log-out" size={18} color={colors.red} />
          <Text style={styles.logoutText}>Cerrar sesión</Text>
        </View>
      </Pressable>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 92,
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingTop: 15,
    paddingBottom: 12,
    gap: 7,
  },
  title: {
    fontFamily: fonts.latoBold,
    fontSize: 17,
    color: colors.text,
  },
  desc: {
    fontFamily: fonts.lato,
    fontSize: 12,
    color: colors.textMuted,
    marginBottom: 2,
  },
  logout: {
    height: 52,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.red,
    backgroundColor: colors.redBg,
    justifyContent: 'center',
    paddingHorizontal: 14,
    marginTop: 4,
  },
  logoutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoutText: {
    fontFamily: fonts.latoBold,
    fontSize: 15,
    color: colors.red,
  },
});
