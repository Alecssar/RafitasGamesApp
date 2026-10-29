import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card } from '../../../components/Card';
import { KeyValueRow } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { useRouteParams } from '../../../navigation/NavigationContext';
import type { DesveladaDetalleApi } from '../../../types/desvelada';
import { money } from '../../../utils/format';
import { formatearFechaHora, obtenerDesveladaPorClave } from '../services/desveladasApi';

function resumenConsolas(d: DesveladaDetalleApi): string {
  const personas = d.consolas.reduce((suma, c) => suma + c.cantidadPersonas, 0);
  if (d.consolas.length === 1) {
    return `${personas} personas · ${d.consolas[0].tipoConsola}`;
  }
  return `${personas} personas · ${d.consolas.length} consolas`;
}

export function OvernightDetailScreen() {
  const { id } = useRouteParams('OvernightDetail');
  const clave = Number(id);

  // undefined = cargando · null = no existe
  const [d, setD] = useState<DesveladaDetalleApi | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    const control = new AbortController();
    setD(undefined);
    setError(null);

    obtenerDesveladaPorClave(clave, control.signal)
      .then(setD)
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setError(e instanceof Error ? e.message : 'No se pudo cargar la desvelada.');
      });

    return () => control.abort();
  }, [clave, intento]);

  if (error) {
    return (
      <ScreenContainer title="Detalle de desvelada">
        <View style={styles.centro}>
          <Text style={styles.mensaje}>No se pudo cargar la desvelada.</Text>
          <Text style={styles.sub}>{error}</Text>
          <PrimaryButton label="Reintentar" onPress={() => setIntento((n) => n + 1)} />
        </View>
      </ScreenContainer>
    );
  }

  if (d === undefined) {
    return (
      <ScreenContainer title="Detalle de desvelada">
        <View style={styles.centro}>
          <ActivityIndicator color={colors.red} />
          <Text style={styles.sub}>Cargando…</Text>
        </View>
      </ScreenContainer>
    );
  }

  if (d === null) {
    return (
      <ScreenContainer title="Detalle de desvelada">
        <Text style={styles.sub}>Esta desvelada no existe o fue eliminada.</Text>
      </ScreenContainer>
    );
  }

  const pagadaCompleta = d.saldo <= 0;
  const porcentaje = d.total > 0 ? Math.round((d.pagado / d.total) * 100) : 0;

  return (
    <ScreenContainer title="Detalle de desvelada">
      <Card flat style={styles.head}>
        <Text style={styles.folio}>
          Desvelada #{d.claveDesvelada} · {d.estadoDesvelada}
        </Text>
        <Text style={styles.sub}>Cliente: {d.nombreCliente}</Text>
        <Text style={styles.sub}>
          {resumenConsolas(d)} · {formatearFechaHora(d.fechaHoraProgramada)}
        </Text>
        <Text style={styles.total}>Importe total: {money(d.total)}</Text>
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.sectionTitle}>CONSOLAS</Text>
        {d.consolas.map((c) => (
          <KeyValueRow
            key={c.claveConsola}
            label={`Consola ${c.numeroConsola}`}
            value={`${c.tipoConsola} · ${c.cantidadPersonas} pers. · ${money(c.subtotal)}`}
          />
        ))}
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.sectionTitle}>RESUMEN DE PAGOS</Text>
        <KeyValueRow label="Pagado" value={money(d.pagado)} valueColor={colors.green} />
        <KeyValueRow
          label="Saldo restante"
          value={money(Math.max(0, d.saldo))}
          valueColor={pagadaCompleta ? colors.green : colors.yellow}
        />
        <Text style={[styles.note, { color: pagadaCompleta ? colors.green : colors.yellow }]}>
          {pagadaCompleta
            ? 'Completamente pagada'
            : d.pagado > 0
              ? `Pagado ${porcentaje} % del total`
              : 'Sin pagos registrados'}
        </Text>
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.sectionTitle}>HISTORIAL</Text>
        {d.pagos.map((p) => (
          <KeyValueRow
            key={p.clavePago}
            label={formatearFechaHora(p.fechaHoraPago)}
            value={`${money(p.montoPagado)} · ${p.metodoPago}${
              p.estadoVerificacionTransferencia ? ` · ${p.estadoVerificacionTransferencia}` : ''
            }`}
            valueColor={colors.green}
          />
        ))}
        {!pagadaCompleta ? (
          <KeyValueRow label="Pago restante" value="Aún pendiente" valueColor={colors.yellow} />
        ) : null}
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.actionTitle}>Acción disponible</Text>
        {pagadaCompleta ? (
          <View style={styles.paidBox}>
            <Feather name="check" size={20} color={colors.green} />
            <Text style={styles.paidText}>Sin saldo pendiente</Text>
          </View>
        ) : (
          // TODO: aquí va el botón "Solicitar pago restante" cuando exista el endpoint de pagos.
          <Text style={styles.sub}>El registro de pagos se habilitará al conectar el endpoint de pagos.</Text>
        )}
        <Text style={styles.foot}>Reprogramación: solo Dueño y según requisitos.</Text>
      </Card>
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
  head: {
    paddingHorizontal: 10,
    paddingVertical: 12,
    gap: 6,
  },
  folio: {
    fontFamily: fonts.latoBold,
    fontSize: 16,
    color: colors.text,
  },
  sub: {
    fontFamily: fonts.lato,
    fontSize: 12,
    color: colors.textMuted,
  },
  total: {
    fontFamily: fonts.latoBold,
    fontSize: 15,
    color: colors.text,
  },
  section: {
    paddingHorizontal: 10,
    paddingVertical: 12,
    gap: 8,
  },
  sectionTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 13,
    color: colors.text,
    marginBottom: 2,
  },
  note: {
    fontFamily: fonts.latoBold,
    fontSize: 11,
    marginTop: 2,
  },
  actionTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 11.5,
    color: '#C9CCD2',
  },
  paidBox: {
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.green,
    backgroundColor: colors.greenBg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    gap: 10,
  },
  paidText: {
    fontFamily: fonts.latoBold,
    fontSize: 16,
    color: colors.green,
  },
  foot: {
    fontFamily: fonts.lato,
    fontSize: 11,
    color: colors.textMuted,
  },
});