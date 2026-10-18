import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../constants/theme';

interface Props {
  title: string;
  subtitle?: string;
  /** Algunas pantallas del Figma usan Lato en el título (Consolas, Caja, Más). */
  titleFont?: 'montserrat' | 'lato';
}

export function AppHeader({ title, subtitle = 'Operación y supervisión', titleFont = 'montserrat' }: Props) {
  const lato = titleFont === 'lato';
  return (
    <View style={styles.wrap} accessibilityRole="header">
      <Text style={[styles.eyebrow, lato && { fontFamily: fonts.latoBold }]}>RAFITAS GAMES · DUEÑO</Text>
      <Text style={[styles.title, lato && { fontFamily: fonts.latoBold }]}>{title}</Text>
      {subtitle ? (
        <Text style={[styles.subtitle, lato && { fontFamily: fonts.lato }]}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingTop: 16,
    paddingBottom: 30,
  },
  eyebrow: {
    fontFamily: fonts.montserratBold,
    fontSize: 11,
    lineHeight: 14,
    color: colors.red,
    letterSpacing: 0.1,
  },
  title: {
    fontFamily: fonts.montserratBold,
    fontSize: 26,
    lineHeight: 33,
    color: colors.text,
    marginTop: 3,
  },
  subtitle: {
    fontFamily: fonts.montserrat,
    fontSize: 11.5,
    lineHeight: 15,
    color: colors.textSubtle,
    marginTop: 3,
  },
});
