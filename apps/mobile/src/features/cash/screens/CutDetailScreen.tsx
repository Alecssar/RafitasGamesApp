import React from 'react';
import { StyleSheet } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card, SectionLabel } from '../../../components/Card';
import { InfoField } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors } from '../../../constants/theme';
import { useNavigation, useRouteParams } from '../../../navigation/NavigationContext';
import { useDemoStore } from '../../../store/DemoStore';
import { money } from '../../../utils/format';

export function CutDetailScreen() {
  const { id } = useRouteParams('CutDetail');
  const { goBack } = useNavigation();
  const { cashCuts } = useDemoStore();
  const c = cashCuts.find((x) => x.id === id)!;

  return (
    <ScreenContainer title="Detalle de corte">
      <Card style={styles.panel}>
        <SectionLabel>INFORMACIÓN REGISTRADA · SOLO LECTURA</SectionLabel>
        <InfoField label="Jornada" value={`${c.id} · ${c.period}`} />
        <InfoField label="Fondo inicial" value={money(c.initialFund)} />
        <InfoField label="Cobros" value={`${money(c.cashCollected)} en efectivo`} />
        <InfoField label="Transferencias" value={`${money(c.transfers)} · separadas de efectivo`} />
        <InfoField
          label="Diferencia"
          value={`${c.difference > 0 ? '+' : ''}${money(c.difference)}`}
          valueColor={c.difference === 0 ? colors.text : c.difference < 0 ? colors.red : colors.yellow}
        />
        <InfoField label="Estado" value="Cerrada" valueColor={colors.green} />
      </Card>
      <PrimaryButton label="Volver al historial" onPress={goBack} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  panel: {
    minHeight: 380,
    paddingTop: 13,
  },
});
