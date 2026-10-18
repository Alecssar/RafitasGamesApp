import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card } from '../../../components/Card';
import { KeyValueRow } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { mockArticleCounts, mockCashDay } from '../../../data/mockData';
import { useNavigation, useRouteParams } from '../../../navigation/NavigationContext';
import { useDemoStore } from '../../../store/DemoStore';
import { confirmAction } from '../../../utils/alerts';
import { money } from '../../../utils/format';

export function CutReviewScreen() {
  const { counted, physical } = useRouteParams('CutReview');
  const { popThenNavigate } = useNavigation();
  const { addCashCut } = useDemoStore();

  const withdrawn = mockCashDay.withdrawals.reduce((a, b) => a + b, 0);
  const expected = mockCashDay.initialFund + mockCashDay.cashCollected - withdrawn;
  const diff = counted - expected;

  // El cierre oficial corresponde únicamente al Dueño.
  const onClose = () =>
    confirmAction('Confirmar cierre oficial', 'Se registrará el corte de la jornada. Esta acción es exclusiva del Dueño.', 'Cerrar jornada', () => {
      addCashCut({
        period: 'Jornada de hoy',
        initialFund: mockCashDay.initialFund,
        cashCollected: mockCashDay.cashCollected,
        transfers: mockCashDay.transfers,
        withdrawals: withdrawn,
        difference: diff,
      });
      popThenNavigate(2, 'CutHistory');
    });

  return (
    <ScreenContainer title="Revisión precorte / Cierre oficial">
      <View style={{ marginTop: -18, gap: 10 }}>
        <Card flat style={styles.section}>
          <Text style={styles.blockTitle}>PRECORTE · REVISIÓN DEL DUEÑO</Text>
          <Text style={styles.muted}>Resumen generado · Solo lectura</Text>
        </Card>

        <Card flat style={styles.section}>
          <Text style={styles.blockTitle}>BALANCE DE EFECTIVO</Text>
          <KeyValueRow label="Efectivo esperado" value={money(expected)} valueColor={colors.green} />
          <KeyValueRow label="Efectivo contado" value={money(counted)} />
          <KeyValueRow
            label="Diferencia"
            value={`${diff > 0 ? '+' : ''}${money(diff)}`}
            valueColor={diff === 0 ? colors.green : diff < 0 ? colors.red : colors.yellow}
          />
          <KeyValueRow label="Transferencias" value={money(mockCashDay.transfers)} valueColor={colors.yellow} />
          <KeyValueRow label="Retiros" value={money(withdrawn)} valueColor={colors.orange} />
        </Card>

        <Card flat style={styles.section}>
          <Text style={styles.blockTitle}>CONTEO FINAL · REGISTRADO</Text>
          {mockArticleCounts.map((a, i) => (
            <KeyValueRow
              key={a.name}
              label={a.name}
              value={`${a.system} sistema · ${physical[i]} físico`}
              valueColor={physical[i] === a.system ? colors.green : colors.yellow}
            />
          ))}
          <Text style={styles.muted}>Revisar diferencias sin recapturar conteo.</Text>
        </Card>

        <View style={styles.owner}>
          <Text style={styles.ownerTitle}>CIERRE OFICIAL · SOLO DUEÑO</Text>
          <Text style={styles.ownerText}>La revisión no realiza el cierre automáticamente.</Text>
        </View>

        <PrimaryButton label="Confirmar cierre oficial" onPress={onClose} labelStyle={{ fontFamily: fonts.latoBold, fontSize: 14 }} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 10,
    paddingVertical: 11,
    gap: 6,
  },
  blockTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 13,
    color: colors.text,
  },
  muted: {
    fontFamily: fonts.lato,
    fontSize: 11.5,
    color: colors.textMuted,
  },
  owner: {
    minHeight: 68,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.yellow,
    backgroundColor: '#3A2E1A',
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 4,
  },
  ownerTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 13,
    color: colors.yellow,
  },
  ownerText: {
    fontFamily: fonts.lato,
    fontSize: 11,
    color: colors.text,
  },
});
