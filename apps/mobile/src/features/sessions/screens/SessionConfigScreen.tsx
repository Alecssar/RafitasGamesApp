import React, { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card, SectionLabel } from '../../../components/Card';
import { SelectField, Stepper } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { CONTROLS_INCLUDED, CONTROLS_MAX } from '../../../constants/business';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation, useRouteParams } from '../../../navigation/NavigationContext';
import { useDemoStore } from '../../../store/DemoStore';
import type { SessionMode } from '../../../types/index';
import { notify } from '../../../utils/alerts';
import { pad2 } from '../../../utils/format';
import { sessionOptions } from '../../../utils/pricing';

const MODES: SessionMode[] = ['Fijo', 'Promoción', 'Abierto'];

export function SessionConfigScreen() {
  const { consoleId } = useRouteParams('SessionConfig');
  const { navigate } = useNavigation();
  const { consoles } = useDemoStore();
  const item = consoles.find((c) => c.id === consoleId)!;

  const [mode, setMode] = useState<SessionMode | null>(null);
  const [optionIndex, setOptionIndex] = useState<number | null>(null);
  const [controls, setControls] = useState(CONTROLS_INCLUDED);

  const options = useMemo(() => (mode ? sessionOptions(item.type, mode) : []), [mode, item.type]);

  const onContinue = () => {
    if (!mode) return notify('Falta información', 'Selecciona la modalidad de la sesión.');
    if (optionIndex === null || options[optionIndex]?.disabled) {
      return notify('Falta información', 'Selecciona una duración o promoción vigente.');
    }
    navigate('SessionSummary', { consoleId, mode, optionIndex, controls });
  };

  return (
    <ScreenContainer title="Configurar sesión">
      <Card style={styles.panel}>
        <SectionLabel>CAPTURA / CONFIGURACIÓN</SectionLabel>

        <Text style={styles.label}>Consola</Text>
        <View style={styles.readonly}>
          <Text style={styles.readonlyText}>
            {pad2(item.id)} · {item.type}
          </Text>
        </View>

        <View style={styles.gap} />
        <SelectField
          label="Modalidad"
          value={mode}
          placeholder="Fijo / Promoción / Abierto"
          options={MODES.map((m) => ({
            label: m === 'Fijo' ? 'Fijo (tiempo normal)' : m === 'Abierto' ? 'Tiempo abierto' : 'Promoción',
            value: m,
          }))}
          onChange={(m) => {
            setMode(m);
            const next = sessionOptions(item.type, m);
            setOptionIndex(next.length === 1 && !next[0].disabled ? 0 : null);
          }}
        />

        <View style={styles.gap} />
        <SelectField
          label="Duración o promoción"
          value={optionIndex}
          placeholder={mode ? 'Seleccionar opción vigente' : 'Seleccionar opción vigente'}
          options={options.map((o, i) => ({ label: o.label, value: i, disabled: o.disabled }))}
          onChange={setOptionIndex}
        />

        <View style={styles.gap} />
        <Text style={styles.label}>Controles</Text>
        <View style={styles.readonly}>
          <Stepper
            variant="inline"
            value={controls}
            min={1}
            max={CONTROLS_MAX}
            onChange={setControls}
            color={colors.text}
            light
            label="controles"
          />
          <Text style={styles.max}>(máx. {CONTROLS_MAX})</Text>
        </View>
      </Card>

      <PrimaryButton label="Continuar al resumen" onPress={onContinue} style={{ marginTop: 8 }} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  panel: {
    minHeight: 354,
    paddingTop: 13,
  },
  label: {
    fontFamily: fonts.montserrat,
    fontSize: 11.5,
    color: colors.textMuted,
    marginTop: 10,
    marginBottom: 6,
  },
  readonly: {
    minHeight: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  readonlyText: {
    fontFamily: fonts.montserrat,
    fontSize: 13,
    color: colors.text,
  },
  max: {
    fontFamily: fonts.montserrat,
    fontSize: 13,
    color: colors.text,
  },
  gap: {
    height: 8,
  },
});
