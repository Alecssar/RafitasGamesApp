import React from 'react';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '../constants/theme';
import { AppHeader } from './AppHeader';
import { BottomNavigation } from './BottomNavigation';

interface Props {
  title: string;
  subtitle?: string;
  titleFont?: 'montserrat' | 'lato';
  /** Margen lateral. El Dashboard del Figma usa 22 px; el resto 18 px. */
  padding?: number;
  children: React.ReactNode;
}

/** Estructura común: encabezado + contenido con scroll + barra inferior. */
export function ScreenContainer({ title, subtitle, titleFont, padding = 18, children }: Props) {
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      {/* Evita que el teclado tape los campos (por ejemplo, las claves). */}
      <KeyboardAvoidingView style={styles.scroll} behavior="padding">
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingHorizontal: padding }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AppHeader title={title} subtitle={subtitle} titleFont={titleFont} />
        <View style={styles.body}>{children}</View>
      </ScrollView>
      </KeyboardAvoidingView>
      <BottomNavigation />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flex: 1,
  },
  content: {
    paddingBottom: 24,
  },
  body: {
    gap: 12,
  },
});
