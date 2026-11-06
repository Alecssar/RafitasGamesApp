import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';

import { colors, fonts } from '../constants/theme';
import type { BadgeTone, ConsoleStatus, GameConsole } from '../types/index';
import { consoleName } from '../utils/format';
import { toneColors } from './StatusBadge';

export const consoleStatusTone: Record<ConsoleStatus, BadgeTone> = {
  Disponible: 'green',
  Ocupada: 'red',
  Apartada: 'orange',
  Pausada: 'yellow',
};

export function ConsoleCard({ item, onPress }: { item: GameConsole & { enDesvelada?: boolean }; onPress: () => void }) {
  // Una consola en desvelada se muestra como "Desvelada" en lugar de "Ocupada".
  const desvelada = !!item.enDesvelada;
  const tone = toneColors[desvelada ? 'orange' : consoleStatusTone[item.status]];
  const etiqueta = desvelada ? 'Desvelada' : item.status;
  // En pantallas angostas (~360 px) se reduce un poco el texto para que no se corte.
  const compact = useWindowDimensions().width < 380;
  // El tipo (S / X) lo elige el encargado al iniciar; solo se muestra mientras está en uso.
  const enUso = item.status === 'Ocupada' || item.status === 'Pausada';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${consoleName(item.id)}, ${enUso ? `${item.type}, ` : ''}${etiqueta}`}
      style={({ pressed }) => [styles.card, compact && { paddingLeft: 7, paddingRight: 7 }, pressed && { backgroundColor: '#1C1D22' }]}
    >
      <View style={styles.texts}>
        <Text style={[styles.name, compact && { fontSize: 10 }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>
          {consoleName(item.id)}{enUso ? ` · ${item.type}` : ''}
        </Text>
        <Text style={[styles.status, compact && { fontSize: 10.5 }, { color: tone.fg }]}>{etiqueta}</Text>
      </View>
      <View style={[styles.icon, compact && { width: 30 }, { backgroundColor: tone.bg }]}>
        <Ionicons name="game-controller-outline" size={20} color={tone.fg} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    height: 58,
    backgroundColor: colors.surface,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.border,
    paddingLeft: 9,
    paddingRight: 9,
    flexDirection: 'row',
    alignItems: 'center',
  },
  texts: {
    flex: 1,
    gap: 4,
    paddingRight: 4,
  },
  name: {
    fontFamily: fonts.latoBold,
    fontSize: 11.5,
    color: colors.text,
  },
  status: {
    fontFamily: fonts.latoBold,
    fontSize: 11.5,
  },
  icon: {
    width: 34,
    height: 30,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
