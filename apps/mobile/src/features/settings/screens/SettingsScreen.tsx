import React from 'react';

import { ListCard } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { useNavigation } from '../../../navigation/NavigationContext';

export function SettingsScreen() {
  const { navigate } = useNavigation();
  return (
    <ScreenContainer title="Configuración" titleFont="lato">
      <ListCard
        titleFont="lato"
        title="Tarifas y cargos"
        description="Vigencias y controles extra"
        badge={{ label: 'Configurar', tone: 'yellow' }}
        onPress={() => navigate('Rates')}
      />
      <ListCard
        titleFont="lato"
        title="Promociones"
        description="Vigentes por tipo de consola"
        badge={{ label: 'Configurar', tone: 'green' }}
        onPress={() => navigate('Promotions')}
      />
      <ListCard
        titleFont="lato"
        title="Catálogo de artículos"
        description="Tipos de equipo administrables"
        badge={{ label: 'Configurar', tone: 'green' }}
        onPress={() => navigate('Catalog')}
      />
      <ListCard
        titleFont="lato"
        title="Seguridad y claves"
        description="Dueño y Encargado"
        badge={{ label: 'Restringido', tone: 'red' }}
        onPress={() => navigate('Security')}
      />
    </ScreenContainer>
  );
}
