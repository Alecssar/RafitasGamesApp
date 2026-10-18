import React, { useState } from 'react';
import { StyleSheet } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card, SectionLabel } from '../../../components/Card';
import { FormInput, SelectField } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import {
  EXTRA_CONTROL_PRICE,
  HOURLY_RATE,
  OVERNIGHT_PRICE_PER_PERSON,
  PROMOTIONS,
} from '../../../constants/business';
import { demoAction, notify } from '../../../utils/alerts';
import { money } from '../../../utils/format';

// Solo tarifas confirmadas del negocio.
const RATES = [
  { label: `Series S · hora (actual ${money(HOURLY_RATE['Series S'], 0)})`, value: 'S' },
  { label: `Series X · hora (actual ${money(HOURLY_RATE['Series X'], 0)})`, value: 'X' },
  ...PROMOTIONS.map((p) => ({ label: `Promoción ${p.type} · ${p.hours} h (actual ${money(p.price, 0)})`, value: `P${p.hours}` })),
  { label: `Desvelada Series S · persona (actual ${money(OVERNIGHT_PRICE_PER_PERSON['Series S'], 0)})`, value: 'DS' },
  { label: `Desvelada Series X · persona (actual ${money(OVERNIGHT_PRICE_PER_PERSON['Series X'], 0)})`, value: 'DX' },
];

export function RatesScreen() {
  const [rate, setRate] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [extra, setExtra] = useState('');

  const onSave = () => {
    if (!rate && !extra) return notify('Sin cambios', 'Selecciona una tarifa o captura el cargo extra.');
    if (rate && !Number(value)) return notify('Valor nuevo', 'Captura el importe aplicable.');
    // Los precios anteriores se preservan; el cambio aplica a operaciones futuras.
    demoAction('Tarifa guardada para operaciones futuras');
  };

  return (
    <ScreenContainer title="Tarifas y cargos">
      <Card style={styles.panel}>
        <SectionLabel>CAPTURA / CONFIGURACIÓN</SectionLabel>
        <SelectField label="Tarifa seleccionada" value={rate} placeholder="Series S / Series X" options={RATES} onChange={setRate} icon="none" />
        <FormInput label="Valor nuevo" value={value} onChangeText={setValue} placeholder="Importe aplicable" keyboardType="decimal-pad" />
        <FormInput
          label="Cargo extra"
          value={extra}
          onChangeText={setExtra}
          placeholder={`Actual ${money(EXTRA_CONTROL_PRICE, 0)} por control`}
          keyboardType="decimal-pad"
        />
      </Card>
      <PrimaryButton label="Guardar para operaciones futuras" onPress={onSave} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  panel: {
    minHeight: 278,
    paddingTop: 13,
  },
});
