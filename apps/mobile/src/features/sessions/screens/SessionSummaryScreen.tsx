import React from 'react';
import { StyleSheet } from 'react-native';
import { PrimaryButton, SecondaryButton } from '../../../components/Buttons';
import { Card, SectionLabel } from '../../../components/Card';
import { InfoField } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors } from '../../../constants/theme';
import { useNavigation, useRouteParams } from '../../../navigation/NavigationContext';
import { notify } from '../../../utils/alerts';
import { money, pad2 } from '../../../utils/format';
import { registrarSesion } from '../services/sesionesApi';

export function SessionSummaryScreen() {
  const {
  consoleId,
  mode,
  optionIndex,
  controls,
  cotizacion,
  numeroConsola,
  tipoConsola,
  claveDesvelada,
} = useRouteParams('SessionSummary');
  const { goBack, navigate } = useNavigation();
  const [registrando, setRegistrando] = React.useState(false);
  const registroEnCurso = React.useRef(false);
  const label = !cotizacion
  ? 'Cotización no disponible'
  : cotizacion.modalidad === 'Abierto'
    ? 'Abierto'
    : `${cotizacion.modalidad} · ${
        cotizacion.duracionMinutos !== null
          ? `${cotizacion.duracionMinutos / 60} horas`
          : 'Duración no disponible'
      }`;
  const total = cotizacion?.total ?? null;
  const extras = cotizacion?.controlesExtra ?? 0;
  const precioAplicado = !cotizacion
  ? 'Cotización no disponible'
  : total !== null
    ? money(total)
    : cotizacion.precioHoraAplicado !== null
      ? `${money(cotizacion.precioHoraAplicado)} por hora${
          cotizacion.precioControlesExtra > 0
            ? ` + ${money(cotizacion.precioControlesExtra)} de controles extra`
            : ''
        }`
      : 'Precio no disponible';

  const iniciarSesion = async () => {
  if (registroEnCurso.current) return;
  if (!cotizacion) {
    notify('Error', 'No existe una cotización válida.');
    return;
  }
  // Tiempo fijo y Promoción se cobran antes de iniciar (M-07).
  // La desvelada ya se pagó, así que nunca pasa por aquí.
  if (cotizacion.requierePagoPrevio && !claveDesvelada) {
    navigate('SessionPayment', { cotizacion, numeroConsola, tipoConsola });
    return;
  }
  registroEnCurso.current = true;
  setRegistrando(true);
  try {
    const resultado = await registrarSesion({
  claveConsola: cotizacion.claveConsola,
  modalidad: cotizacion.modalidad,
  cantidadControles: cotizacion.cantidadControles,
  duracionMinutos: cotizacion.modalidad === 'Fijo' ? cotizacion.duracionMinutos : null,
  clavePromocion: cotizacion.modalidad === 'Promoción' ? cotizacion.clavePromocion : null,
  claveDesvelada: claveDesvelada ?? null,
});
    navigate('SessionActive', {
  consoleId: resultado.claveConsola,
  claveSesionJuego: resultado.claveSesionJuego,
});
  } catch (error) {
    notify(
      'No se pudo iniciar la sesión',
      error instanceof Error ? error.message : 'Error inesperado.'
    );
  } finally {
    registroEnCurso.current = false;
    setRegistrando(false);
  }
};
  return (
    <ScreenContainer title="Resumen de sesión">
      <Card style={styles.panel}>
        <SectionLabel>INFORMACIÓN REGISTRADA · SOLO LECTURA</SectionLabel>
        <InfoField
        label="Consola"
        value={
          numeroConsola !== undefined && tipoConsola
          ? `${pad2(numeroConsola)} · ${tipoConsola}`
          : 'Datos de consola no disponibles'
          }
          />
        <InfoField label="Modalidad" value={label} />
        <InfoField
        label="Controles"
        value={
          cotizacion
          ? `${cotizacion.controlesIncluidos} incluidos · ${cotizacion.controlesExtra} extra`
          : 'Cotización no disponible'
          }
          />
        <InfoField
        label="Precio aplicado"
        value={precioAplicado}
        valueColor={colors.green}
        />
        <InfoField
        label="Pago"
        value={
          !cotizacion
          ? 'Cotización no disponible'
          : claveDesvelada
          ? 'Cubierto por la desvelada'
          : cotizacion.requierePagoPrevio
          ? 'Previo requerido'
          : 'Según tiempo consumido'
        }
        valueColor={colors.yellow}
        />
      </Card>
      <PrimaryButton label="Editar configuración" onPress={goBack} style={{ marginTop: 0 }} />
      <SecondaryButton
      label={
      registrando
      ? 'Iniciando sesión...'
      : cotizacion?.requierePagoPrevio && !claveDesvelada
        ? 'Registrar pago'
        : 'Iniciar sesión'
      }
      onPress={iniciarSesion}
  />
    </ScreenContainer>
  );
}
const styles = StyleSheet.create({
  panel: {
    minHeight: 328,
    paddingTop: 13,
    marginBottom: 0,
  },
});
