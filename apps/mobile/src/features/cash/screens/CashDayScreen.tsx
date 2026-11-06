import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '../../../components/Buttons';
import { Card } from '../../../components/Card';
import { FormInput, KeyValueRow } from '../../../components/Fields';
import { MoneyStat } from '../../../components/MoneyStat';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation } from '../../../navigation/NavigationContext';
import { notify } from '../../../utils/alerts';
import { money } from '../../../utils/format';
import { Cargando, ErrorCarga } from '../components/EstadoCarga';
import {
  fechaHoraLocal,
  leerMonto,
  mensajeError,
  obtenerPrecortePendiente,
  obtenerResumenCaja,
  registrarRetiro,
  type CorteDetalleDto,
  type ResumenCajaDto,
} from '../services/cajaApi';

export function CashDayScreen() {
  const { navigate } = useNavigation();

  // undefined = cargando · null = no hay jornada abierta
  const [resumen, setResumen] = useState<ResumenCajaDto | null | undefined>(undefined);
  const [precorte, setPrecorte] = useState<CorteDetalleDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  // Formulario de retiro
  const [mostrarRetiro, setMostrarRetiro] = useState(false);
  const [montoTexto, setMontoTexto] = useState('');
  const [motivo, setMotivo] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const control = new AbortController();
    setResumen(undefined);
    setError(null);

    obtenerResumenCaja(control.signal)
      .then(async (datos) => {
        // Si ya hay precorte pendiente, ya no se permiten retiros.
        const pendiente = datos ? await obtenerPrecortePendiente(control.signal) : null;
        if (control.signal.aborted) return;
        setPrecorte(pendiente);
        setResumen(datos);
      })
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setError(mensajeError(e, 'No se pudo cargar la caja.'));
      });

    return () => control.abort();
  }, [intento]);

  const onRegistrarRetiro = async () => {
    const monto = leerMonto(montoTexto);
    if (!(monto > 0)) return notify('Monto inválido', 'Captura el monto del retiro.');
    if (!motivo.trim()) return notify('Motivo', 'El motivo del retiro es obligatorio.');

    setGuardando(true);
    try {
      await registrarRetiro(monto, motivo.trim());
      setMontoTexto('');
      setMotivo('');
      setMostrarRetiro(false);
      notify('Retiro registrado', `Se registró un retiro de ${money(monto)}.`);
      setIntento((n) => n + 1);
    } catch (e) {
      notify('No se pudo registrar el retiro', mensajeError(e, 'Intenta nuevamente.'));
    } finally {
      setGuardando(false);
    }
  };

  if (error) {
    return (
      <ScreenContainer title="Jornada / Caja" titleFont="lato">
        <ErrorCarga mensaje="No se pudo cargar la caja." detalle={error} onRetry={() => setIntento((n) => n + 1)} />
      </ScreenContainer>
    );
  }

  if (resumen === undefined) {
    return (
      <ScreenContainer title="Jornada / Caja" titleFont="lato">
        <Cargando />
      </ScreenContainer>
    );
  }

  // Sin jornada abierta: solo se puede abrir una nueva o ver cortes anteriores.
  if (resumen === null) {
    return (
      <ScreenContainer title="Jornada / Caja" titleFont="lato">
        <Card flat style={styles.section}>
          <Text style={styles.sectionTitle}>No hay una jornada abierta</Text>
          <Text style={styles.muted}>Abre la jornada para registrar cobros, retiros y el corte del día.</Text>
          <View style={{ gap: 10, marginTop: 10 }}>
            <PrimaryButton label="Abrir jornada" onPress={() => navigate('OpenDay')} />
            <SecondaryButton label="Historial de cortes" onPress={() => navigate('CutHistory')} />
          </View>
        </Card>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer title="Jornada / Caja" titleFont="lato">
      <View style={styles.grid}>
        <View style={styles.row}>
          <MoneyStat label="Efectivo esperado" value={money(resumen.efectivoEsperado)} note={{ label: 'Disponible en caja', tone: 'green' }} />
          <MoneyStat label="Transferencias" value={money(resumen.transferencias)} note={{ label: 'Registro separado', tone: 'yellow' }} />
        </View>
        <View style={styles.row}>
          <MoneyStat label="Total retirado" value={money(resumen.totalRetirado)} note={{ label: 'Retiros válidos', tone: 'orange' }} />
          <MoneyStat label="N.º de retiros" value={String(resumen.numeroRetiros)} note={{ label: 'Movimientos', tone: 'red' }} />
        </View>
      </View>

      <Card flat style={styles.section}>
        <Text style={styles.sectionTitle}>Resumen de la jornada</Text>
        <Text style={styles.muted}>Abierta: {fechaHoraLocal(resumen.fechaHoraApertura)}</Text>
        <View style={styles.rows}>
          <KeyValueRow label="Fondo inicial" value={money(resumen.fondoInicial)} />
          <KeyValueRow label="Cobros en efectivo" value={money(resumen.cobrosEfectivo)} valueColor={colors.green} />
          <KeyValueRow label="Retiros acumulados" value={money(-resumen.totalRetirado)} valueColor={colors.orange} />
        </View>
      </Card>

      <Pressable
        onPress={() => navigate('OpenDay')}
        accessibilityRole="button"
        accessibilityLabel="Conteo inicial registrado. Ver registro de apertura"
        style={({ pressed }) => [styles.countCard, pressed && { backgroundColor: '#1C1D22' }]}
      >
        <View style={styles.countHead}>
          <Text style={styles.countTitle}>Conteo inicial</Text>
          <Text style={styles.countState}>Registrado</Text>
        </View>
        <Text style={styles.countMuted}>Capturado al abrir la jornada · Solo lectura</Text>
        <Text style={styles.countItems}>{resumen.conteoInicial.map((a) => a.nombre).join(' · ')}</Text>
        <Text style={styles.countHint}>Detalle disponible desde el registro de apertura</Text>
      </Pressable>

      <Card flat style={styles.section}>
        <Text style={[styles.sectionTitle, { color: '#C9CCD2', fontFamily: fonts.latoBold }]}>Acciones disponible de la jornada</Text>
        <View style={{ gap: 10, marginTop: 8 }}>
          {precorte ? (
            <>
              <Text style={styles.countHint}>
                Precorte {precorte.folio} enviado. Ya no se pueden registrar retiros; falta que el dueño cierre la jornada.
              </Text>
              <PrimaryButton
                label="Revisar precorte / Cierre"
                onPress={() => navigate('CutReview', { counted: precorte.efectivoContado, physical: [] })}
              />
              {/* Si hubo que finalizar sesiones después del precorte, se vuelve a generar (reemplaza al anterior). */}
              <SecondaryButton label="Rehacer precorte" onPress={() => navigate('PreCut')} />
            </>
          ) : (
            <>
              <PrimaryButton label="Preparar precorte" onPress={() => navigate('PreCut')} />
              <SecondaryButton label="Cobrar desvelada" onPress={() => navigate('PendingPayments')} />
              <SecondaryButton
                label={mostrarRetiro ? 'Cancelar retiro' : 'Registrar retiro (según corresponda)'}
                onPress={() => setMostrarRetiro((v) => !v)}
              />
              {mostrarRetiro ? (
                <View style={styles.retiro}>
                  <FormInput label="Monto a retirar" value={montoTexto} onChangeText={setMontoTexto} keyboardType="decimal-pad" placeholder="$0.00" />
                  <FormInput label="Motivo" value={motivo} onChangeText={setMotivo} placeholder="Ej. Compra de pilas" />
                  <Text style={styles.countHint}>Disponible en caja: {money(resumen.efectivoEsperado)}</Text>
                  <PrimaryButton
                    label={guardando ? 'Guardando…' : 'Confirmar retiro'}
                    disabled={guardando}
                    onPress={onRegistrarRetiro}
                  />
                </View>
              ) : null}
            </>
          )}
          <SecondaryButton label="Historial de cortes" onPress={() => navigate('CutHistory')} />
        </View>
      </Card>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  grid: {
    gap: 10,
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  section: {
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  sectionTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 12.5,
    color: colors.text,
  },
  muted: {
    fontFamily: fonts.lato,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 4,
  },
  rows: {
    gap: 6,
    marginTop: 8,
  },
  countCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 12,
    marginHorizontal: 4,
    gap: 7,
  },
  countHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  countTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 12.5,
    color: colors.green,
  },
  countState: {
    fontFamily: fonts.lato,
    fontSize: 11.5,
    color: colors.green,
  },
  countMuted: {
    fontFamily: fonts.lato,
    fontSize: 11,
    color: colors.textMuted,
  },
  countItems: {
    fontFamily: fonts.lato,
    fontSize: 11.5,
    color: colors.text,
  },
  countHint: {
    fontFamily: fonts.lato,
    fontSize: 10,
    color: colors.yellow,
  },
  retiro: {
    gap: 8,
    paddingHorizontal: 4,
  },
});
