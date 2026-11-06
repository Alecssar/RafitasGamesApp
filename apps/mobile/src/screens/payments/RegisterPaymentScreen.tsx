import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from '../../components/Buttons';
import { Card } from '../../components/Card';
import { ScreenContainer } from '../../components/ScreenContainer';
import { colors, fonts } from '../../constants/theme';
import { useNavigation, useRouteParams } from '../../navigation/NavigationContext';
import { useDemoStore } from '../../store/DemoStore';
import type { Overnight } from '../../types';
import { notify } from '../../utils/alerts';
import { money } from '../../utils/format';
import { minDeposit, overnightPaid, overnightSummary, overnightTotal } from '../../utils/overnight';

type Method = 'Efectivo' | 'Transferencia';

/**
 * M-07 · Registrar pago de desvelada. La variante se decide sola:
 *  A) Pago total · sin anticipo   → no hay pagos y el monto cubre el total
 *  B) Anticipo inicial · 30 % mín → no hay pagos y el monto es parcial
 *  C) Pago restante                → ya existe un anticipo
 */
export function RegisterPaymentScreen() {
  const params = useRouteParams('RegisterPayment');

const overnightId = params?.origen === 'desvelada'
  ? params.overnightId
  : undefined;

const draft = params?.origen === 'desvelada'
  ? params.draft
  : undefined;
  const { goBack, popThenNavigate } = useNavigation();
  const { overnights, consoles, addOvernightPayment, createOvernight, addTransfer } = useDemoStore();

  const existing = overnightId ? overnights.find((o) => o.id === overnightId) : undefined;
  const base: Omit<Overnight, 'id' | 'folio'> = existing ?? draft!;

  const total = overnightTotal(base, consoles);
  const paid = overnightPaid(base);
  const balance = total - paid;
  const deposit = minDeposit(total);

  const [amountText, setAmountText] = useState(String(paid > 0 ? balance : draft ? deposit : balance));
  const [method, setMethod] = useState<Method>('Efectivo');
  const amount = Number(amountText.replace(/[^0-9.]/g, '')) || 0;
  const after = balance - amount;

  const variant: 'A' | 'B' | 'C' = paid > 0 ? 'C' : amount >= total ? 'A' : 'B';
  const banner = {
    A: { label: 'PAGO TOTAL · SIN ANTICIPO', tone: 'red' as const },
    B: { label: 'ANTICIPO INICIAL · 30 % MÍNIMO', tone: 'yellow' as const },
    C: { label: 'PAGO RESTANTE · ANTICIPO EXISTENTE', tone: 'red' as const },
  }[variant];
  const cta = { A: 'Registrar pago completo', B: 'Registrar anticipo', C: 'Registrar pago restante' }[variant];
  const note = {
    A: 'Cobro completo en un solo movimiento',
    B: `Anticipo mínimo ${money(deposit, 0)} (30 % del total)`,
    C: `Anticipo registrado: ${money(paid, 0)} · Solo lectura`,
  }[variant];
  const result = {
    A: 'La desvelada quedará completamente pagada',
    B: 'La desvelada quedará con saldo pendiente',
    C: `Pago previo: ${money(paid, 0)} · Pago nuevo: ${money(amount, 0)}`,
  }[variant];

  const folio = existing ? existing.folio : 'nueva';
  const typeLabel = overnightSummary(base, consoles, false);

  const onRegister = () => {
    if (amount <= 0) return notify('Monto inválido', 'Captura el monto recibido.');
    if (amount > balance) return notify('Monto mayor al saldo', `El saldo es de ${money(balance)}.`);
    if (variant === 'B' && amount < deposit) {
      return notify('Anticipo insuficiente', `El anticipo mínimo es ${money(deposit)} (30 % del total).`);
    }
    const payment = {
      concept: variant === 'A' ? 'Pago completo' : variant === 'B' ? 'Anticipo' : 'Pago restante',
      amount,
      method,
    };
    let id = existing?.id;
    if (existing) addOvernightPayment(existing.id, payment);
    else id = createOvernight({ ...base, payments: [payment] });
    if (method === 'Transferencia') addTransfer(`Pago de desvelada · ${folio}`, amount);

    const msg =
      method === 'Transferencia'
        ? 'Transferencia registrada como pendiente de verificación del Dueño.'
        : 'Pago en efectivo registrado.';
    notify('Pago registrado', msg, () => {
      // Desde "Nueva desvelada" se cierran captura + pago; desde el detalle solo el pago.
      if (existing) goBack();
      else popThenNavigate(2, 'OvernightDetail', { id: id! });
    });
  };

  const bannerColors = banner.tone === 'red' ? { bg: colors.redBg, fg: colors.red } : { bg: colors.yellowBg, fg: colors.yellow };
  const settled = after <= 0;

  return (
    <ScreenContainer title="Registrar pago">
      <View style={[styles.banner, { backgroundColor: bannerColors.bg }]}>
        <Text style={[styles.bannerLabel, { color: bannerColors.fg }]}>{banner.label}</Text>
        <Text style={styles.bannerText}>
          Desvelada {folio === 'nueva' ? '' : `${folio} · `}
          {typeLabel}
        </Text>
      </View>

      <Card flat style={styles.section}>
        <Text style={styles.sectionTitle}>Resumen de desvelada</Text>
        <View style={styles.row}>
          <Mini label="Total" value={money(total, 0)} />
          <Mini label="Pagado" value={money(paid, 0)} color={colors.green} />
          <Mini label="Saldo" value={money(balance, 0)} color={colors.yellow} />
        </View>
        <Text style={[styles.note, variant === 'B' && { color: colors.yellow }]}>{note}</Text>
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.sectionTitle}>Registrar un movimiento</Text>
        <View style={styles.amountBox}>
          <Text style={styles.amountLabel}>Monto recibido</Text>
          <View style={styles.amountRow}>
            <Text style={styles.amountValue}>$</Text>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="decimal-pad"
              style={[styles.amountValue, styles.amountInput]}
              accessibilityLabel="Monto recibido"
              selectTextOnFocus
            />
          </View>
        </View>
        <Text style={styles.methodLabel}>Método de pago - Elegir uno</Text>
        <View style={styles.row}>
          {(['Efectivo', 'Transferencia'] as Method[]).map((m) => {
            const active = m === method;
            return (
              <Pressable
                key={m}
                onPress={() => setMethod(m)}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                style={[styles.method, active && styles.methodActive]}
              >
                <Text style={[styles.methodText, active && { color: colors.red }]}>{m}</Text>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.warn}>Transferencia: verificación exclusiva del Dueño</Text>
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.resultTitle}>Resultado estimado</Text>
        <View style={[styles.resultBox, settled ? styles.resultOk : styles.resultPending]}>
          <Text style={[styles.resultLabel, { color: settled ? colors.green : colors.yellow }]}>Saldo posterior</Text>
          <Text style={[styles.resultValue, { color: settled ? colors.green : colors.yellow }]}>{money(Math.max(0, after))}</Text>
        </View>
        <Text style={styles.resultText}>{result}</Text>
      </Card>

      <PrimaryButton label={cta} height={44} onPress={onRegister} labelStyle={{ fontFamily: fonts.latoBold, fontSize: 14 }} />
      <Text style={styles.foot}>Origen vinculado automáticamente · No editar consola ni tarifa.</Text>
    </ScreenContainer>
  );
}

function Mini({ label, value, color = colors.text }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.mini}>
      <Text style={styles.miniLabel}>{label}</Text>
      <Text style={[styles.miniValue, { color }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 3,
    marginTop: -12,
  },
  bannerLabel: {
    fontFamily: fonts.latoBold,
    fontSize: 10.5,
  },
  bannerText: {
    fontFamily: fonts.latoBold,
    fontSize: 12.5,
    color: colors.text,
  },
  section: {
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 11,
    gap: 8,
    marginTop: -2,
  },
  sectionTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 12.5,
    color: colors.text,
  },
  row: {
    flexDirection: 'row',
    gap: 7,
  },
  mini: {
    flex: 1,
    height: 70,
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingTop: 8,
    gap: 6,
  },
  miniLabel: {
    fontFamily: fonts.latoBold,
    fontSize: 10,
    color: '#C9CCD2',
  },
  miniValue: {
    fontFamily: fonts.lato,
    fontSize: 20,
  },
  note: {
    fontFamily: fonts.lato,
    fontSize: 10.5,
    color: colors.textMuted,
  },
  amountBox: {
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingTop: 7,
    paddingBottom: 4,
  },
  amountLabel: {
    fontFamily: fonts.latoBold,
    fontSize: 10,
    color: '#C9CCD2',
  },
  amountRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  amountValue: {
    fontFamily: fonts.lato,
    fontSize: 20,
    color: colors.text,
  },
  amountInput: {
    flex: 1,
    paddingVertical: 2,
    paddingHorizontal: 0,
  },
  methodLabel: {
    fontFamily: fonts.latoBold,
    fontSize: 10,
    color: '#C9CCD2',
  },
  method: {
    flex: 1,
    height: 38,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.surfaceAlt,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
    paddingHorizontal: 10,
  },
  methodActive: {
    borderColor: colors.red,
    backgroundColor: colors.redBg,
  },
  methodText: {
    fontFamily: fonts.lato,
    fontSize: 12.5,
    color: colors.text,
  },
  warn: {
    fontFamily: fonts.lato,
    fontSize: 10,
    color: colors.yellow,
  },
  resultTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 11,
    color: '#C9CCD2',
  },
  resultBox: {
    height: 46,
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  resultOk: {
    borderColor: colors.green,
    backgroundColor: '#12301F',
  },
  resultPending: {
    borderColor: colors.yellow,
    backgroundColor: colors.yellowBg,
  },
  resultLabel: {
    flex: 1,
    fontFamily: fonts.lato,
    fontSize: 12,
  },
  resultValue: {
    flex: 1.3,
    fontFamily: fonts.latoBold,
    fontSize: 19,
  },
  resultText: {
    fontFamily: fonts.lato,
    fontSize: 11,
    color: colors.text,
  },
  foot: {
    fontFamily: fonts.lato,
    fontSize: 10,
    color: colors.textMuted,
    marginTop: -4,
  },
});