import React from 'react';

import { PrimaryButton } from '../../../components/Buttons';
import { ListCard } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { useNavigation } from '../../../navigation/NavigationContext';
import { useDemoStore } from '../../../store/DemoStore';

export function CutHistoryScreen() {
  const { navigate } = useNavigation();
  const { cashCuts } = useDemoStore();

  return (
    <ScreenContainer title="Historial de cortes">
      {cashCuts.map((c) => (
        <ListCard
          key={c.id}
          title={c.id}
          description={c.label}
          badge={{ label: 'Cerrado', tone: 'green' }}
          onPress={() => navigate('CutDetail', { id: c.id })}
        />
      ))}
      <PrimaryButton label="Ver detalle de corte" onPress={() => navigate('CutDetail', { id: cashCuts[0].id })} />
    </ScreenContainer>
  );
}
