import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card, SectionLabel } from '../../../components/Card';
import { FormInput, SelectField } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { TOLERANCE_MINUTES } from '../../../constants/business';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation } from '../../../navigation/NavigationContext';
import { useDemoStore } from '../../../store/DemoStore';
import { notify } from '../../../utils/alerts';
import { pad2 } from '../../../utils/format';

// Apartado normal: mismo día, sin anticipo, tolerancia de 10 minutos.
const HOURS = ['12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '18:30', '19:00', '20:00', '21:00'];

export function NewReservationScreen() {
  const { goBack } = useNavigation();
  const { consoles, addReservation } = useDemoStore();
  const [client, setClient] = useState('');
  const [phone, setPhone] = useState('');
  const [consoleId, setConsoleId] = useState<number | null>(null);
  const [time, setTime] = useState<string | null>('18:30');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const available = consoles.filter((c) => c.status === 'Disponible');

  const onSave = () => {
    const e: Record<string, string> = {};
    if (!client.trim()) e.client = 'Captura el nombre del cliente';
    if (phone.replace(/\D/g, '').length < 8) e.phone = 'Captura un teléfono de contacto';
    if (!consoleId) e.console = 'Selecciona una consola disponible';
    setErrors(e);
    if (Object.keys(e).length || !consoleId || !time) return;
    addReservation({ client: client.trim(), phone: phone.trim(), consoleId, time });
    notify('Apartado guardado', `Consola ${pad2(consoleId)} · Hoy ${time}. Tolerancia de ${TOLERANCE_MINUTES} minutos.`, goBack);
  };

  return (
    <ScreenContainer title="Nuevo apartado">
      <Card style={styles.panel}>
        <SectionLabel>CAPTURA / CONFIGURACIÓN</SectionLabel>
        <FormInput label="Cliente" value={client} onChangeText={setClient} placeholder="Nombre" error={errors.client} />
        <FormInput label="Teléfono" value={phone} onChangeText={setPhone} placeholder="Contacto" keyboardType="phone-pad" error={errors.phone} />
        <SelectField
          label="Consola"
          value={consoleId}
          placeholder="Seleccionar disponible"
          options={available.map((c) => ({ label: `Consola ${pad2(c.id)} · ${c.type}`, value: c.id }))}
          onChange={setConsoleId}
        />
        {errors.console ? <Text style={styles.error}>{errors.console}</Text> : null}
        <SelectField
          label="Hora"
          value={time}
          icon="calendar"
          options={HOURS.map((h) => ({ label: `Hoy · ${h}`, value: h }))}
          onChange={setTime}
        />
      </Card>
      <PrimaryButton label="Guardar apartado" onPress={onSave} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  panel: {
    minHeight: 344,
    paddingTop: 13,
  },
  error: {
    fontFamily: fonts.montserratMedium,
    fontSize: 11,
    color: colors.red,
    marginTop: 4,
  },
});
