import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fonts, radius } from '../constants/theme';
import type { BadgeTone } from '../types/index';

export const toneColors: Record<BadgeTone, { fg: string; bg: string }> = {
  green: { fg: colors.green, bg: colors.greenBg },
  yellow: { fg: colors.yellow, bg: colors.yellowBg },
  red: { fg: colors.red, bg: colors.redBg },
  orange: { fg: colors.orange, bg: colors.orangeBg },
  gray: { fg: colors.gray, bg: colors.grayBg },
};

interface Props {
  label: string;
  tone: BadgeTone;
  /** "outline" = badge con borde (p. ej. "Ocupada" en sesión activa, "Quitar"). */
  variant?: 'solid' | 'outline';
  style?: StyleProp<ViewStyle>;
}

export function StatusBadge({ label, tone, variant = 'solid', style }: Props) {
  const c = toneColors[tone];
  return (
    <View
      style={[
        styles.badge,
        variant === 'solid'
          ? { backgroundColor: c.bg }
          : { borderWidth: 1, borderColor: c.fg, backgroundColor: 'transparent' },
        style,
      ]}
      accessibilityLabel={`Estado: ${label}`}
    >
      <Text style={[styles.text, { color: c.fg }]} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

/** Punto de color + texto (ej. "● Estado / lectura"). */
export function StatusDot({ label, tone, small }: { label: string; tone: BadgeTone; small?: boolean }) {
  const c = toneColors[tone];
  return (
    <View style={styles.dotRow}>
      <View style={[styles.dot, { backgroundColor: c.fg }]} />
      <Text style={[styles.dotText, { color: c.fg }, small && { fontSize: 9.5 }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    minWidth: 80,
    height: 26,
    paddingHorizontal: 12,
    borderRadius: radius.badge,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontFamily: fonts.montserratBold,
    fontSize: 11,
  },
  dotRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  dotText: {
    fontFamily: fonts.montserratMedium,
    fontSize: 10,
  },
});
