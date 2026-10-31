import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card, SectionLabel } from '../../../components/Card';
import { InfoField } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation, useRouteParams } from '../../../navigation/NavigationContext';
import { money } from '../../../utils/format';
import { Cargando, ErrorCarga } from '../components/EstadoCarga';
import {
  fechaHoraLocal,
  mensajeError,
  obtenerCorte,
  type CorteDetalleDto,
} from '../services/cajaApi';

export function CutDetailScreen() {
  const { id } = useRouteParams('CutDetail');
  const clave = Number(id);
  const { goBack } = useNavigation();

  // undefined = cargando · null = no existe
  const [c, setC] = useState<CorteDetalleDto | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const control = new AbortController();
    setC(undefined);
    setError(null);

    obtenerCorte(clave, control.signal)
      .then(setC)
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setError(mensajeError(e, 'No se pudo cargar el corte.'));
      });

    return () => control.abort();
  }, [clave, intento]);

  if (error) {
    return (
      <ScreenContainer title="Detalle de corte">
        <ErrorCarga mensaje="No se pudo cargar el corte." detalle={error} onRetry={() => setIntento((n) => n + 1)} />
      </ScreenContainer>
    );
  }

  if (c === undefined) {
    return (
      <ScreenContainer title="Detalle de corte">
        <Cargando />
      </ScreenContainer>
    );
  }

  if (c === null) {
    return (
      <ScreenContainer title="Detalle de corte">
        <Text style={styles.sub}>Este corte no existe o fue eliminado.</Text>
        <PrimaryButton label="Volver al historial" onPress={goBack} />
      </ScreenContainer>
    );
  }

  const cerrada = c.estado === 'Cerrada';

  return (
    <ScreenContainer title="Detalle de corte">
      <Card style={styles.panel}>
        <SectionLabel>INFORMACIÓN REGISTRADA · SOLO LECTURA</SectionLabel>
        <InfoField
          label="Jornada"
          value={`${c.folio} · ${fechaHoraLocal(c.fechaHoraApertura)} – ${fechaHoraLocal(c.fechaHoraCierre)}`}
        />
        <InfoField label="Fondo inicial" value={money(c.fondoInicial)} />
        <InfoField label="Cobros" value={`${money(c.cobrosEfectivo)} en efectivo`} />
        <InfoField label="Transferencias" value={`${money(c.transferencias)} · separadas de efectivo`} />
        <InfoField label="Retiros" value={money(c.totalRetirado)} />
        <InfoField
          label="Efectivo esperado / contado"
          value={`${money(c.efectivoEsperado)} / ${money(c.efectivoContado)}`}
        />
        <InfoField
          label="Diferencia"
          value={`${c.diferencia > 0 ? '+' : ''}${money(c.diferencia)}`}
          valueColor={c.diferencia === 0 ? colors.text : c.diferencia < 0 ? colors.red : colors.yellow}
        />
        <InfoField
          label="Estado"
          value={cerrada ? 'Cerrada' : 'Precorte pendiente'}
          valueColor={cerrada ? colors.green : colors.yellow}
        />
      </Card>
      <PrimaryButton label="Volver al historial" onPress={goBack} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  panel: {
    minHeight: 380,
    paddingTop: 13,
  },
  sub: {
    fontFamily: fonts.lato,
    fontSize: 12,
    color: colors.textMuted,
  },
});
