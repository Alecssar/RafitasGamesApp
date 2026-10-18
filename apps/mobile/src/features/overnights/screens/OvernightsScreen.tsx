import React from 'react';

import { PrimaryButton } from '../../../components/Buttons';
import { ListCard } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { useNavigation } from '../../../navigation/NavigationContext';
import { useDemoStore } from '../../../store/DemoStore';
import { overnightPaid, overnightPeople, overnightTotal } from '../../../utils/overnight';

export function OvernightsScreen() {
  const { navigate } = useNavigation();
  const { overnights, consoles } = useDemoStore();

  return (
    <ScreenContainer title="Desveladas">
      {overnights.map((o) => {
        const pending = overnightTotal(o, consoles) - overnightPaid(o) > 0;
        const n = o.consoles.length;
        return (
          <ListCard
            key={o.id}
            title={o.id}
            description={`${n} ${n === 1 ? 'consola' : 'consolas'} · ${overnightPeople(o)} personas · ${o.date}`}
            badge={pending ? { label: 'Saldo pendiente', tone: 'yellow' } : { label: 'Confirmada', tone: 'green' }}
            onPress={() => navigate('OvernightDetail', { id: o.id })}
          />
        );
      })}
      <PrimaryButton label="Nueva desvelada" onPress={() => navigate('NewOvernight')} />
    </ScreenContainer>
  );
}
