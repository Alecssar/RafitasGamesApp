import React from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { CONTROLS_MAX } from '../../../constants/business';
import { colors, fonts } from '../../../constants/theme';
import type { CotizarControlesRespuestaDto } from '../services/sesionesApi';

type Props = {
  visible: boolean;
  claveConsola: number;
  controlesActuales: number;
  controlesSeleccionados: number;
  cotizacion: CotizarControlesRespuestaDto | null;
  cotizando: boolean;
  errorCotizacion: string | null;
  guardando: boolean;
  sesionModificable: boolean;
  cobroInmediato?: boolean;
  onCambiarTotal: (total: number) => void;
  onGuardar: () => void;
  onCancelar: () => void;
};

// Adaptación móvil del diálogo de Desktop: es una pantalla emergente, no una ruta.
// El precio NO se calcula localmente: procede de la cotización de PostgreSQL/API.
export function AgregarControlesModal({
  visible,
  claveConsola,
  controlesActuales,
  controlesSeleccionados,
  cotizacion,
  cotizando,
  errorCotizacion,
  guardando,
  sesionModificable,
  cobroInmediato = false,
  onCambiarTotal,
  onGuardar,
  onCancelar,
}: Props) {
  const diferencia = controlesSeleccionados - controlesActuales;
  const cotizacionValida = diferencia > 0 && !cotizando && !errorCotizacion &&
    cotizacion !== null &&
    cotizacion.cantidadActual === controlesActuales &&
    cotizacion.cantidadAgregar === diferencia &&
    cotizacion.cantidadResultante === controlesSeleccionados;
  const extraActivos = Math.max(0, controlesSeleccionados - 2);
  const precio = cotizacionValida
    ? `$${cotizacion!.precioUnitarioControlExtra.toFixed(2)}`
    : 'tarifa consultada al seleccionar';
  const importeAdicional = diferencia === 0
    ? '$0.00'
    : cotizacionValida
      ? `$${cotizacion!.importeAdicional.toFixed(2)}`
      : '—';
  const bloqueada = guardando || !sesionModificable;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={() => { if (!guardando) onCancelar(); }}
    >
      <View style={styles.fondo}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => { if (!guardando) onCancelar(); }}
          accessibilityLabel="Cerrar agregar controles"
          accessibilityRole="button"
        />
        <View style={styles.dialogo}>
          <ScrollView contentContainerStyle={styles.contenido} bounces={false}>
            <Text style={styles.titulo}>Agregar controles</Text>
            <Text style={styles.subtitulo}>Actualiza controles sin salir de la sesión</Text>
            <View style={styles.separador} />

            <View style={styles.tarjeta}>
              <View style={styles.encabezadoTarjeta}>
                <View style={styles.descripcionSesion}>
                  <Text style={styles.tituloTarjeta}>
                    Sesión actual · Consola {String(claveConsola).padStart(2, '0')}
                  </Text>
                  <Text style={styles.detalle}>
                    Hasta 2 incluidos · {precio}{cotizacionValida ? " por control extra" : ""}
                  </Text>
                </View>
                <View style={styles.selector}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Quitar un control de la selección"
                    accessibilityState={{ disabled: bloqueada || controlesSeleccionados <= controlesActuales }}
                    onPress={() => onCambiarTotal(controlesSeleccionados - 1)}
                    disabled={bloqueada || controlesSeleccionados <= controlesActuales}
                    style={[styles.selectorBoton, (bloqueada || controlesSeleccionados <= controlesActuales) && styles.deshabilitado]}
                  >
                    <Text style={styles.selectorTexto}>−</Text>
                  </Pressable>
                  <Text style={styles.cantidad}>{controlesSeleccionados}</Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Agregar un control a la selección"
                    accessibilityState={{ disabled: bloqueada || controlesSeleccionados >= CONTROLS_MAX }}
                    onPress={() => onCambiarTotal(controlesSeleccionados + 1)}
                    disabled={bloqueada || controlesSeleccionados >= CONTROLS_MAX}
                    style={[styles.selectorBoton, styles.selectorAgregar, (bloqueada || controlesSeleccionados >= CONTROLS_MAX) && styles.deshabilitado]}
                  >
                    <Text style={styles.selectorTexto}>+</Text>
                  </Pressable>
                </View>
              </View>
              <View style={styles.separador} />
              <View style={styles.resumenFila}>
                <View style={styles.cargoBloque}>
                  <Text style={styles.detalle}>Cargo adicional de este cambio</Text>
                  <Text style={styles.montoGrande}>{importeAdicional}</Text>
                  <Text style={styles.detalle}>
                    {cobroInmediato ? 'Se cobra en este momento (efectivo)' : 'Se suma al cobro final de la sesión'}
                  </Text>
                </View>
                <View style={styles.resumen}>
                  <Text style={styles.detalle}>Resumen</Text>
                  <Text style={styles.resumenCantidad}>{controlesSeleccionados} controles</Text>
                  <Text style={styles.detalle}>
                    {extraActivos === 0
                      ? 'Sin controles extra'
                      : `${extraActivos} ${extraActivos === 1 ? 'control extra activo' : 'controles extra activos'}`}
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.tarjeta}>
              <Text style={styles.detalle}>Cargo adicional</Text>
              <Text style={styles.total}>{importeAdicional}</Text>
              <Text style={styles.detalle}>
                {cotizando ? 'Consultando importe real...' :
                  errorCotizacion ? errorCotizacion :
                  diferencia === 0 ? 'Utiliza + para seleccionar controles adicionales.' :
                  'Importe confirmado por el servidor; se cobra al finalizar.'}
              </Text>
              {!sesionModificable && (
                <Text style={styles.error}>La sesión ya no permite agregar controles.</Text>
              )}
              <View style={styles.botones}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Guardar cambios"
                  accessibilityState={{ disabled: bloqueada || !cotizacionValida }}
                  disabled={bloqueada || !cotizacionValida}
                  onPress={onGuardar}
                  style={[styles.boton, styles.botonPrincipal, (bloqueada || !cotizacionValida) && styles.deshabilitado]}
                >
                  <Text style={styles.textoBoton}>{guardando ? 'Guardando...' : 'Guardar cambios'}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Cancelar cambios"
                  accessibilityState={{ disabled: guardando }}
                  disabled={guardando}
                  onPress={onCancelar}
                  style={[styles.boton, styles.botonCancelar, guardando && styles.deshabilitado]}
                >
                  <Text style={styles.textoBoton}>Cancelar</Text>
                </Pressable>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.78)',
    paddingHorizontal: 12,
    paddingVertical: 28,
  },
  dialogo: {
    width: '100%',
    maxWidth: 480,
    maxHeight: '92%',
    borderRadius: 18,
    borderColor: colors.borderStrong,
    borderWidth: 1,
    backgroundColor: '#0f1012',
    overflow: 'hidden',
  },
  contenido: { padding: 16, gap: 12 },
  titulo: { fontFamily: fonts.montserratBold, fontSize: 20, color: colors.text },
  subtitulo: { fontFamily: fonts.montserrat, fontSize: 11, color: colors.textMuted },
  separador: { height: 1, backgroundColor: colors.borderStrong, marginVertical: 4 },
  tarjeta: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 14,
    backgroundColor: colors.surfaceAlt,
    padding: 14,
    gap: 12,
  },
  encabezadoTarjeta: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  descripcionSesion: { flex: 1, gap: 6 },
  tituloTarjeta: { fontFamily: fonts.montserratBold, fontSize: 12, color: colors.text },
  detalle: { fontFamily: fonts.montserrat, fontSize: 10, color: colors.textMuted, lineHeight: 15 },
  selector: {
    flexDirection: 'row', alignItems: 'center', gap: 9, padding: 5,
    backgroundColor: colors.surfaceAlt, borderWidth: 1,
    borderColor: colors.borderStrong, borderRadius: 12,
  },
  selectorBoton: {
    borderRadius: 8, width: 32, height: 32,
    alignItems: 'center', justifyContent: 'center', backgroundColor: '#0f1012',
  },
  selectorAgregar: { backgroundColor: colors.red },
  selectorTexto: { fontFamily: fonts.montserratBold, fontSize: 18, color: colors.text },
  cantidad: { fontFamily: fonts.montserratBold, color: colors.text, fontSize: 13, minWidth: 14, textAlign: 'center' },
  deshabilitado: { opacity: 0.4 },
  resumenFila: { flexDirection: 'row', gap: 10, alignItems: 'flex-end' },
  cargoBloque: { flex: 1, gap: 6 },
  montoGrande: { fontFamily: fonts.montserratBold, fontSize: 30, color: colors.text },
  resumen: { flex: 1, padding: 10, borderRadius: 10, borderWidth: 1, borderColor: colors.borderStrong, gap: 6 },
  resumenCantidad: { fontFamily: fonts.montserratBold, fontSize: 15, color: colors.text },
  total: { fontFamily: fonts.montserratBold, fontSize: 32, color: colors.text },
  botones: { flexDirection: 'row', gap: 10, marginTop: 4 },
  boton: { flex: 1, minHeight: 44, borderRadius: 9, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  botonPrincipal: { backgroundColor: colors.red, borderWidth: 1, borderColor: colors.red },
  botonCancelar: { borderWidth: 1, borderColor: colors.red, backgroundColor: colors.redBg },
  textoBoton: { fontFamily: fonts.montserratSemiBold, fontSize: 11, color: colors.text, textAlign: 'center' },
  error: { fontFamily: fonts.montserrat, fontSize: 11, color: colors.red },
});
