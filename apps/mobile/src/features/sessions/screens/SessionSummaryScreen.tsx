import React, { useState } from 'react';
import { StyleSheet } from 'react-native';

import { PrimaryButton, SecondaryButton } from '../../../components/Buttons';
import { Card, SectionLabel } from '../../../components/Card';
import { InfoField, OptionSheet } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { EXTRA_CONTROL_PRICE, HOURLY_RATE } from '../../../constants/business';
import { colors } from '../../../constants/theme';
import { useNavigation, useRouteParams } from '../../../navigation/NavigationContext';
import { useDemoStore } from '../../../store/DemoStore';
import { notify } from '../../../utils/alerts';
import { money, pad2 } from '../../../utils/format';
import { extraControls, extraControlsCost, modeLabel, sessionOptions } from '../../../utils/pricing';

type Method = 'Efectivo' | 'Transferencia';

export function SessionSummaryScreen() {
  const { consoleId, mode, optionIndex, controls } = useRouteParams('SessionSummary');
  const { goBack, replace } = useNavigation();
  const { consoles, startSession, addTransfer } = useDemoStore();
  const [picking, setPicking] = useState(false);

  const item = consoles.find((c) => c.id === consoleId)!;
  const option = sessionOptions(item.type, mode)[optionIndex];
  const extras = extraControls(controls);
  const total = option.price !== null ? option.price + extraControlsCost(controls) : null;
  const label = modeLabel(mode, option);

  const register = (method: Method) => {
    setPicking(false);
    startSession({
      consoleId,
      mode,
      contractedSec: option.hours !== null ? option.hours * 3600 : null,
      controls,
      label,
    });
    if (method === 'Transferencia' && total !== null) {
      addTransfer(`Pago de sesión · Consola ${pad2(consoleId)}`, total);
    }
    replace('SessionActive', { consoleId });
    notify(
      'Pago registrado',
      method === 'Transferencia'
        ? 'La transferencia queda pendiente de verificación por el Dueño. La sesión inicia normalmente.'
        : 'Pago en efectivo registrado. La sesión inició.',
    );
  };

  return (
    <ScreenContainer title="Resumen de sesión">
      <Card style={styles.panel}>
        <SectionLabel>INFORMACIÓN REGISTRADA · SOLO LECTURA</SectionLabel>
        <InfoField label="Consola" value={`${pad2(item.id)} · ${item.type}`} />
        <InfoField label="Modalidad" value={label} />
        <InfoField label="Controles" value={`${Math.min(controls, 2)} incluidos · ${extras} extra`} />
        <InfoField
          label="Precio aplicado"
          value={
            total !== null
              ? money(total)
              : `${money(HOURLY_RATE[item.type])} por hora${extras ? ` + ${money(extras * EXTRA_CONTROL_PRICE)}` : ''}`
          }
          valueColor={colors.green}
        />
        <InfoField
          label="Pago"
          value={mode === 'Abierto' ? 'Según tiempo consumido' : 'Previo requerido'}
          valueColor={colors.yellow}
        />
      </Card>

      <PrimaryButton label="Editar configuración" onPress={goBack} style={{ marginTop: 0 }} />
      <SecondaryButton label="Registrar pago" onPress={() => setPicking(true)} />

      <OptionSheet<Method>
        visible={picking}
        title="Método de pago"
        value={null}
        options={[
          { label: 'Efectivo', value: 'Efectivo' },
          { label: 'Transferencia', value: 'Transferencia', hint: 'Queda pendiente hasta que el Dueño la verifique' },
        ]}
        onClose={() => setPicking(false)}
        onSelect={register}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  panel: {
    minHeight: 328,
    paddingTop: 13,
    marginBottom: 0,
  },
});
