import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Card } from '../../../components/Card';
import { InfoField } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { StatusBadge } from '../../../components/StatusBadge';
import { colors, fonts } from '../../../constants/theme';
import { useRouteParams } from '../../../navigation/NavigationContext';
import { clock, pad2 } from '../../../utils/format';
import { notify } from '../../../utils/alerts';
import { cotizarCierreSesion, finalizarSesion, obtenerMonitoreoSesion, pausarSesion, reanudarSesion, type CotizarCierreSesionRespuestaDto, type MonitoreoSesionRespuestaDto } from '../services/sesionesApi';
export function SessionActiveScreen() {
const { consoleId, claveSesionJuego } = useRouteParams('SessionActive');
const [monitoreoApi, setMonitoreoApi] =
  useState<MonitoreoSesionRespuestaDto | null>(null);
const [errorMonitoreo, setErrorMonitoreo] =
  useState<string | null>(null);
const [accionEnCurso, setAccionEnCurso] = useState(false);
const [consultandoCierre, setConsultandoCierre] = useState(false);
const [mostrarCobro, setMostrarCobro] = useState(false);
const [cierreCotizado, setCierreCotizado] = useState<CotizarCierreSesionRespuestaDto | null>(null);
const [efectivoTexto, setEfectivoTexto] = useState('');
const [cierreSinConfirmar, setCierreSinConfirmar] = useState(false);
const bloqueoCierre = useRef(false);

const efectivoNormalizado = efectivoTexto.trim().replace(',', '.');
const montoRecibido = /^\d+(\.\d{1,2})?$/.test(efectivoNormalizado)
  ? Number(efectivoNormalizado)
  : Number.NaN;
const pagoValido = cierreCotizado !== null &&
  Number.isFinite(montoRecibido) &&
  montoRecibido >= cierreCotizado.total;

useEffect(() => {
  if (!claveSesionJuego) {
    setMonitoreoApi(null);
    setErrorMonitoreo(null);
    return;
  }
  const controller = new AbortController();
  let consultando = false;
  setMonitoreoApi(null);
  setErrorMonitoreo(null);
  const actualizarMonitoreo = async () => {
    if (consultando || controller.signal.aborted) return;
    consultando = true;
    try {
      const resultado = await obtenerMonitoreoSesion(
        claveSesionJuego,
        controller.signal
      );
      if (!controller.signal.aborted) {
        setMonitoreoApi(resultado);
        setErrorMonitoreo(null);
      }
    } catch (error: unknown) {
      if (!controller.signal.aborted) {
        setErrorMonitoreo(
          error instanceof Error
            ? error.message
            : 'No fue posible consultar la sesión.'
        );
      }
    } finally {
      consultando = false;
    }
  };
  void actualizarMonitoreo();
  const intervalo = setInterval(() => {
    void actualizarMonitoreo();
  }, 5000);
  return () => {
    clearInterval(intervalo);
    controller.abort();
  };
}, [claveSesionJuego]);
const alternarPausa = async () => {
  const datos = monitoreoApi;
  if (
    !claveSesionJuego ||
    !datos ||
    datos.claveSesionJuego !== claveSesionJuego ||
    accionEnCurso ||
    consultandoCierre ||
    mostrarCobro ||
    !['Activa', 'Pausada'].includes(datos.estadoSesion)
  ) {
    return;
  }
  setAccionEnCurso(true);
  try {
    if (datos.estadoSesion === 'Activa') {
      await pausarSesion(claveSesionJuego);
    } else {
      await reanudarSesion(claveSesionJuego);
    }
    const actualizado = await obtenerMonitoreoSesion(
      claveSesionJuego
    );
    setMonitoreoApi(actualizado);
    setErrorMonitoreo(null);
  } catch (error: unknown) {
    notify(
      'No se pudo cambiar el estado',
      error instanceof Error
        ? error.message
        : 'Ocurrió un error al procesar la sesión.'
    );
  } finally {
    setAccionEnCurso(false);
  }
};
const abrirCobro = async () => {
  if (!claveSesionJuego || !monitoreoApi ||
      !['Activa', 'Pausada'].includes(monitoreoApi.estadoSesion) ||
      accionEnCurso || consultandoCierre || cierreSinConfirmar || bloqueoCierre.current) {
    return;
  }
  bloqueoCierre.current = true;
  setConsultandoCierre(true);
  try {
    const cotizacion = await cotizarCierreSesion(claveSesionJuego);
    if (cotizacion.claveSesionJuego !== claveSesionJuego || cotizacion.total <= 0) {
      throw new Error('El servidor devolvió una cotización de cierre inválida.');
    }
    setCierreCotizado(cotizacion);
    setEfectivoTexto('');
    setMostrarCobro(true);
  } catch (error: unknown) {
    notify('No se pudo cotizar el cierre',
      error instanceof Error ? error.message : 'Error al consultar el importe.');
  } finally {
    bloqueoCierre.current = false;
    setConsultandoCierre(false);
  }
};

const confirmarCobro = async () => {
  if (!claveSesionJuego || !cierreCotizado || !pagoValido ||
      accionEnCurso || bloqueoCierre.current) return;

  bloqueoCierre.current = true;
  setAccionEnCurso(true);
  const importeCobrado = cierreCotizado.total;
  const cambio = Math.max(0, montoRecibido - importeCobrado);
  const mensajeConfirmado =
    `Se registró el cobro de $${importeCobrado.toFixed(2)} en efectivo. ` +
    `Cambio a entregar: $${cambio.toFixed(2)}.`;

  try {
    const sesion = await finalizarSesion(claveSesionJuego, {
      metodoPago: 'Efectivo',
      totalConfirmado: importeCobrado,
      montoRecibido,
    });
    if (sesion.estadoSesion !== 'Finalizada') {
      throw new Error('La API no confirmó el estado final de la sesión.');
    }
    setMostrarCobro(false);
    setCierreCotizado(null);
    setCierreSinConfirmar(false);
    setErrorMonitoreo(null);
    setMonitoreoApi(prev => prev
      ? { ...prev, estadoSesion: 'Finalizada' }
      : prev);
    notify('Sesión finalizada', mensajeConfirmado);
  } catch (error: unknown) {
    // Una respuesta perdida no prueba que el servidor no haya cobrado.
    // Primero verificamos el estado real, sin repetir el POST.
    try {
      const actual = await obtenerMonitoreoSesion(claveSesionJuego);
      setMonitoreoApi(actual);
      setErrorMonitoreo(null);
      setMostrarCobro(false);
      setCierreCotizado(null);
      if (actual.estadoSesion === 'Finalizada') {
        setCierreSinConfirmar(false);
        notify('Sesión finalizada', mensajeConfirmado);
      } else {
        notify('No se finalizó la sesión',
          (error instanceof Error ? error.message : 'No se pudo registrar el cierre.') +
          ' Consulta de nuevo el importe antes de intentarlo.');
      }
    } catch {
      setMostrarCobro(false);
      setCierreCotizado(null);
      setCierreSinConfirmar(true);
      notify('Resultado pendiente de verificar',
        'No repitas el cobro. Confirma el estado de la sesión en Consolas o en la API antes de volver a intentarlo.');
    }
  } finally {
    bloqueoCierre.current = false;
    setAccionEnCurso(false);
  }
};

if (!claveSesionJuego) {
  return (
    <ScreenContainer title="Detalle de sesión activa">
      <Card>
        <Text style={styles.empty}>
          No existe una sesión real identificada para monitorear.
        </Text>
      </Card>
    </ScreenContainer>
  );
}
if (claveSesionJuego) {
  const datos = monitoreoApi?.claveSesionJuego === claveSesionJuego
    ? monitoreoApi
    : null;
  const pausadaApi = datos?.estadoSesion === 'Pausada';
  const segundos = datos
    ? datos.tiempoRestanteSegundos ?? datos.tiempoEfectivoSegundos
    : 0;
  return (
    <ScreenContainer title="Detalle de sesión activa">
      <View style={[styles.timerCard, pausadaApi && styles.timerPaused]}>
        {datos && !errorMonitoreo ? (
          <>
            <StatusBadge
              label={datos.estadoSesion}
              tone={pausadaApi ? 'yellow' : 'red'}
              variant="outline"
              style={styles.timerBadge}
            />
            <Text style={styles.timer}>
              {clock(segundos)}
            </Text>
            <Text style={styles.caption}>
              {pausadaApi
                ? 'PAUSADA · EL TIEMPO NO SE CONSUME'
                : datos.tiempoRestanteSegundos === null
                  ? 'TIEMPO TRANSCURRIDO · ABIERTO'
                  : 'TIEMPO RESTANTE'}
            </Text>
          </>
        ) : (
          <Text style={styles.empty}>
            {errorMonitoreo ?? 'Consultando sesión...'}
          </Text>
        )}
      </View>
      {datos && !errorMonitoreo && (
    <Card style={styles.info}>
    <InfoField
    label="Consola"
    value={`Clave ${datos.claveConsola}`}
    />
    <InfoField
    label="Controles"
    value="Dato no disponible"
    />
    <InfoField
    label="Pago"
    value="No verificado"
    />
    <InfoField
    label="Modalidad"
    value={datos.modalidad}
  />
</Card>
)}
<Card style={styles.actions}>
  <ActionButton
    label={
      accionEnCurso
        ? 'Procesando...'
        : datos?.estadoSesion === 'Pausada'
          ? 'Reanudar'
          : 'Pausar / Reanudar'
    }
    onPress={() => void alternarPausa()}
    disabled={
      !datos ||
      !!errorMonitoreo ||
      accionEnCurso ||
      consultandoCierre ||
      mostrarCobro ||
      !['Activa', 'Pausada'].includes(datos.estadoSesion)
    }
  />
  <View style={styles.actionRow}>
    <ActionButton
      grow
      label="Agregar controles"
      onPress={() => {}}
      disabled
    />
    <ActionButton
      grow
      label="Solicitar cancelación"
      onPress={() => {}}
      disabled
    />
  </View>
  <View style={styles.actionRow}>
    <ActionButton
      grow
      label="Cambiar consola"
      onPress={() => {}}
      disabled
    />
    <ActionButton
      grow
      primary
      label={consultandoCierre ? 'Consultando...' : accionEnCurso ? 'Procesando...' : 'Finalizar'}
      onPress={() => void abrirCobro()}
      disabled={
        !datos || !!errorMonitoreo || accionEnCurso || consultandoCierre ||
        cierreSinConfirmar || !['Activa', 'Pausada'].includes(datos.estadoSesion)
      }
    />
  </View>
</Card>
      <Modal
        transparent
        animationType="fade"
        visible={mostrarCobro}
        onRequestClose={() => { if (!accionEnCurso) setMostrarCobro(false); }}
      >
        <KeyboardAvoidingView
          style={styles.cobroFondo}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.cobroPanel}>
            <Text style={styles.cobroTitulo}>Finalizar sesión</Text>
            {cierreCotizado && (
              <>
                <Text style={styles.cobroTexto}>
                  Horas cobradas: {cierreCotizado.horasCobradas}
                </Text>
                <Text style={styles.cobroTexto}>
                  Tiempo: ${cierreCotizado.importeHoras.toFixed(2)} · Controles extra: ${cierreCotizado.importeControlesExtra.toFixed(2)}
                </Text>
                <Text style={styles.cobroTotal}>
                  Total: ${cierreCotizado.total.toFixed(2)}
                </Text>
                <Text style={styles.cobroEtiqueta}>Efectivo recibido ($)</Text>
                <TextInput
                  style={styles.cobroEntrada}
                  keyboardType="decimal-pad"
                  value={efectivoTexto}
                  onChangeText={setEfectivoTexto}
                  placeholder="Ej. 20.00"
                  placeholderTextColor={colors.textMuted}
                  editable={!accionEnCurso}
                  accessibilityLabel="Monto de efectivo recibido"
                />
                {pagoValido && (
                  <Text style={styles.cobroCambio}>
                    Cambio: ${Math.max(0, montoRecibido - cierreCotizado.total).toFixed(2)}
                  </Text>
                )}
                <Text style={styles.cobroAviso}>
                  Confirma únicamente cuando hayas recibido el efectivo. El cobro y el cierre serán reales.
                </Text>
                <View style={styles.actionRow}>
                  <ActionButton
                    grow
                    label="Cancelar"
                    onPress={() => setMostrarCobro(false)}
                    disabled={accionEnCurso}
                  />
                  <ActionButton
                    grow
                    primary
                    label={accionEnCurso ? 'Procesando...' : 'Confirmar cobro'}
                    onPress={() => void confirmarCobro()}
                    disabled={!pagoValido || accionEnCurso}
                  />
                </View>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenContainer>
  );
}
}
function ActionButton({
  label,
  onPress,
  primary,
  grow,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  grow?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.action,
        grow && styles.grow,
        primary && styles.actionPrimary,
        pressed && !disabled && { opacity: 0.8 },
      ]}
    >
      <Text
        style={styles.actionText}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {label}
      </Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  timerCard: {
    minHeight: 162,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.red,
    backgroundColor: colors.redBg,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 14,
    marginHorizontal: 4,
  },
  timerPaused: {
    borderColor: colors.yellow,
    backgroundColor: colors.yellowBg,
  },
  timerBadge: {
    alignSelf: 'flex-start',
    minWidth: 0,
    height: 25,
    paddingHorizontal: 6,
  },
  timer: {
    fontFamily: fonts.montserratBold,
    fontSize: 46,
    lineHeight: 56,
    color: colors.text,
    marginTop: 8,
    fontVariant: ['tabular-nums'],
  },
  caption: {
    fontFamily: fonts.montserratBold,
    fontSize: 11,
    color: colors.yellow,
    marginTop: 4,
  },
  info: {
    marginHorizontal: 4,
    paddingTop: 4,
    paddingBottom: 12,
  },
  actions: {
    marginHorizontal: 4,
    gap: 8,
    paddingVertical: 12,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 7,
  },
  grow: {
    flex: 1,
  },
  action: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
    paddingHorizontal: 11,
  },
  actionPrimary: {
    backgroundColor: colors.red,
    borderColor: colors.red,
  },
  actionText: {
    fontFamily: fonts.montserratSemiBold,
    fontSize: 12.5,
    color: colors.text,
  },
  empty: {
    fontFamily: fonts.montserrat,
    fontSize: 13,
    color: colors.textMuted,
  },
  // Estilos nuevos del diálogo de cobro; los estilos originales de M-06 no se alteran.
  cobroFondo: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
  },
  cobroPanel: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 14,
    padding: 16,
    gap: 10,
    backgroundColor: colors.surfaceAlt,
  },
  cobroTitulo: {
    fontFamily: fonts.montserratBold,
    fontSize: 18,
    color: colors.text,
  },
  cobroTexto: {
    fontFamily: fonts.montserrat,
    fontSize: 12,
    color: colors.text,
  },
  cobroTotal: {
    fontFamily: fonts.montserratBold,
    fontSize: 20,
    color: colors.text,
  },
  cobroEtiqueta: {
    fontFamily: fonts.montserratSemiBold,
    fontSize: 13,
    color: colors.text,
  },
  cobroEntrada: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    fontSize: 17,
  },
  cobroCambio: {
    fontFamily: fonts.montserratSemiBold,
    fontSize: 13,
    color: colors.green,
  },
  cobroAviso: {
    fontFamily: fonts.montserrat,
    fontSize: 11,
    color: colors.textMuted,
  },
});
