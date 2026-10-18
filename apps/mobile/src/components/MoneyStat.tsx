import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius } from '../constants/theme';
import type { BadgeTone } from '../types/index';
import { StatusDot, toneColors } from './StatusBadge';

interface Props {
  label: string;
  value: string;
  valueColor?: string;
  /** Texto de estado bajo el monto. */
  note?: { label: string; tone: BadgeTone; dot?: boolean };
  compact?: boolean;
}

/** Tarjeta de monto (Jornada / Caja, Precorte, Registrar pago). */
export function MoneyStat({ label, value, valueColor = colors.text, note, compact }: Props) {
  return (
    <View style={[styles.card, compact && styles.compact]}>
      <Text style={styles.label} numberOfLines={1}>
        {label}
      </Text>
      <Text style={[styles.value, compact && styles.valueCompact, { color: valueColor }]} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {note ? (
        note.dot ? (
          <StatusDot label={note.label} tone={note.tone} small />
        ) : (
          <Text style={[styles.note, { color: toneColors[note.tone].fg }]}>{note.label}</Text>
        )
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    minHeight: 87,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 6,
  },
  compact: {
    backgroundColor: colors.surface,
    borderWidth: 0,
    minHeight: 80,
    paddingHorizontal: 10,
  },
  label: {
    fontFamily: fonts.lato,
    fontSize: 11,
    color: '#C9CCD2',
  },
  value: {
    fontFamily: fonts.lato,
    fontSize: 22,
    color: colors.text,
  },
  valueCompact: {
    fontSize: 19,
  },
  note: {
    fontFamily: fonts.latoBold,
    fontSize: 10.5,
  },
});
