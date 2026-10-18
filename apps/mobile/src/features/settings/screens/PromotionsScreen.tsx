import React from 'react';

import { PrimaryButton } from '../../../components/Buttons';
import { ListCard } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { PROMOTIONS } from '../../../constants/business';
import { demoAction } from '../../../utils/alerts';
import { money } from '../../../utils/format';

export function PromotionsScreen() {
  const promoS = PROMOTIONS.filter((p) => p.type === 'Series S')
    .map((p) => `${p.hours} h = ${money(p.price, 0)}`)
    .join(' · ');
  // Series X no tiene promoción confirmada; el Dueño puede crear promociones futuras.
  const hasPromoX = PROMOTIONS.some((p) => p.type === 'Series X');

  return (
    <ScreenContainer title="Promociones">
      <ListCard title="PROMO S" description={`Promoción vigente Series S · ${promoS}`} badge={{ label: 'Vigente', tone: 'green' }} />
      <ListCard
        title="PROMO X"
        description={hasPromoX ? 'Promoción vigente Series X' : 'Sin promoción vigente Series X'}
        badge={hasPromoX ? { label: 'Vigente', tone: 'green' } : { label: 'Sin vigente', tone: 'gray' }}
      />
      <ListCard title="PROMO HIST." description="Preservar precios anteriores" badge={{ label: 'Histórica', tone: 'yellow' }} />
      <PrimaryButton label="Configurar promoción" onPress={() => demoAction('Configurar promoción (Series S / X)')} />
    </ScreenContainer>
  );
}
