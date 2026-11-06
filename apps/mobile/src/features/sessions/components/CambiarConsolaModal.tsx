import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '../../../constants/theme';
import type { OpcionesCambioConsolaRespuestaDto } from '../services/sesionesApi';

type Props = {
  visible: boolean;
  opciones: OpcionesCambioConsolaRespuestaDto | null;
  cargando: boolean;
  guardando: boolean;
  error: string | null;
  seleccionada: number | null;
  consolaActualReal: number | null;
  onSeleccionar: (claveConsola: number) => void;
  onConfirmar: () => void;
  onCancelar: () => void;
};

// Pantalla emergente que replica las tarjetas y reglas de CambiarConsolaModal de Desktop.
// La disponibilidad y compatibilidad proceden de PostgreSQL, no de datos de ejemplo.
export function CambiarConsolaModal({
  visible, opciones, cargando, guardando, error, seleccionada,
  consolaActualReal, onSeleccionar, onConfirmar, onCancelar,
}: Props) {
  const seleccion = opciones?.consolasDisponibles.find(
    c => c.claveConsola === seleccionada && c.compatible
  );
  const sesionSinCambios = !!opciones &&
    opciones.claveConsolaActual === consolaActualReal;
  const puedeGuardar = !cargando && !guardando && !error &&
    sesionSinCambios && !!seleccion;

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent
      onRequestClose={() => { if (!guardando) onCancelar(); }}>
      <View style={styles.fondo}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => { if (!guardando) onCancelar(); }}
          accessibilityRole="button" accessibilityLabel="Cancelar cambio de consola" />
        <View style={styles.panel}>
          <ScrollView contentContainerStyle={styles.contenido} bounces={false}>
            <Text style={styles.titulo}>Cambiar consola</Text>
            <Text style={styles.subtitulo}>Selecciona una consola de destino compatible</Text>
            <View style={styles.separador} />

            {opciones && (
              <View style={styles.sesion}>
                <Text style={styles.badge}>Tiempo preservado</Text>
                <Text style={styles.sesionTexto}>
                  Sesión actual: Consola {String(opciones.numeroConsolaActual).padStart(2, '0')}
                  {' · Series '}{opciones.serieActual}
                </Text>
              </View>
            )}
            <Text style={styles.etiqueta}>Consolas disponibles</Text>
            {cargando && <Text style={styles.ayuda}>Consultando consolas disponibles...</Text>}
            {error && <Text style={styles.error}>{error}</Text>}
            {opciones && opciones.consolasDisponibles.length === 0 && (
              <Text style={styles.ayuda}>No hay consolas disponibles para el cambio.</Text>
            )}
            <View style={styles.grid}>
              {opciones?.consolasDisponibles.map(c => {
                const elegida = seleccionada === c.claveConsola;
                const habilitada = c.compatible && !guardando && sesionSinCambios;
                return (
                  <Pressable key={c.claveConsola} accessibilityRole="button"
                    accessibilityLabel={`Consola ${c.numeroConsola} Series ${c.serie}`}
                    accessibilityState={{ selected: elegida, disabled: !habilitada }}
                    disabled={!habilitada}
                    onPress={() => onSeleccionar(c.claveConsola)}
                    style={[styles.tarjeta, elegida && styles.elegida, !habilitada && styles.desactivada]}>
                    <Text style={styles.tarjetaTitulo}>
                      Consola {String(c.numeroConsola).padStart(2, '0')}
                    </Text>
                    <Text style={styles.disponible}>Disponible</Text>
                    <Text style={styles.serie}>Series {c.serie}</Text>
                    {!c.compatible && <Text style={styles.noCompatible}>No compatible</Text>}
                  </Pressable>
                );
              })}
            </View>
            <Text style={styles.ayuda}>
              Permitido: S→S / X→X / X→S. Nunca S→X.
            </Text>
            <Text style={styles.ayuda}>
              Se conserva el tiempo transcurrido, la pausa y la tarifa ya registrada.
            </Text>
            {!sesionSinCambios && opciones && (
              <Text style={styles.error}>La sesión cambió; cierra esta ventana y vuelve a abrirla.</Text>
            )}
            <View style={styles.botones}>
              <Pressable accessibilityRole="button" accessibilityLabel="Cambiar a consola seleccionada"
                accessibilityState={{ disabled: !puedeGuardar }}
                disabled={!puedeGuardar} onPress={onConfirmar}
                style={[styles.boton, styles.principal, !puedeGuardar && styles.desactivada]}>
                <Text style={styles.botonTexto} numberOfLines={1} adjustsFontSizeToFit>
                  {guardando ? 'Procesando...' : seleccion
                    ? `Cambiar a Consola ${String(seleccion.numeroConsola).padStart(2, '0')}`
                    : 'Cambiar a Consola'}
                </Text>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel="Cancelar cambio"
                disabled={guardando} onPress={onCancelar}
                style={[styles.boton, styles.cancelar, guardando && styles.desactivada]}>
                <Text style={styles.botonTexto}>Cancelar</Text>
              </Pressable>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: { flex: 1, alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.78)', paddingHorizontal: 12, paddingVertical: 22 },
  panel: { width: '100%', maxWidth: 480, maxHeight: '91%',
    borderWidth: 1, borderColor: colors.borderStrong, backgroundColor: '#0f1012',
    borderRadius: 18, overflow: 'hidden' },
  contenido: { padding: 16, gap: 12 },
  titulo: { fontFamily: fonts.montserratBold, fontSize: 20, color: colors.text },
  subtitulo: { fontFamily: fonts.montserrat, fontSize: 11, color: colors.textMuted },
  separador: { height: 1, backgroundColor: colors.borderStrong },
  sesion: { borderRadius: 12, padding: 12, backgroundColor: colors.surfaceAlt,
    borderWidth: 1, borderColor: colors.borderStrong, flexDirection: 'row',
    gap: 10, alignItems: 'center', flexWrap: 'wrap' },
  badge: { color: colors.green, fontFamily: fonts.montserratSemiBold,
    fontSize: 10, borderColor: colors.green, borderWidth: 1,
    borderRadius: 8, paddingHorizontal: 8, paddingVertical: 5 },
  sesionTexto: { color: colors.text, fontFamily: fonts.montserratSemiBold, fontSize: 11 },
  etiqueta: { fontFamily: fonts.montserrat, fontSize: 11, color: colors.textMuted },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tarjeta: { width: '48.5%', minHeight: 104, backgroundColor: colors.surfaceAlt,
    borderRadius: 12, borderWidth: 1, borderColor: colors.borderStrong,
    padding: 10, gap: 6 },
  elegida: { borderColor: colors.red },
  desactivada: { opacity: 0.4 },
  tarjetaTitulo: { color: colors.text, fontFamily: fonts.montserratBold, fontSize: 12 },
  disponible: { color: colors.green, fontFamily: fonts.montserratSemiBold, fontSize: 10 },
  serie: { color: colors.textMuted, fontFamily: fonts.montserrat, fontSize: 10 },
  noCompatible: { color: colors.red, fontFamily: fonts.montserratSemiBold, fontSize: 10 },
  ayuda: { fontFamily: fonts.montserrat, fontSize: 11, color: colors.textMuted },
  error: { fontFamily: fonts.montserrat, fontSize: 11, color: colors.red },
  botones: { flexDirection: 'row', gap: 10, marginTop: 6 },
  boton: { flex: 1, borderRadius: 9, minHeight: 44, paddingHorizontal: 7,
    justifyContent: 'center', alignItems: 'center' },
  principal: { backgroundColor: colors.red, borderWidth: 1, borderColor: colors.red },
  cancelar: { backgroundColor: colors.redBg, borderWidth: 1, borderColor: colors.red },
  botonTexto: { fontFamily: fonts.montserratSemiBold, fontSize: 11,
    color: colors.text, textAlign: 'center' },
});
