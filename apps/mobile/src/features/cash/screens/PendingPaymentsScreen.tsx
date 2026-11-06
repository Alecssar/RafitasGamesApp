import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Card, ListCard } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation } from '../../../navigation/NavigationContext';
import type { DesveladaResumenApi } from '../../../types/desvelada';
import { money } from '../../../utils/format';
import { formatearFechaHora, obtenerDesveladas } from '../../overnights/services/desveladasApi';
import { Cargando, ErrorCarga } from '../components/EstadoCarga';
import { mensajeError } from '../services/cajaApi';

/**
 * Entrada a M-07 (Registrar pago) desde Caja.
 * Muestra solo las desveladas que todavía deben algo; al elegir una se abre el
 * registro de pago, que decide solo si es pago completo, anticipo o restante.
 */
export function PendingPaymentsScreen() {
  const { navigate } = useNavigation();
  const [pendientes, setPendientes] = useState<DesveladaResumenApi[] | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  useEffect(() => {
    const control = new AbortController();
    setPendientes(undefined);
    setError(null);
    obtenerDesveladas(control.signal)
      .then((lista) => setPendientes(lista.filter((d) => d.saldo > 0)))
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setError(mensajeError(e, 'No se pudieron cargar las desveladas.'));
      });
    return () => control.abort();
  }, [intento]);
  const titulo = 'Cobrar desvelada';
  if (error) {
    return (
      <ScreenContainer title={titulo}>
        <ErrorCarga mensaje="No se pudieron cargar las desveladas." detalle={error} onRetry={() => setIntento((n) => n + 1)} />
      </ScreenContainer>
    );
  }
  if (pendientes === undefined) {
    return (
      <ScreenContainer title={titulo}>
        <Cargando />
      </ScreenContainer>
    );
  }
  return (
    <ScreenContainer title={titulo}>
      <Text style={styles.muted}>Desveladas con saldo pendiente. Elige una para registrar su pago.</Text>
      {pendientes.length === 0 ? (
        <Card flat style={styles.vacio}>
          <Text style={styles.vacioText}>No hay desveladas pendientes de pago.</Text>
        </Card>
      ) : (
        pendientes.map((d) => (
          <ListCard
            key={d.claveDesvelada}
            title={`DES-${String(d.claveDesvelada).padStart(3, '0')}`}
            description={`${d.nombreCliente} · ${formatearFechaHora(d.fechaHoraProgramada)} · Total ${money(d.total)} · Saldo ${money(d.saldo)}`}
            badge={d.pagado > 0 ? { label: 'Con anticipo', tone: 'yellow' } : { label: 'Sin pago', tone: 'red' }}
            onPress={() =>
            navigate('RegisterPayment', {
              origen: 'desvelada',
              overnightId: String(d.claveDesvelada),
            })
          }
          />
        ))
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  muted: {
    fontFamily: fonts.lato,
    fontSize: 11.5,
    color: colors.textMuted,
    marginBottom: 4,
  },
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
