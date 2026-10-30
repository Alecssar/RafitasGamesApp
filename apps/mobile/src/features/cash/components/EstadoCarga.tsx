import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { colors, fonts } from '../../../constants/theme';

/** Indicador de carga para las pantallas de Caja. */
export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <View style={styles.centro}>
      <ActivityIndicator color={colors.red} />
      <Text style={styles.sub}>{texto}</Text>
    </View>
  );
}

/** Mensaje de error con botón para reintentar. */
export function ErrorCarga({ mensaje, detalle, onRetry }: { mensaje: string; detalle?: string; onRetry: () => void }) {
  return (
    <View style={styles.centro}>
      <Text style={styles.mensaje}>{mensaje}</Text>
      {detalle ? <Text style={styles.sub}>{detalle}</Text> : null}
      <PrimaryButton label="Reintentar" align="center" onPress={onRetry} style={{ alignSelf: 'stretch' }} />
    </View>
  );
}

const styles = StyleSheet.create({
  centro: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 24,
  },
  mensaje: {
    fontFamily: fonts.latoBold,
    fontSize: 14,
    color: colors.text,
    textAlign: 'center',
  },
  sub: {
    fontFamily: fonts.lato,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
  },
});
