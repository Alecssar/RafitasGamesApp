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

export function SessionSummaryScreen() {
  const {
  consoleId,
  mode,
  optionIndex,
  controls,
  cotizacion,
  numeroConsola,
  tipoConsola,} = useRouteParams('SessionSummary');
  const { goBack } = useNavigation();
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
          : cotizacion.requierePagoPrevio
          ? 'Previo requerido'
          : 'Según tiempo consumido'
        }
        valueColor={colors.yellow}
        />
      </Card>
      <PrimaryButton label="Editar configuración" onPress={goBack} style={{ marginTop: 0 }} />
      <SecondaryButton label="Registrar pago"
      onPress={() =>
        notify(
          'Registro pendiente',
          'El registro real de pagos y sesiones todavía no está integrado.'
        )
        }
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
