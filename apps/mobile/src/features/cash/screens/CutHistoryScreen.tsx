import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card, ListCard } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation } from '../../../navigation/NavigationContext';
import { money } from '../../../utils/format';
import { Cargando, ErrorCarga } from '../components/EstadoCarga';
import {
  fechaHoraLocal,
  mensajeError,
  obtenerHistorialCortes,
  type CorteResumenDto,
} from '../services/cajaApi';

export function CutHistoryScreen() {
  const { navigate } = useNavigation();

  const [cortes, setCortes] = useState<CorteResumenDto[] | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const control = new AbortController();
    setCortes(undefined);
    setError(null);

    obtenerHistorialCortes(control.signal)
      .then(setCortes)
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setError(mensajeError(e, 'No se pudo cargar el historial.'));
      });

    return () => control.abort();
  }, [intento]);

  if (error) {
    return (
      <ScreenContainer title="Historial de cortes">
        <ErrorCarga mensaje="No se pudo cargar el historial." detalle={error} onRetry={() => setIntento((n) => n + 1)} />
      </ScreenContainer>
    );
  }

  if (cortes === undefined) {
    return (
      <ScreenContainer title="Historial de cortes">
        <Cargando />
      </ScreenContainer>
    );
  }

  if (cortes.length === 0) {
    return (
      <ScreenContainer title="Historial de cortes">
        <Card flat style={styles.vacio}>
          <Text style={styles.vacioText}>Todavía no hay cortes cerrados.</Text>
        </Card>
      </ScreenContainer>
    );
  }

  const descripcion = (c: CorteResumenDto): string => {
    const diferencia =
      c.diferencia === 0 ? 'cuadra' : `${c.diferencia > 0 ? '+' : ''}${money(c.diferencia)}`;
    return `Jornada #${c.claveJornada} · cerrada ${fechaHoraLocal(c.fechaHoraCierre)} · Diferencia: ${diferencia}`;
  };

  return (
    <ScreenContainer title="Historial de cortes">
      {cortes.map((c) => (
        <ListCard
          key={c.claveCorte}
          title={c.folio}
          description={descripcion(c)}
          badge={{ label: 'Cerrado', tone: 'green' }}
          onPress={() => navigate('CutDetail', { id: String(c.claveCorte) })}
        />
      ))}
      <PrimaryButton
        label="Ver detalle de corte"
        onPress={() => navigate('CutDetail', { id: String(cortes[0].claveCorte) })}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  vacio: {
    paddingHorizontal: 12,
    paddingVertical: 16,
  },
  vacioText: {
    fontFamily: fonts.lato,
    fontSize: 12.5,
    color: colors.textMuted,
  },
});
