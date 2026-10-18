import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '../../../components/Card';
import { KeyValueRow } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { StatusBadge, StatusDot } from '../../../components/StatusBadge';
import { colors, fonts } from '../../../constants/theme';
import { mockStats } from '../../../data/mockData';
import { useDemoStore } from '../../../store/DemoStore';
import { money } from '../../../utils/format';

type Period = keyof typeof mockStats;
const PERIODS: Period[] = ['día', 'semana', 'mes', 'rango'];

export function StatsScreen() {
  const [period, setPeriod] = useState<Period>('día');
  const { consoles } = useDemoStore();
  // DEMO DATA: todos los indicadores salen de mockStats.
  const s = mockStats[period];

  const count = (st: string) => consoles.filter((c) => c.status === st).length;

  return (
    <ScreenContainer title="Estadísticas">
      <View style={styles.row}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>SESIONES</Text>
          <Text style={styles.statValue}>{s.sessions}</Text>
          <StatusDot label="Estado / lectura" tone="green" />
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>INGRESOS</Text>
          <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>
            {money(s.income, 0)}
          </Text>
          <StatusDot label="Estado / lectura" tone="yellow" />
        </View>
      </View>

      <Card style={styles.chartCard}>
        <Text style={styles.chartTitle}>ACTIVIDAD SEGÚN PERIODO</Text>
        <View style={styles.bars} accessibilityLabel={`Actividad por ${period}`}>
          {s.bars.map((v, i) => (
            <View key={i} style={styles.track}>
              <View style={[styles.fill, { height: `${Math.round(v * 100)}%` }]} />
            </View>
          ))}
        </View>
        <View style={styles.filters}>
          <Text style={styles.filterText}>Filtros: </Text>
          {PERIODS.map((p, i) => (
            <React.Fragment key={p}>
              <Pressable onPress={() => setPeriod(p)} hitSlop={8} accessibilityRole="button" accessibilityState={{ selected: p === period }}>
                <Text style={[styles.filterText, p === period && styles.filterActive]}>{p}</Text>
              </Pressable>
              {i < PERIODS.length - 1 ? <Text style={styles.filterText}> · </Text> : null}
            </React.Fragment>
          ))}
        </View>
      </Card>

      <Card style={styles.listCard}>
        <View style={styles.head}>
          <Text style={styles.headTitle}>Indicadores del periodo</Text>
          <StatusBadge label="Consulta" tone="green" style={{ minWidth: 87 }} />
        </View>
        <View style={{ gap: 6, marginTop: 12 }}>
          <KeyValueRow label="Ingresos totales" value={money(s.income)} valueColor={colors.green} />
          <KeyValueRow label="Sesiones normales" value={String(s.sessions)} />
          <KeyValueRow label="Ingresos de sesiones" value={money(s.normalIncome)} valueColor={colors.green} />
          <KeyValueRow label="Desveladas registradas" value={String(s.overnights)} />
          <KeyValueRow label="Ingresos de desveladas" value={money(s.overnightIncome)} valueColor={colors.green} />
        </View>
      </Card>

      <Card style={styles.listCard}>
        <View style={styles.head}>
          <Text style={styles.headTitle}>Estado actual de consolas</Text>
        </View>
        <View style={{ gap: 6, marginTop: 12 }}>
          <KeyValueRow label="Disponibles" value={String(count('Disponible'))} valueColor={colors.green} />
          <KeyValueRow label="Ocupadas" value={String(count('Ocupada'))} valueColor={colors.red} />
          <KeyValueRow label="Apartadas" value={String(count('Apartada'))} valueColor={colors.orange} />
        </View>
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 9,
  },
  stat: {
    flex: 1,
    height: 99,
    backgroundColor: colors.surface,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 13,
    paddingVertical: 12,
    justifyContent: 'space-between',
  },
  statLabel: {
    fontFamily: fonts.montserratBold,
    fontSize: 11,
    color: colors.textMuted,
  },
  statValue: {
    fontFamily: fonts.montserratBold,
    fontSize: 22,
    color: colors.text,
  },
  chartCard: {
    paddingTop: 14,
    paddingBottom: 18,
  },
  chartTitle: {
    fontFamily: fonts.montserratBold,
    fontSize: 11.5,
    color: colors.textMuted,
  },
  bars: {
    height: 112,
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
  },
  track: {
    flex: 1,
    borderRadius: 7,
    backgroundColor: colors.surfaceRow,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  fill: {
    borderRadius: 7,
    backgroundColor: colors.green,
  },
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 14,
  },
  filterText: {
    fontFamily: fonts.montserrat,
    fontSize: 11,
    color: colors.yellow,
  },
  filterActive: {
    fontFamily: fonts.montserratBold,
    textDecorationLine: 'underline',
  },
  listCard: {
    paddingTop: 13,
  },
  head: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headTitle: {
    fontFamily: fonts.montserratBold,
    fontSize: 14.5,
    color: colors.text,
  },
});
