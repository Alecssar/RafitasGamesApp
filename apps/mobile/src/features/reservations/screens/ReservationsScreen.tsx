import React from 'react';

import { PrimaryButton } from '../../../components/Buttons';
import { ListCard } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { useNavigation } from '../../../navigation/NavigationContext';
import { useDemoStore } from '../../../store/DemoStore';
import { pad2 } from '../../../utils/format';

export function ReservationsScreen() {
  const { navigate } = useNavigation();
  const { reservations } = useDemoStore();

  return (
    <ScreenContainer title="Apartados">
      {reservations.map((r) => (
        <ListCard
          key={r.id}
          title={r.id}
          description={
            r.status === 'Vigente'
              ? `Consola ${pad2(r.consoleId)} · ${r.time} · Hoy`
              : `Consola ${pad2(r.consoleId)} · Atendido`
          }
          badge={{ label: r.status, tone: r.status === 'Vigente' ? 'green' : 'yellow' }}
          onPress={() => navigate('ReservationDetail', { id: r.id })}
        />
      ))}
      <PrimaryButton label="Nuevo apartado" onPress={() => navigate('NewReservation')} />
    </ScreenContainer>
  );
}
