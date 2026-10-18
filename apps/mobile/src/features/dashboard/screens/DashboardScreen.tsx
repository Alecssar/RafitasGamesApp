import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { StatCard } from '../../../components/StatCard';
import { StatusBadge } from '../../../components/StatusBadge';
import { TOTAL_CONSOLES } from '../../../constants/business';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation } from '../../../navigation/NavigationContext';
import { useDemoStore } from '../../../store/DemoStore';

export function DashboardScreen() {
  const { navigate } = useNavigation();
  const { consoles, transfers } = useDemoStore();

  // 13 = dato real. Ocupadas / apartados salen de los datos DEMO (mockData).
  const occupied = consoles.filter((c) => c.status === 'Ocupada').length;
  const reserved = consoles.filter((c) => c.status === 'Apartada').length;
  const pendingTransfers = transfers.filter((t) => t.status === 'Pendiente').length;

  return (
    <ScreenContainer title="Dashboard" padding={22}>
      <View>
        <View style={styles.row}>
          <StatCard
            label="CONSOLAS"
            value={String(TOTAL_CONSOLES)}
            status={{ label: 'Estado / lectura', tone: 'green' }}
            onPress={() => navigate('Consoles')}
          />
          <StatCard
            label="OCUPADAS"
            value={String(occupied)}
            status={{ label: 'Estado / lectura', tone: 'red' }}
            onPress={() => navigate('Consoles')}
          />
        </View>
        <View style={[styles.row, { marginTop: 12 }]}>
          <StatCard
            label="APARTADOS"
            value={String(reserved)}
            status={{ label: 'Estado / lectura', tone: 'yellow' }}
            onPress={() => navigate('Reservations')}
          />
          <StatCard
            label="DESVELADAS"
            value="Ver próximas"
            small
            status={{ label: 'Estado / lectura', tone: 'orange' }}
            onPress={() => navigate('Overnights')}
          />
        </View>

        <Card style={[styles.bigCard, { marginTop: 25 }]} onPress={() => navigate('CashDay')} accessibilityLabel="Caja actual, abierta">
          <View style={styles.bigHead}>
            <Text style={styles.bigTitle}>Caja actual</Text>
            <StatusBadge label="Abierta" tone="green" style={styles.badge} />
          </View>
          <Text style={styles.bigDesc}>Fondo · cobros · retiros</Text>
        </Card>

        <Card style={[styles.bigCard, { marginTop: 16 }]} onPress={() => navigate('Transfers')} accessibilityLabel="Transferencias pendientes">
          <View style={styles.bigHead}>
            <Text style={styles.bigTitle}>Transferencias</Text>
            <StatusBadge
              label={pendingTransfers > 0 ? 'Pendiente' : 'Al día'}
              tone={pendingTransfers > 0 ? 'yellow' : 'green'}
              style={styles.badge}
            />
          </View>
          <Text style={styles.bigDesc}>Verificar movimientos</Text>
        </Card>

        <PrimaryButton label="Ver consolas" onPress={() => navigate('Consoles')} style={{ marginTop: 14 }} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  bigCard: {
    height: 103,
    paddingHorizontal: 13,
    paddingTop: 13,
  },
  bigHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  bigTitle: {
    fontFamily: fonts.montserratBold,
    fontSize: 15,
    color: colors.text,
    marginTop: 2,
  },
  badge: {
    minWidth: 87,
    height: 27,
  },
  bigDesc: {
    fontFamily: fonts.montserrat,
    fontSize: 12.5,
    color: colors.textSubtle,
    marginTop: 8,
  },
});
