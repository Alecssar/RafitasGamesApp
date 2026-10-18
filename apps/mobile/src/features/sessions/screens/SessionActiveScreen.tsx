import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Card } from '../../../components/Card';
import { InfoField } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { StatusBadge } from '../../../components/StatusBadge';
import { CONTROLS_MAX, EXTRA_CONTROL_PRICE } from '../../../constants/business';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation, useRouteParams } from '../../../navigation/NavigationContext';
import { sessionElapsed, useDemoStore, useTick } from '../../../store/DemoStore';
import { confirmAction, demoAction, notify } from '../../../utils/alerts';
import { clock, pad2 } from '../../../utils/format';

export function SessionActiveScreen() {
  const { consoleId } = useRouteParams('SessionActive');
  const { goBack } = useNavigation();
  const { consoles, sessions, togglePause, addControl, finishSession } = useDemoStore();
  const item = consoles.find((c) => c.id === consoleId)!;
  const session = sessions.find((s) => s.consoleId === consoleId);
  const paused = !!session && session.runningSince === null;
  const now = useTick(!!session && !paused);

  if (!session) {
    return (
      <ScreenContainer title="Detalle de sesión activa">
        <Card>
          <Text style={styles.empty}>Esta consola no tiene una sesión activa.</Text>
        </Card>
      </ScreenContainer>
    );
  }

  const elapsed = sessionElapsed(session, now);
  const isOpen = session.contractedSec === null;
  const display = isOpen ? elapsed : Math.max(0, (session.contractedSec ?? 0) - elapsed);
  const finished = !isOpen && display <= 0;
  const caption = isOpen
    ? 'TIEMPO TRANSCURRIDO · TIEMPO ABIERTO'
    : finished
      ? 'TIEMPO TERMINADO'
      : `TIEMPO RESTANTE · ${session.mode.toUpperCase()}`;

  const onAddControl = () => {
    if (addControl(consoleId)) {
      notify('Control agregado', `Control extra: ${'$'}${EXTRA_CONTROL_PRICE} por sesión. Total: ${session.controls + 1} controles.`);
    } else {
      notify('Máximo alcanzado', `Una sesión permite máximo ${CONTROLS_MAX} controles.`);
    }
  };

  const onFinish = () =>
    confirmAction('Finalizar sesión', `La ${'Consola ' + pad2(consoleId)} quedará disponible.`, 'Finalizar', () => {
      finishSession(consoleId);
      goBack();
    });

  return (
    <ScreenContainer title="Detalle de sesión activa">
      <View style={[styles.timerCard, paused && styles.timerPaused]}>
        <StatusBadge
          label={paused ? 'Pausada' : 'Ocupada'}
          tone={paused ? 'yellow' : 'red'}
          variant="outline"
          style={styles.timerBadge}
        />
        <Text style={styles.timer} accessibilityLabel={`Tiempo ${clock(display)}`}>
          {clock(display)}
        </Text>
        <Text style={styles.caption}>{paused ? 'PAUSADA · EL TIEMPO NO SE CONSUME' : caption}</Text>
      </View>

      <Card style={styles.info}>
        <InfoField label="Consola" value={`${pad2(item.id)} · ${item.type}`} />
        <InfoField label="Controles" value={`${session.controls} · agregar mediante acción`} />
        <InfoField label="Pago" value="Registrado" />
        <InfoField label="Modalidad" value={`${session.label} · no editable`} />
      </Card>

      <Card style={styles.actions}>
        <ActionButton label={paused ? 'Reanudar' : 'Pausar / Reanudar'} onPress={() => togglePause(consoleId)} />
        <View style={styles.actionRow}>
          <ActionButton grow label="Agregar controles" onPress={onAddControl} />
          <ActionButton grow label="Solicitar cancelación" onPress={() => demoAction('Solicitud de cancelación')} />
        </View>
        <View style={styles.actionRow}>
          <ActionButton grow label="Cambiar consola" onPress={() => demoAction('Cambio de consola')} />
          <ActionButton grow label="Finalizar" primary onPress={onFinish} />
        </View>
      </Card>
    </ScreenContainer>
  );
}

function ActionButton({ label, onPress, primary, grow }: { label: string; onPress: () => void; primary?: boolean; grow?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.action, grow && styles.grow, primary && styles.actionPrimary, pressed && { opacity: 0.8 }]}
    >
      <Text style={styles.actionText} numberOfLines={1} adjustsFontSizeToFit>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  timerCard: {
    minHeight: 162,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.red,
    backgroundColor: colors.redBg,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 14,
    marginHorizontal: 4,
  },
  timerPaused: {
    borderColor: colors.yellow,
    backgroundColor: colors.yellowBg,
  },
  timerBadge: {
    alignSelf: 'flex-start',
    minWidth: 0,
    height: 25,
    paddingHorizontal: 6,
  },
  timer: {
    fontFamily: fonts.montserratBold,
    fontSize: 46,
    lineHeight: 56,
    color: colors.text,
    marginTop: 8,
    fontVariant: ['tabular-nums'],
  },
  caption: {
    fontFamily: fonts.montserratBold,
    fontSize: 11,
    color: colors.yellow,
    marginTop: 4,
  },
  info: {
    marginHorizontal: 4,
    paddingTop: 4,
    paddingBottom: 12,
  },
  actions: {
    marginHorizontal: 4,
    gap: 8,
    paddingVertical: 12,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 7,
  },
  grow: {
    flex: 1,
  },
  action: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
    paddingHorizontal: 11,
  },
  actionPrimary: {
    backgroundColor: colors.red,
    borderColor: colors.red,
  },
  actionText: {
    fontFamily: fonts.montserratSemiBold,
    fontSize: 12.5,
    color: colors.text,
  },
  empty: {
    fontFamily: fonts.montserrat,
    fontSize: 13,
    color: colors.textMuted,
  },
});
