import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { ListCard } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { useDemoStore } from '../../../store/DemoStore';
import { confirmAction, notify } from '../../../utils/alerts';
import { money } from '../../../utils/format';

export function TransfersScreen() {
  const { transfers, verifyTransfer } = useDemoStore();
  const [selected, setSelected] = useState<string | null>(null);

  const onVerify = () => {
    const target = transfers.find((t) => t.id === selected) ?? transfers.find((t) => t.status === 'Pendiente');
    if (!target || target.status !== 'Pendiente') {
      notify('Sin pendientes', 'Selecciona una transferencia pendiente para verificarla.');
      return;
    }
    confirmAction(
      'Verificar transferencia',
      `${target.id} · ${money(target.amount)}\nConfirma que el movimiento aparece en la cuenta.`,
      'Verificar',
      () => {
        verifyTransfer(target.id);
        setSelected(null);
      },
    );
  };

  return (
    <ScreenContainer title="Pagos / Transferencias">
      {transfers.map((t) => (
        <ListCard
          key={t.id}
          title={t.id}
          description={`${t.description} · ${money(t.amount, 0)}`}
          badge={{ label: t.status, tone: t.status === 'Pendiente' ? 'yellow' : 'green' }}
          selected={selected === t.id}
          onPress={() => setSelected((s) => (s === t.id ? null : t.id))}
        />
      ))}
      <PrimaryButton label="Verificar transferencia" onPress={onVerify} />
      <Text style={styles.note}>Toca una transferencia para seleccionarla. Sin comprobantes por imagen o archivo.</Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  note: {
    fontFamily: fonts.montserrat,
    fontSize: 11,
    color: colors.textSubtle,
  },
});
