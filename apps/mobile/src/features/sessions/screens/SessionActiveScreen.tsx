import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View} from 'react-native';
import { Card } from '../../../components/Card';
import { InfoField } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { StatusBadge } from '../../../components/StatusBadge';
import { colors, fonts } from '../../../constants/theme';
import { useRouteParams } from '../../../navigation/NavigationContext';
import { clock, pad2 } from '../../../utils/format';
import { notify } from '../../../utils/alerts';
import { obtenerMonitoreoSesion, pausarSesion, reanudarSesion, type MonitoreoSesionRespuestaDto,} from '../services/sesionesApi';
export function SessionActiveScreen() {
const { consoleId, claveSesionJuego } = useRouteParams('SessionActive');
const [monitoreoApi, setMonitoreoApi] =
  useState<MonitoreoSesionRespuestaDto | null>(null);
const [errorMonitoreo, setErrorMonitoreo] =
  useState<string | null>(null);
const [accionEnCurso, setAccionEnCurso] = useState(false);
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
            {errorMonitoreo ?? 'Consultando sesión en el servidor...'}
          </Text>
        )}
      </View>
      {datos && !errorMonitoreo && (
        <Card style={styles.info}>
          <InfoField label="Consola" value={pad2(consoleId)} />
          <InfoField label="Modalidad" value={datos.modalidad} />
          <InfoField label="Estado" value={datos.estadoSesion} />
          <InfoField label="Pago" value="No verificado" />
        </Card>
      )}
<Card style={styles.actions}>
  {datos &&
  !errorMonitoreo &&
  ['Activa', 'Pausada'].includes(datos.estadoSesion) ? (
    <Pressable
      accessibilityRole="button"
      disabled={accionEnCurso}
      onPress={() => void alternarPausa()}
      style={({ pressed }) => [
        styles.action,
        (pressed || accionEnCurso) && { opacity: 0.6 },
      ]}
    >
      <Text style={styles.actionText}>
        {accionEnCurso
          ? 'Procesando...'
          : datos.estadoSesion === 'Pausada'
            ? 'Reanudar'
            : 'Pausar'}
      </Text>
    </Pressable>
  ) : (
    <Text style={styles.empty}>
      Acciones no disponibles.
    </Text>
  )}
</Card>
    </ScreenContainer>
  );
}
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
});