import React from 'react';

import { PrimaryButton } from '../../../components/Buttons';
import { ListCard } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { mockCatalog } from '../../../data/mockData';
import { demoAction } from '../../../utils/alerts';

export function CatalogScreen() {
  return (
    <ScreenContainer title="Catálogo de artículos">
      {mockCatalog.map((a) => (
        <ListCard key={a.name} title={a.name} description={a.description} badge={{ label: 'Activo', tone: 'green' }} />
      ))}
      <PrimaryButton label="Administrar artículo" onPress={() => demoAction('Agregar tipo de artículo controlado')} />
    </ScreenContainer>
  );
}
