import { Feather } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../components/Buttons';
import { Card } from '../../components/Card';
import { KeyValueRow } from '../../components/Fields';
import { ScreenContainer } from '../../components/ScreenContainer';
import { colors, fonts } from '../../constants/theme';
import { useNavigation, useRouteParams } from '../../navigation/NavigationContext';
import { useDemoStore } from '../../store/DemoStore';
import { money } from '../../utils/format';
import { minDeposit, overnightPaid, overnightSummary, overnightTotal } from '../../utils/overnight';

export function OvernightDetailScreen() {
  const { id } = useRouteParams('OvernightDetail');
  const { navigate } = useNavigation();
  const { overnights, consoles } = useDemoStore();
  const o = overnights.find((x) => x.id === id)!;

  const total = overnightTotal(o, consoles);
  const paid = overnightPaid(o);
  const balance = total - paid;
  const fullyPaid = balance <= 0;
  const onlyDeposit = !fullyPaid && paid >= minDeposit(total);

  return (
    <ScreenContainer title="Detalle de desvelada">
      <Card flat style={styles.head}>
        <Text style={styles.folio}>{o.folio} · Confirmada</Text>
        <Text style={styles.sub}>{overnightSummary(o, consoles)} · {o.date}</Text>
        <Text style={styles.total}>Importe total: {money(total)}</Text>
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.sectionTitle}>RESUMEN DE PAGOS</Text>
        <KeyValueRow label="Pagado" value={money(paid)} valueColor={colors.green} />
        <KeyValueRow label="Saldo restante" value={money(Math.max(0, balance))} valueColor={fullyPaid ? colors.green : colors.yellow} />
        <Text style={[styles.note, { color: fullyPaid ? colors.green : colors.yellow }]}>
          {fullyPaid
            ? 'Completamente pagada'
            : onlyDeposit
              ? `Anticipo registrado (${Math.round((paid / total) * 100)} %)`
              : 'Anticipo mínimo pendiente (30 %)'}
        </Text>
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.sectionTitle}>HISTORIAL</Text>
        {o.payments.map((p, i) => (
          <KeyValueRow key={i} label={p.concept} value={`${money(p.amount, 0)} · ${p.method}`} valueColor={colors.green} />
        ))}
        {!fullyPaid ? <KeyValueRow label="Pago restante" value="Aún pendiente" valueColor={colors.yellow} /> : null}
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.actionTitle}>Acción disponible</Text>
        {fullyPaid ? (
          <View style={styles.paidBox}>
            <Feather name="check" size={20} color={colors.green} />
            <Text style={styles.paidText}>Sin saldo pendiente</Text>
          </View>
        ) : (
          <PrimaryButton
  label="Solicitar pago restante"
  height={48}
  onPress={() => navigate('RegisterPayment', {
    origen: 'desvelada',
    overnightId: o.id,
  })}
/>
        )}
        <Text style={styles.foot}>Reprogramación: solo Dueño y según requisitos.</Text>
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  head: {
    paddingHorizontal: 10,
    paddingVertical: 12,
    gap: 6,
  },
  folio: {
    fontFamily: fonts.latoBold,
    fontSize: 16,
    color: colors.text,
  },
  sub: {
    fontFamily: fonts.lato,
    fontSize: 12,
    color: colors.textMuted,
  },
  total: {
    fontFamily: fonts.latoBold,
    fontSize: 15,
    color: colors.text,
  },
  section: {
    paddingHorizontal: 10,
    paddingVertical: 12,
    gap: 8,
  },
  sectionTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 13,
    color: colors.text,
    marginBottom: 2,
  },
  note: {
    fontFamily: fonts.latoBold,
    fontSize: 11,
    marginTop: 2,
  },
  actionTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 11.5,
    color: '#C9CCD2',
  },
  paidBox: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.green,
    backgroundColor: colors.greenBg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 10,
  },
  paidText: {
    fontFamily: fonts.latoBold,
    fontSize: 16,
    color: colors.green,
  },
  foot: {
    fontFamily: fonts.lato,
    fontSize: 11,
    color: colors.textMuted,
  },
});
