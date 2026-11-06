import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card, ListCard } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation } from '../../../navigation/NavigationContext';
import { pad2 } from '../../../utils/format';
import { Cargando, ErrorCarga } from '../../cash/components/EstadoCarga';
import { exigirCajaAbierta } from '../../cash/services/cajaApi';
import {
  diaLocal,
  horaLocal,
  mensajeError,
  obtenerApartados,
  type ApartadoDto,
} from '../../more/services/masApi';

export function ReservationsScreen() {
  const { navigate } = useNavigation();

  const [apartados, setApartados] = useState<ApartadoDto[] | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const control = new AbortController();
    setApartados(undefined);
    setError(null);

    obtenerApartados(control.signal)
      .then(setApartados)
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setError(mensajeError(e, 'No se pudieron cargar los apartados.'));
      });

    return () => control.abort();
  }, [intento]);

  if (error) {
    return (
      <ScreenContainer title="Apartados">
        <ErrorCarga mensaje="No se pudieron cargar los apartados." detalle={error} onRetry={() => setIntento((n) => n + 1)} />
      </ScreenContainer>
    );
  }

  if (apartados === undefined) {
    return (
      <ScreenContainer title="Apartados">
        <Cargando />
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer title="Apartados">
      {apartados.length === 0 ? (
        <Card flat style={styles.vacio}>
          <Text style={styles.vacioText}>No hay apartados de hoy. Con la caja cerrada no se muestran.</Text>
        </Card>
      ) : (
        apartados.map((a) => {
          const vigente = a.estado === 'Vigente';
          return (
            <ListCard
              key={a.claveApartado}
              title={a.folio}
              description={
                vigente
                  ? `Consola ${pad2(a.numeroConsola)} · ${horaLocal(a.fechaHoraReservada)} · ${diaLocal(a.fechaHoraReservada)}`
                  : `Consola ${pad2(a.numeroConsola)} · ${a.estado}`
              }
              badge={{ label: a.estado, tone: vigente ? 'green' : 'yellow' }}
              onPress={() => navigate('ReservationDetail', { id: String(a.claveApartado) })}
            />
          );
        })
      )}
      <PrimaryButton
        label="Nuevo apartado"
        onPress={() => void exigirCajaAbierta().then((ok) => ok && navigate('NewReservation'))}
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
