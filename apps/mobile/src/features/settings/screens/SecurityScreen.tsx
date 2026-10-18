import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card, SectionLabel } from '../../../components/Card';
import { FormInput } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { demoAction, notify } from '../../../utils/alerts';

// Cambio de claves: solo el Dueño. No existe recuperación automática.
export function SecurityScreen() {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [staff, setStaff] = useState('');

  const onSave = () => {
    const changingOwner = current || next || confirm;
    if (!changingOwner && !staff) return notify('Sin cambios', 'Captura la clave que deseas actualizar.');
    if (changingOwner) {
      if (!current) return notify('Clave actual', 'Captura tu clave actual.');
      if (!next) return notify('Nueva clave', 'Captura la nueva clave.');
      if (next !== confirm) return notify('No coincide', 'La confirmación no coincide con la nueva clave.');
    }
    demoAction('Claves actualizadas');
  };

  return (
    <ScreenContainer title="Seguridad / Claves">
      <Card style={styles.panel}>
        <SectionLabel>CAPTURA / CONFIGURACIÓN</SectionLabel>
        <Text style={styles.group}>Clave del Dueño</Text>
        <FormInput label="Clave actual" value={current} onChangeText={setCurrent} placeholder="••••••••" secureTextEntry />
        <FormInput label="Nueva clave" value={next} onChangeText={setNext} placeholder="••••••••" secureTextEntry />
        <FormInput label="Confirmar nueva clave" value={confirm} onChangeText={setConfirm} placeholder="••••••••" secureTextEntry />
        <Text style={[styles.group, { marginTop: 16 }]}>Clave del Encargado</Text>
        <FormInput label="Nueva clave general" value={staff} onChangeText={setStaff} placeholder="••••••••" secureTextEntry />
      </Card>
      <PrimaryButton label="Actualizar claves" onPress={onSave} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  panel: {
    paddingTop: 13,
    paddingBottom: 18,
  },
  group: {
    fontFamily: fonts.montserratBold,
    fontSize: 13,
    color: colors.text,
    marginTop: 10,
  },
});
