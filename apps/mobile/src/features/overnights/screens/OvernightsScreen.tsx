import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { ListCard } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation } from '../../../navigation/NavigationContext';
import type { DesveladaResumenApi } from '../../../types/desvelada';
import { formatearFechaHora, obtenerDesveladas } from '../services/desveladasApi';
import { exigirCajaAbierta } from '../../cash/services/cajaApi';

export function OvernightsScreen() {
  const { navigate } = useNavigation();
  const [lista, setLista] = useState<DesveladaResumenApi[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const control = new AbortController();
    setLista(null);
    setError(null);

    obtenerDesveladas(control.signal)
      .then(setLista)
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setError(e instanceof Error ? e.message : 'No se pudo cargar la lista.');
      });

    return () => control.abort();
  }, [intento]);

  return (
    <ScreenContainer title="Desveladas">
      {error ? (
        <View style={styles.centro}>
          <Text style={styles.mensaje}>No se pudieron cargar las desveladas.</Text>
          <Text style={styles.detalle}>{error}</Text>
          <PrimaryButton label="Reintentar" onPress={() => setIntento((n) => n + 1)} />
        </View>
      ) : lista === null ? (
        <View style={styles.centro}>
          <ActivityIndicator color={colors.red} />
          <Text style={styles.detalle}>Cargando desveladas…</Text>
        </View>
      ) : lista.length === 0 ? (
        <Text style={styles.detalle}>No hay desveladas de hoy. Con la caja cerrada no se muestran.</Text>
      ) : (
        lista.map((d) => {
          const n = d.totalConsolas;
          return (
            <ListCard
              key={d.claveDesvelada}
              title={`DES-${String(d.claveDesvelada).padStart(3, '0')}`}
              description={`${n} ${n === 1 ? 'consola' : 'consolas'} · ${d.totalPersonas} personas · ${formatearFechaHora(d.fechaHoraProgramada)}`}
               badge={
                d.estadoDesvelada === 'Confirmada'
                ? { label: 'Confirmada', tone: 'green' }
                : d.estadoDesvelada === 'Pendiente'
                ? { label: 'Pendiente', tone: 'yellow' }
               : { label: d.estadoDesvelada, tone: 'gray' }
              }
              onPress={() => navigate('OvernightDetail', { id: String(d.claveDesvelada) })}
            />
          );
        })
      )}

      <PrimaryButton
        label="Nueva desvelada"
        onPress={() => void exigirCajaAbierta().then((ok) => ok && navigate('NewOvernight'))}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centro: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 24,
  },
  mensaje: {
    fontFamily: fonts.latoBold,
    fontSize: 14,
    color: colors.text,
    textAlign: 'center',
  },
  detalle: {
    fontFamily: fonts.lato,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
  },
});