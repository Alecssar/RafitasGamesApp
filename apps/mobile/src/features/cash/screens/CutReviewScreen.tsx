import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card } from '../../../components/Card';
import { KeyValueRow } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation } from '../../../navigation/NavigationContext';
import { confirmAction, notify } from '../../../utils/alerts';
import { money } from '../../../utils/format';
import { Cargando, ErrorCarga } from '../components/EstadoCarga';
import {
  confirmarCierre,
  mensajeError,
  obtenerPrecortePendiente,
  type CorteDetalleDto,
} from '../services/cajaApi';

export function CutReviewScreen() {
  const { popThenNavigate, goBack } = useNavigation();

  // undefined = cargando · null = no hay precorte pendiente
  const [corte, setCorte] = useState<CorteDetalleDto | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [cerrando, setCerrando] = useState(false);

  useEffect(() => {
    const control = new AbortController();
    setCorte(undefined);
    setError(null);

    obtenerPrecortePendiente(control.signal)
      .then(setCorte)
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setError(mensajeError(e, 'No se pudo cargar el precorte.'));
      });

    return () => control.abort();
  }, [intento]);

  const titulo = 'Revisión precorte / Cierre oficial';

  if (error) {
    return (
      <ScreenContainer title={titulo}>
        <ErrorCarga mensaje="No se pudo cargar el precorte." detalle={error} onRetry={() => setIntento((n) => n + 1)} />
      </ScreenContainer>
    );
  }

  if (corte === undefined) {
    return (
      <ScreenContainer title={titulo}>
        <Cargando />
      </ScreenContainer>
    );
  }

  if (corte === null) {
    return (
      <ScreenContainer title={titulo}>
        <Card flat style={styles.section}>
          <Text style={styles.blockTitle}>No hay un precorte pendiente</Text>
          <Text style={styles.muted}>Genera el precorte desde la caja antes de cerrar la jornada.</Text>
        </Card>
        <PrimaryButton label="Volver" onPress={goBack} />
      </ScreenContainer>
    );
  }

  const diff = corte.diferencia;

  // El cierre oficial corresponde únicamente al Dueño.
  const onClose = () =>
    confirmAction(
      'Confirmar cierre oficial',
      'Se registrará el corte y se cerrará la jornada. Esta acción es exclusiva del Dueño.',
      'Cerrar jornada',
      async () => {
        setCerrando(true);
        try {
          const cerrado = await confirmarCierre(corte.claveCorte);
          notify('Jornada cerrada', `Corte ${cerrado.folio} registrado correctamente.`, () =>
            popThenNavigate(2, 'CutHistory')
          );
        } catch (e) {
          notify('No se pudo cerrar la jornada', mensajeError(e, 'Intenta nuevamente.'));
        } finally {
          setCerrando(false);
        }
      }
    );

  return (
    <ScreenContainer title={titulo}>
      <View style={{ marginTop: -18, gap: 10 }}>
        <Card flat style={styles.section}>
          <Text style={styles.blockTitle}>PRECORTE · REVISIÓN DEL DUEÑO</Text>
          <Text style={styles.muted}>{corte.folio} · Resumen generado · Solo lectura</Text>
        </Card>

        <Card flat style={styles.section}>
          <Text style={styles.blockTitle}>BALANCE DE EFECTIVO</Text>
          <KeyValueRow label="Efectivo esperado" value={money(corte.efectivoEsperado)} valueColor={colors.green} />
          <KeyValueRow label="Efectivo contado" value={money(corte.efectivoContado)} />
          <KeyValueRow
            label="Diferencia"
            value={`${diff > 0 ? '+' : ''}${money(diff)}`}
            valueColor={diff === 0 ? colors.green : diff < 0 ? colors.red : colors.yellow}
          />
          <KeyValueRow label="Transferencias" value={money(corte.transferencias)} valueColor={colors.yellow} />
          <KeyValueRow label="Retiros" value={money(corte.totalRetirado)} valueColor={colors.orange} />
        </Card>

        <Card flat style={styles.section}>
          <Text style={styles.blockTitle}>CONTEO FINAL · REGISTRADO</Text>
          {corte.conteo.map((a) => (
            <KeyValueRow
              key={a.claveTipoArticulo}
              label={a.nombre}
              value={`${a.cantidadSistema} sistema · ${a.cantidadFisica} físico`}
              valueColor={a.diferencia === 0 ? colors.green : colors.yellow}
            />
          ))}
          <Text style={styles.muted}>Revisar diferencias sin recapturar conteo.</Text>
        </Card>

        <View style={styles.owner}>
          <Text style={styles.ownerTitle}>CIERRE OFICIAL · SOLO DUEÑO</Text>
          <Text style={styles.ownerText}>La revisión no realiza el cierre automáticamente.</Text>
        </View>

        <PrimaryButton
          label={cerrando ? 'Cerrando…' : 'Confirmar cierre oficial'}
          disabled={cerrando}
          onPress={onClose}
          labelStyle={{ fontFamily: fonts.latoBold, fontSize: 14 }}
        />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 10,
    paddingVertical: 11,
    gap: 6,
  },
  blockTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 13,
    color: colors.text,
  },
  muted: {
    fontFamily: fonts.lato,
    fontSize: 11.5,
    color: colors.textMuted,
  },
  owner: {
    minHeight: 68,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.yellow,
    backgroundColor: '#3A2E1A',
    paddingHorizontal: 10,
    paddingVertical: 10,
    gap: 4,
  },
  ownerTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 13,
    color: colors.yellow,
  },
  ownerText: {
    fontFamily: fonts.lato,
    fontSize: 11,
    color: colors.text,
  },
});
