import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card, ListCard } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { confirmAction, notify } from '../../../utils/alerts';
import { money } from '../../../utils/format';
import { Cargando, ErrorCarga } from '../../cash/components/EstadoCarga';
import {
  mensajeError,
  obtenerTransferencias,
  verificarTransferencia,
  type TransferenciaDto,
} from '../../more/services/masApi';

export function TransfersScreen() {
  const [transfers, setTransfers] = useState<TransferenciaDto[] | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const control = new AbortController();
    setTransfers(undefined);
    setError(null);

    obtenerTransferencias(control.signal)
      .then(setTransfers)
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setError(mensajeError(e, 'No se pudieron cargar las transferencias.'));
      });

    return () => control.abort();
  }, [intento]);

  if (error) {
    return (
      <ScreenContainer title="Pagos / Transferencias">
        <ErrorCarga mensaje="No se pudieron cargar las transferencias." detalle={error} onRetry={() => setIntento((n) => n + 1)} />
      </ScreenContainer>
    );
  }

  if (transfers === undefined) {
    return (
      <ScreenContainer title="Pagos / Transferencias">
        <Cargando />
      </ScreenContainer>
    );
  }

  const onVerify = () => {
    const target =
      transfers.find((t) => t.clavePago === selected) ?? transfers.find((t) => t.estado === 'Pendiente');
    if (!target || target.estado !== 'Pendiente') {
      notify('Sin pendientes', 'Selecciona una transferencia pendiente para verificarla.');
      return;
    }
    confirmAction(
      'Verificar transferencia',
      `${target.folio} · ${money(target.montoPagado)}\nConfirma que el movimiento aparece en la cuenta.`,
      'Verificar',
      async () => {
        setGuardando(true);
        try {
          await verificarTransferencia(target.clavePago);
          setSelected(null);
          setIntento((n) => n + 1);
        } catch (e) {
          notify('No se pudo verificar', mensajeError(e, 'Intenta nuevamente.'));
        } finally {
          setGuardando(false);
        }
      }
    );
  };

  return (
    <ScreenContainer title="Pagos / Transferencias">
      {transfers.length === 0 ? (
        <Card flat style={styles.vacio}>
          <Text style={styles.vacioText}>
            No hay transferencias de la jornada actual. Solo se muestran las del día con la caja abierta.
          </Text>
        </Card>
      ) : (
        transfers.map((t) => (
          <ListCard
            key={t.clavePago}
            title={t.folio}
            description={`${t.descripcion} · ${money(t.montoPagado, 0)}`}
            badge={{ label: t.estado, tone: t.estado === 'Pendiente' ? 'yellow' : 'green' }}
            selected={selected === t.clavePago}
            onPress={() => setSelected((s) => (s === t.clavePago ? null : t.clavePago))}
          />
        ))
      )}
      <PrimaryButton
        label={guardando ? 'Verificando…' : 'Verificar transferencia'}
        disabled={guardando}
        onPress={onVerify}
      />
      <Text style={styles.note}>Toca una transferencia para seleccionarla. Sin comprobantes por imagen o archivo.</Text>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  note: {
    fontFamily: fonts.montserrat,
    fontSize: 11,
    color: colors.textSubtle,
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
