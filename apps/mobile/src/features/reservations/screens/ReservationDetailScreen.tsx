import React from 'react';
import { StyleSheet } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card, SectionLabel } from '../../../components/Card';
import { InfoField } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { TOLERANCE_MINUTES } from '../../../constants/business';
import { colors } from '../../../constants/theme';
import { useNavigation, useRouteParams } from '../../../navigation/NavigationContext';
import { useDemoStore } from '../../../store/DemoStore';
import { notify } from '../../../utils/alerts';
import { pad2 } from '../../../utils/format';

export function ReservationDetailScreen() {
  const { id } = useRouteParams('ReservationDetail');
  const { replace } = useNavigation();
  const { reservations, consoles, attendReservation } = useDemoStore();
  const r = reservations.find((x) => x.id === id)!;
  const c = consoles.find((x) => x.id === r.consoleId)!;
  const vigente = r.status === 'Vigente';

  const onAccept = () => {
    attendReservation(r.id);
    // El cliente llegó: se configura la sesión en la consola apartada.
    notify('Apartado aceptado', 'Configura la sesión para iniciar el juego.', () =>
      replace('SessionConfig', { consoleId: r.consoleId }),
    );
  };

  return (
    <ScreenContainer title="Detalle de apartado">
      <Card style={styles.panel}>
        <SectionLabel>INFORMACIÓN REGISTRADA · SOLO LECTURA</SectionLabel>
        <InfoField label="Cliente" value={r.client} />
        <InfoField label="Consola" value={`${pad2(c.id)} · ${c.type}`} />
        <InfoField label="Hora" value={`Hoy · ${r.time}`} />
        <InfoField label="Tolerancia" value={`${TOLERANCE_MINUTES} minutos`} />
        <InfoField label="Estado" value={r.status} valueColor={vigente ? colors.green : colors.yellow} />
      </Card>
      {vigente ? <PrimaryButton label="Aceptar apartado" onPress={onAccept} /> : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  panel: {
    minHeight: 328,
    paddingTop: 13,
  },
});
