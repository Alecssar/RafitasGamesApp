import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../constants/theme';
import { cerrarAviso, suscribirAvisos, type Aviso } from '../utils/alerts';

const iconos = {
  ok: { nombre: 'check-circle', color: colors.green },
  error: { nombre: 'alert-circle', color: colors.red },
  info: { nombre: 'info', color: '#F6B341' },
} as const;

/** Ventana de aviso con el estilo oscuro de la app. Se monta una sola vez en App.tsx. */
export function AlertHost() {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  useEffect(() => suscribirAvisos(setAvisos), []);

  const aviso = avisos[0];
  if (!aviso) return null;
  const icono = iconos[aviso.tono];

  const pulsar = (onPress?: () => void) => {
    cerrarAviso(aviso.id);
    onPress?.();
  };

  return (
    <Modal transparent animationType="fade" visible onRequestClose={() => pulsar(aviso.botones[0]?.onPress)}>
      <View style={styles.fondo}>
        <View style={[styles.tarjeta, { borderColor: icono.color }]}>
          <View style={[styles.circulo, { backgroundColor: `${icono.color}22` }]}>
            <Feather name={icono.nombre} size={30} color={icono.color} />
          </View>
          <Text style={styles.titulo}>{aviso.title}</Text>
          <Text style={styles.mensaje}>{aviso.message}</Text>
          <View style={styles.botones}>
            {aviso.botones.map((b) => (
              <Pressable
                key={b.label}
                accessibilityRole="button"
                onPress={() => pulsar(b.onPress)}
                style={({ pressed }) => [
                  styles.boton,
                  b.estilo === 'primario' ? { backgroundColor: colors.red } : styles.secundario,
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text style={styles.botonTexto}>{b.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  tarjeta: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: colors.surface,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 22,
    paddingTop: 24,
    paddingBottom: 18,
    alignItems: 'center',
  },
  circulo: {
    width: 58,
    height: 58,
    borderRadius: 29,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  titulo: {
    fontFamily: fonts.montserratBold,
    fontSize: 18,
    color: colors.text,
    textAlign: 'center',
    marginBottom: 8,
  },
  mensaje: {
    fontFamily: fonts.lato,
    fontSize: 14,
    lineHeight: 20,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: 20,
  },
  botones: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
  boton: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secundario: { backgroundColor: colors.surfaceAlt, borderWidth: 1, borderColor: colors.border },
  botonTexto: { fontFamily: fonts.montserratBold, fontSize: 14, color: colors.text },
});
