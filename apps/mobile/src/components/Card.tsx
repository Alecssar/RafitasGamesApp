import React from 'react';
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, fonts, radius } from '../constants/theme';
import type { BadgeTone } from '../types/index';
import { StatusBadge } from './StatusBadge';

interface CardProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Sin borde (tarjetas planas de Caja, Precorte, Desveladas). */
  flat?: boolean;
}

export function Card({ children, style, onPress, accessibilityLabel, flat }: CardProps) {
  const base = [styles.card, flat && styles.flat, style];
  if (!onPress) return <View style={base}>{children}</View>;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      style={({ pressed }) => [...base, pressed && styles.pressed]}
    >
      {children}
    </Pressable>
  );
}

/** Encabezado de sección dentro de tarjeta (ej. "CAPTURA / CONFIGURACIÓN"). */
export function SectionLabel({ children, color = colors.yellow, style }: { children: string; color?: string; style?: object }) {
  return <Text style={[styles.sectionLabel, { color }, style]}>{children}</Text>;
}

interface ListCardProps {
  title: string;
  description: string;
  badge: { label: string; tone: BadgeTone };
  onPress?: () => void;
  selected?: boolean;
  titleFont?: 'montserrat' | 'lato';
}

/** Tarjeta de lista (TR-001, AP-001, DES-001, COR-001…). */
export function ListCard({ title, description, badge, onPress, selected, titleFont = 'montserrat' }: ListCardProps) {
  return (
    <Card
      onPress={onPress}
      accessibilityLabel={`${title}, ${badge.label}`}
      style={[styles.listCard, selected && { borderColor: colors.red }]}
    >
      <View style={styles.listHead}>
        <Text style={[styles.listTitle, titleFont === 'lato' && { fontFamily: fonts.latoBold }]} numberOfLines={1}>
          {title}
        </Text>
        <StatusBadge label={badge.label} tone={badge.tone} style={{ minWidth: 87 }} />
      </View>
      <Text style={[styles.listDesc, titleFont === 'lato' && { fontFamily: fonts.lato }]}>{description}</Text>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 13,
  },
  flat: {
    borderWidth: 0,
  },
  pressed: {
    backgroundColor: '#1C1D22',
  },
  sectionLabel: {
    fontFamily: fonts.montserratBold,
    fontSize: 11,
    letterSpacing: 0.2,
    textTransform: 'uppercase',
  },
  listCard: {
    minHeight: 104,
    paddingHorizontal: 13,
    paddingTop: 13,
  },
  listHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  listTitle: {
    flex: 1,
    fontFamily: fonts.montserratBold,
    fontSize: 15,
    color: colors.text,
    marginTop: 2,
  },
  listDesc: {
    fontFamily: fonts.montserrat,
    fontSize: 12,
    color: colors.textSubtle,
    marginTop: 12,
  },
});
