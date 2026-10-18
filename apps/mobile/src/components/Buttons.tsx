import React from 'react';
import { Pressable, StyleSheet, Text, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';

import { colors, fonts, radius } from '../constants/theme';

interface ButtonProps {
  label: string;
  onPress?: () => void;
  align?: 'left' | 'center';
  height?: number;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
}

export function PrimaryButton({ label, onPress, align = 'left', height = 44, disabled, style, labelStyle }: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [
        styles.base,
        styles.primary,
        { height, justifyContent: 'center', alignItems: align === 'center' ? 'center' : 'flex-start' },
        pressed && { opacity: 0.85 },
        disabled && { opacity: 0.5 },
        style,
      ]}
    >
      <Text style={[styles.primaryText, labelStyle]}>{label}</Text>
    </Pressable>
  );
}

export function SecondaryButton({ label, onPress, align = 'left', height = 44, disabled, style, labelStyle }: ButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.base,
        styles.secondary,
        { height, justifyContent: 'center', alignItems: align === 'center' ? 'center' : 'flex-start' },
        pressed && { backgroundColor: colors.surfaceRow },
        disabled && { opacity: 0.5 },
        style,
      ]}
    >
      <Text style={[styles.secondaryText, labelStyle]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.button,
    paddingHorizontal: 13,
  },
  primary: {
    backgroundColor: colors.red,
  },
  primaryText: {
    fontFamily: fonts.montserratSemiBold,
    fontSize: 13.5,
    color: colors.white,
  },
  secondary: {
    backgroundColor: '#202228',
    borderWidth: 1,
    borderColor: colors.border,
  },
  secondaryText: {
    fontFamily: fonts.montserratSemiBold,
    fontSize: 13.5,
    color: colors.text,
  },
});
