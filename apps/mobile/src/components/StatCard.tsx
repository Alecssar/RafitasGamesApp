import React from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, fonts, radius } from '../constants/theme';
import type { BadgeTone } from '../types/index';
import { StatusDot } from './StatusBadge';

interface Props {
  label: string;
  value: string;
  /** Texto pequeño en lugar de número grande (ej. "Ver próximas"). */
  small?: boolean;
  status: { label: string; tone: BadgeTone };
  onPress?: () => void;
}

/** Tarjeta del grid 2×2 del Dashboard. */
export function StatCard({ label, value, small, status, onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      disabled={!onPress}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}. ${status.label}`}
      style={({ pressed }) => [styles.card, pressed && { backgroundColor: '#1C1D22' }]}
    >
      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, small && styles.valueSmall]}>{value}</Text>
      <StatusDot label={status.label} tone={status.tone} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    height: 99,
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 13,
    paddingTop: 12,
    paddingBottom: 12,
    justifyContent: 'space-between',
  },
  label: {
    fontFamily: fonts.montserratBold,
    fontSize: 11,
    color: colors.textMuted,
    letterSpacing: 0.2,
  },
  value: {
    fontFamily: fonts.montserratBold,
    fontSize: 22,
    lineHeight: 27,
    color: colors.text,
  },
  valueSmall: {
    fontSize: 12.5,
    lineHeight: 27,
  },
});
