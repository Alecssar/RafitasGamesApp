import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card, SectionLabel } from '../../../components/Card';
import { InfoField } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation, useRouteParams } from '../../../navigation/NavigationContext';
import { notify } from '../../../utils/alerts';
import { pad2 } from '../../../utils/format';
import { Cargando, ErrorCarga } from '../../cash/components/EstadoCarga';
import {
  atenderApartado,
  diaLocal,
  horaLocal,
  mensajeError,
  obtenerApartado,
  type ApartadoDto,
} from '../../more/services/masApi';

export function ReservationDetailScreen() {
  const { id } = useRouteParams('ReservationDetail');
  const clave = Number(id);
  const { replace } = useNavigation();

  // undefined = cargando · null = no existe
  const [r, setR] = useState<ApartadoDto | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const control = new AbortController();
    setR(undefined);
    setError(null);

    obtenerApartado(clave, control.signal)
      .then(setR)
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setError(mensajeError(e, 'No se pudo cargar el apartado.'));
      });

    return () => control.abort();
  }, [clave, intento]);

  if (error) {
    return (
      <ScreenContainer title="Detalle de apartado">
        <ErrorCarga mensaje="No se pudo cargar el apartado." detalle={error} onRetry={() => setIntento((n) => n + 1)} />
      </ScreenContainer>
    );
  }

  if (r === undefined) {
    return (
      <ScreenContainer title="Detalle de apartado">
        <Cargando />
      </ScreenContainer>
    );
  }

  if (r === null) {
    return (
      <ScreenContainer title="Detalle de apartado">
        <Text style={styles.sub}>Este apartado no existe o fue eliminado.</Text>
      </ScreenContainer>
    );
  }

  const vigente = r.estado === 'Vigente';
  const tipo = r.tipoConsola.replace('Xbox ', '');

  const onAccept = async () => {
    setGuardando(true);
    try {
      await atenderApartado(r.claveApartado);
      // El cliente llegó: se configura la sesión en la consola apartada.
      notify('Apartado aceptado', 'Configura la sesión para iniciar el juego.', () =>
        replace('SessionConfig', { consoleId: r.claveConsola })
      );
    } catch (e) {
      notify('No se pudo aceptar el apartado', mensajeError(e, 'Intenta nuevamente.'));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScreenContainer title="Detalle de apartado">
      <Card style={styles.panel}>
        <SectionLabel>INFORMACIÓN REGISTRADA · SOLO LECTURA</SectionLabel>
        <InfoField label="Cliente" value={r.nombreCliente} />
        <InfoField label="Teléfono" value={r.telefonoCliente} />
        <InfoField label="Consola" value={`${pad2(r.numeroConsola)} · ${tipo}`} />
        <InfoField label="Hora" value={`${diaLocal(r.fechaHoraReservada)} · ${horaLocal(r.fechaHoraReservada)}`} />
        <InfoField label="Tolerancia" value={`${r.toleranciaMinutos} minutos`} />
        <InfoField label="Estado" value={r.estado} valueColor={vigente ? colors.green : colors.yellow} />
      </Card>
      {vigente ? (
        <PrimaryButton label={guardando ? 'Aceptando…' : 'Aceptar apartado'} disabled={guardando} onPress={onAccept} />
      ) : null}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  panel: {
    minHeight: 328,
    paddingTop: 13,
  },
  sub: {
    fontFamily: fonts.lato,
    fontSize: 12,
    color: colors.textMuted,
  },
});
