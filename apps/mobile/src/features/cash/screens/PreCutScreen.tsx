import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card } from '../../../components/Card';
import { Stepper } from '../../../components/Fields';
import { MoneyStat } from '../../../components/MoneyStat';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { mockArticleCounts, mockCashDay } from '../../../data/mockData';
import { useNavigation } from '../../../navigation/NavigationContext';
import { money } from '../../../utils/format';

// DEMO DATA: valores iniciales de captura para la presentación.
const DEMO_COUNTED = 1300;
const DEMO_PHYSICAL = [9, 6, 24, 4];

export function PreCutScreen() {
  const { navigate } = useNavigation();
  const withdrawn = mockCashDay.withdrawals.reduce((a, b) => a + b, 0);
  const expected = mockCashDay.initialFund + mockCashDay.cashCollected - withdrawn;

  const [countedText, setCountedText] = useState(String(DEMO_COUNTED));
  const [physical, setPhysical] = useState(DEMO_PHYSICAL);
  const counted = Number(countedText.replace(/[^0-9.]/g, '')) || 0;
  const diff = counted - expected;

  const missing = mockArticleCounts
    .map((a, i) => ({ name: a.name, delta: physical[i] - a.system }))
    .filter((x) => x.delta !== 0);

  const cashSummary = diff === 0 ? 'cuadra' : diff < 0 ? `faltante ${money(-diff, 0)}` : `sobrante ${money(diff, 0)}`;
  const equipSummary =
    missing.length === 0
      ? 'completo'
      : missing.map((m) => `${Math.abs(m.delta)} ${m.name.toLowerCase().replace(/es$|s$/, '')}`).join(', ');

  return (
    <ScreenContainer title="Precorte" subtitle="Preparación y conteo final · Dueño">
      <Card flat style={styles.section}>
        <Text style={styles.blockTitle}>PREPARACIÓN DEL PRECORTE</Text>
        <Text style={styles.yellow}>Jornada abierta · Dueño / operación autorizada</Text>
      </Card>

      <View style={styles.row}>
        <MoneyStat compact label="Esperado" value={money(expected, 0)} note={{ label: 'Separado', tone: 'green', dot: true }} />
        <MoneyStat compact label="Transfer." value={money(mockCashDay.transfers, 0)} note={{ label: 'Separado', tone: 'yellow', dot: true }} />
        <MoneyStat compact label="Retiros" value={money(withdrawn, 0)} note={{ label: 'Separado', tone: 'orange', dot: true }} />
      </View>

      <Card flat style={[styles.section, styles.countedRow]}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={styles.mutedTitle}>EFECTIVO FÍSICO CONTADO</Text>
          <Text style={styles.small}>Importe que se cuenta en caja</Text>
        </View>
        <View style={styles.countedBox}>
          <Text style={styles.countedText}>$</Text>
          <TextInput
            value={countedText}
            onChangeText={setCountedText}
            keyboardType="decimal-pad"
            style={[styles.countedText, styles.countedInput]}
            accessibilityLabel="Efectivo físico contado"
            selectTextOnFocus
          />
        </View>
      </Card>

      <View style={[styles.diff, diff === 0 ? styles.diffOk : diff < 0 ? styles.diffBad : styles.diffWarn]}>
        <Text style={styles.diffLabel}>Diferencia en caja</Text>
        <Text style={[styles.diffValue, { color: diff === 0 ? colors.green : diff < 0 ? colors.red : colors.yellow }]}>
          {diff > 0 ? '+' : ''}
          {money(diff)}
        </Text>
      </View>

      <Card flat style={styles.section}>
        <Text style={styles.blockTitle}>CONTEO FINAL DE EQUIPO · CAPTURA</Text>
        <View style={styles.tableHead}>
          <Text style={[styles.th, { flex: 1.4 }]}>Artículo</Text>
          <Text style={[styles.th, { flex: 0.8 }]}>Sistema</Text>
          <Text style={[styles.th, { flex: 1.3 }]}>Físico</Text>
        </View>
        {mockArticleCounts.map((a, i) => {
          const ok = physical[i] === a.system;
          return (
            <View key={a.name} style={styles.tr}>
              <Text style={[styles.td, { flex: 1.4 }]}>{a.name}</Text>
              <Text style={[styles.tdNum, { flex: 0.8 }]}>{a.system}</Text>
              <View style={{ flex: 1.3 }}>
                <View style={[styles.physBox, { backgroundColor: ok ? colors.background : colors.redBg }]}>
                  <Stepper
                    variant="inline"
                    value={physical[i]}
                    min={0}
                    max={99}
                    color={ok ? colors.green : colors.red}
                    label={a.name}
                    onChange={(v) => setPhysical((list) => list.map((x, j) => (j === i ? v : x)))}
                  />
                </View>
              </View>
            </View>
          );
        })}
      </Card>

      <View style={styles.summary}>
        <Text style={styles.summaryTitle}>RESUMEN AUTOMÁTICO</Text>
        <Text style={styles.summaryText}>
          Efectivo: {cashSummary} · Equipo: {equipSummary}
        </Text>
        <Text style={styles.small2}>Transferencias no forman parte del efectivo</Text>
      </View>

      <PrimaryButton
        label="Generar precorte → Revisión / cierre"
        onPress={() => navigate('CutReview', { counted, physical })}
        labelStyle={{ fontFamily: fonts.latoBold, fontSize: 14 }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 10,
    paddingVertical: 11,
    gap: 4,
  },
  blockTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 13,
    color: colors.text,
  },
  yellow: {
    fontFamily: fonts.lato,
    fontSize: 11,
    color: colors.yellow,
  },
  row: {
    flexDirection: 'row',
    gap: 6,
  },
  countedRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mutedTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 11,
    color: '#C9CCD2',
  },
  small: {
    fontFamily: fonts.lato,
    fontSize: 11,
    color: colors.text,
  },
  countedBox: {
    width: 114,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  countedText: {
    fontFamily: fonts.lato,
    fontSize: 18,
    color: colors.text,
  },
  countedInput: {
    flex: 1,
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  diff: {
    minHeight: 50,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 10,
  },
  diffOk: { backgroundColor: colors.greenBg },
  diffBad: { backgroundColor: colors.redBg },
  diffWarn: { backgroundColor: colors.yellowBg },
  diffLabel: {
    flex: 1,
    fontFamily: fonts.latoBold,
    fontSize: 12,
    color: colors.text,
  },
  diffValue: {
    flex: 1,
    fontFamily: fonts.latoBold,
    fontSize: 19,
  },
  tableHead: {
    flexDirection: 'row',
    marginTop: 4,
    marginBottom: 2,
  },
  th: {
    fontFamily: fonts.latoBold,
    fontSize: 10,
    color: colors.textMuted,
  },
  tr: {
    minHeight: 36,
    borderRadius: 6,
    backgroundColor: colors.surfaceRow,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5,
    marginTop: 3,
  },
  td: {
    fontFamily: fonts.latoBold,
    fontSize: 11.5,
    color: colors.text,
  },
  tdNum: {
    fontFamily: fonts.lato,
    fontSize: 13,
    color: colors.textMuted,
  },
  physBox: {
    height: 24,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summary: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.yellow,
    backgroundColor: '#3A2E1A',
    paddingHorizontal: 10,
    paddingVertical: 9,
    gap: 4,
  },
  summaryTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 11,
    color: colors.yellow,
  },
  summaryText: {
    fontFamily: fonts.latoBold,
    fontSize: 12,
    color: colors.text,
  },
  small2: {
    fontFamily: fonts.lato,
    fontSize: 11,
    color: colors.textMuted,
  },
});
