import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '../../../components/Buttons';
import { Card } from '../../../components/Card';
import { KeyValueRow } from '../../../components/Fields';
import { MoneyStat } from '../../../components/MoneyStat';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { mockArticleCounts, mockCashDay } from '../../../data/mockData';
import { useNavigation } from '../../../navigation/NavigationContext';
import { demoAction } from '../../../utils/alerts';
import { money } from '../../../utils/format';

export function CashDayScreen() {
  const { navigate } = useNavigation();

  // Todas las cantidades vienen de mockData (DEMO DATA).
  const withdrawn = mockCashDay.withdrawals.reduce((a, b) => a + b, 0);
  const expected = mockCashDay.initialFund + mockCashDay.cashCollected - withdrawn;

  return (
    <ScreenContainer title="Jornada / Caja" titleFont="lato">
      <View style={styles.grid}>
        <View style={styles.row}>
          <MoneyStat label="Efectivo esperado" value={money(expected)} note={{ label: 'Disponible en caja', tone: 'green' }} />
          <MoneyStat label="Transferencias" value={money(mockCashDay.transfers)} note={{ label: 'Registro separado', tone: 'yellow' }} />
        </View>
        <View style={styles.row}>
          <MoneyStat label="Total retirado" value={money(withdrawn)} note={{ label: 'Retiros válidos', tone: 'orange' }} />
          <MoneyStat label="N.º de retiros" value={String(mockCashDay.withdrawals.length)} note={{ label: 'Movimientos', tone: 'red' }} />
        </View>
      </View>

      <Card flat style={styles.section}>
        <Text style={styles.sectionTitle}>Resumen de la jornada</Text>
        <View style={styles.rows}>
          <KeyValueRow label="Fondo inicial" value={money(mockCashDay.initialFund)} />
          <KeyValueRow label="Cobros en efectivo" value={money(mockCashDay.cashCollected)} valueColor={colors.green} />
          <KeyValueRow label="Retiros acumulados" value={money(-withdrawn)} valueColor={colors.orange} />
        </View>
      </Card>

      <Pressable
        onPress={() => navigate('OpenDay')}
        accessibilityRole="button"
        accessibilityLabel="Conteo inicial registrado. Ver registro de apertura"
        style={({ pressed }) => [styles.countCard, pressed && { backgroundColor: '#1C1D22' }]}
      >
        <View style={styles.countHead}>
          <Text style={styles.countTitle}>Conteo inicial</Text>
          <Text style={styles.countState}>Registrado</Text>
        </View>
        <Text style={styles.countMuted}>Capturado al abrir la jornada · Solo lectura</Text>
        <Text style={styles.countItems}>{mockArticleCounts.map((a) => a.name).join(' · ')}</Text>
        <Text style={styles.countHint}>Detalle disponible desde el registro de apertura</Text>
      </Pressable>

      <Card flat style={styles.section}>
        <Text style={[styles.sectionTitle, { color: '#C9CCD2', fontFamily: fonts.latoBold }]}>Acciones disponible de la jornada</Text>
        <View style={{ gap: 10, marginTop: 8 }}>
          <PrimaryButton label="Preparar precorte" onPress={() => navigate('PreCut')} />
          <SecondaryButton label="Registrar retiro (según corresponda)" onPress={() => demoAction('Registrar retiro')} />
        </View>
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 10,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  section: {
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  sectionTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 12.5,
    color: colors.text,
  },
  rows: {
    gap: 6,
    marginTop: 8,
  },
  countCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginHorizontal: 4,
    gap: 7,
  },
  countHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  countTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 12.5,
    color: colors.green,
  },
  countState: {
    fontFamily: fonts.lato,
    fontSize: 11.5,
    color: colors.green,
  },
  countMuted: {
    fontFamily: fonts.lato,
    fontSize: 11,
    color: colors.textMuted,
  },
  countItems: {
    fontFamily: fonts.lato,
    fontSize: 11.5,
    color: colors.text,
  },
  countHint: {
    fontFamily: fonts.lato,
    fontSize: 10,
    color: colors.yellow,
  },
});
