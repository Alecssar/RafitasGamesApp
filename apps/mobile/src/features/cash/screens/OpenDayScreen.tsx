import React, { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card } from '../../../components/Card';
import { Stepper } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { mockArticleCounts, mockCashDay } from '../../../data/mockData';
import { useNavigation } from '../../../navigation/NavigationContext';
import { notify } from '../../../utils/alerts';

export function OpenDayScreen() {
  const { goBack } = useNavigation();
  const [fund, setFund] = useState(mockCashDay.initialFund.toFixed(2));
  const [counts, setCounts] = useState(mockArticleCounts.map((a) => a.system));
  const units = counts.reduce((a, b) => a + b, 0);

  const onConfirm = () => {
    const value = Number(fund.replace(/[^0-9.]/g, ''));
    if (!value) return notify('Fondo inicial', 'El fondo inicial es obligatorio.');
    notify('Jornada abierta', 'Fondo y conteo inicial registrados. La fecha y hora se guardan automáticamente.', goBack);
  };

  return (
    <ScreenContainer title="Abrir jornada">
      <Card flat style={styles.section}>
        <Text style={styles.stepTitle}>1 · FONDO INICIAL</Text>
        <View style={styles.fundRow}>
          <Text style={styles.fund}>$</Text>
          <TextInput
            value={fund}
            onChangeText={setFund}
            keyboardType="decimal-pad"
            style={[styles.fund, styles.fundInput]}
            accessibilityLabel="Fondo inicial"
            selectTextOnFocus
          />
        </View>
        <Text style={styles.green}>Captura obligatoria · Fecha/hora automáticas</Text>
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.blockTitle}>2 · CONTEO INICIAL DE ARTÍCULOS</Text>
        <Text style={styles.muted}>Tipos existentes en el catálogo · cantidades físicas</Text>
        <View style={{ gap: 6, marginTop: 4, marginBottom: 18 }}>
          {mockArticleCounts.map((a, i) => (
            <View key={a.name} style={styles.itemRow}>
              <Text style={styles.itemName}>{a.name}</Text>
              <Stepper
                value={counts[i]}
                min={0}
                max={99}
                label={a.name}
                onChange={(v) => setCounts((list) => list.map((x, j) => (j === i ? v : x)))}
              />
            </View>
          ))}
        </View>
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.readyTitle}>● CONTEO INICIAL PREPARADO</Text>
        <Text style={styles.readyText}>
          {counts.length} tipos de artículo · {units} unidades registradas
        </Text>
        <Text style={styles.muted}>Se guarda junto con el fondo al abrir la jornada.</Text>
      </Card>

      <PrimaryButton label="Confirmar apertura de jornada" onPress={onConfirm} labelStyle={styles.cta} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 5,
  },
  stepTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 12,
    color: '#C9CCD2',
  },
  fundRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fund: {
    fontFamily: fonts.lato,
    fontSize: 26,
    color: colors.text,
  },
  fundInput: {
    flex: 1,
    paddingVertical: 2,
    paddingHorizontal: 0,
  },
  green: {
    fontFamily: fonts.lato,
    fontSize: 10.5,
    color: colors.green,
  },
  blockTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 13,
    color: colors.text,
  },
  muted: {
    fontFamily: fonts.lato,
    fontSize: 10.5,
    color: colors.textMuted,
  },
  itemRow: {
    minHeight: 46,
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 8,
    paddingRight: 34,
  },
  itemName: {
    fontFamily: fonts.latoBold,
    fontSize: 12,
    color: colors.text,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  readyTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 12,
    color: colors.green,
  },
  readyText: {
    fontFamily: fonts.latoBold,
    fontSize: 12,
    color: colors.text,
  },
  cta: {
    fontFamily: fonts.latoBold,
    fontSize: 14,
  },
});
