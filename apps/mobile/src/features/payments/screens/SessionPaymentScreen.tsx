import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton, SecondaryButton } from '../../../components/Buttons';
import { Card, SectionLabel } from '../../../components/Card';
import { InfoField } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation, useRouteParams } from '../../../navigation/NavigationContext';
import { notify } from '../../../utils/alerts';
import { money, pad2 } from '../../../utils/format';
import { registrarSesion } from '../../sessions/services/sesionesApi';

type Metodo = 'Efectivo' | 'Transferencia';

/**
 * M-07 · Registrar pago previo de una sesión (Tiempo fijo / Promoción).
 * El cobro y el inicio de la sesión se hacen en una sola llamada a la API:
 * con efectivo la sesión arranca de inmediato; con transferencia queda
 * pendiente hasta que el dueño la verifique en Pagos / Transferencias.
 */
export function SessionPaymentScreen() {
  const { cotizacion, numeroConsola, tipoConsola } = useRouteParams('SessionPayment');
  const { goBack, replace, switchTab } = useNavigation();

  const importe = cotizacion.montoAnticipo ?? cotizacion.precioBase ?? 0;
  const [metodo, setMetodo] = useState<Metodo>('Efectivo');
  const [recibidoTexto, setRecibidoTexto] = useState(String(importe));
  const [guardando, setGuardando] = useState(false);
  const enCurso = useRef(false);

  const recibido = Number(recibidoTexto) || 0;
  const cambio = Math.max(0, recibido - importe);
  const consola =
    numeroConsola !== undefined ? `Consola ${pad2(numeroConsola)}${tipoConsola ? ` · ${tipoConsola}` : ''}` : 'Consola';
  const detalle =
    cotizacion.modalidad === 'Promoción'
      ? 'Promoción'
      : `Tiempo fijo · ${cotizacion.duracionMinutos ? cotizacion.duracionMinutos / 60 : '?'} h`;

  const registrar = async () => {
    if (enCurso.current) return;
    if (metodo === 'Efectivo' && recibido < importe) {
      notify('Monto insuficiente', `El cobro es de ${money(importe)}.`);
      return;
    }
    enCurso.current = true;
    setGuardando(true);
    try {
      const r = await registrarSesion({
        claveConsola: cotizacion.claveConsola,
        modalidad: cotizacion.modalidad as 'Fijo' | 'Promoción',
        cantidadControles: cotizacion.cantidadControles,
        // Fijo manda la duración; Promoción manda solo la promoción (su duración ya está en ella).
        duracionMinutos: cotizacion.modalidad === 'Fijo' ? cotizacion.duracionMinutos : null,
        clavePromocion: cotizacion.modalidad === 'Promoción' ? cotizacion.clavePromocion : null,
        metodoPago: metodo,
      });
      if (r.estadoSesion === 'PendientePago') {
        notify(
          'Pago registrado',
          'La transferencia quedó pendiente. La sesión inicia cuando se verifique en Pagos / Transferencias.',
          () => switchTab('consolas')
        );
        return;
      }
      const msg =
        metodo === 'Efectivo' && cambio > 0
          ? `Cobro de ${money(importe)} registrado. Cambio a entregar: ${money(cambio)}.`
          : `Cobro de ${money(importe)} registrado.`;
      notify('Sesión iniciada', msg, () =>
        replace('SessionActive', { consoleId: r.claveConsola, claveSesionJuego: r.claveSesionJuego })
      );
    } catch (e) {
      notify('No se pudo registrar el pago', e instanceof Error ? e.message : 'Intenta nuevamente.');
    } finally {
      enCurso.current = false;
      setGuardando(false);
    }
  };

  return (
    <ScreenContainer title="Registrar pago">
      <View style={styles.banner}>
        <Text style={styles.bannerKicker}>PAGO PREVIO · {cotizacion.modalidad.toUpperCase()}</Text>
        <Text style={styles.bannerText}>
          {consola} · {detalle}
        </Text>
      </View>

      <Card style={styles.panel}>
        <SectionLabel>RESUMEN DE SESIÓN</SectionLabel>
        <InfoField label="Cobro previo" value={money(importe)} />
        <InfoField
          label="Controles"
          value={`${cotizacion.cantidadControles} (${cotizacion.controlesIncluidos} incluidos)`}
        />
        {cotizacion.controlesExtra > 0 ? (
          <Text style={styles.note}>
            Incluye {cotizacion.controlesExtra} control(es) extra por {money(cotizacion.precioControlesExtra)}.
          </Text>
        ) : null}
      </Card>

      <Card style={styles.panel}>
        <SectionLabel>REGISTRAR UN MOVIMIENTO</SectionLabel>
        <Text style={styles.label}>Monto recibido</Text>
        <TextInput
          value={metodo === 'Transferencia' ? String(importe) : recibidoTexto}
          editable={metodo === 'Efectivo'}
          onChangeText={(v) => setRecibidoTexto(v.replace(/[^\d.]/g, ''))}
          keyboardType="decimal-pad"
          style={styles.input}
          placeholderTextColor={colors.textMuted}
        />
        <Text style={styles.label}>Método de pago · elegir uno</Text>
        <View style={styles.row}>
          {(['Efectivo', 'Transferencia'] as Metodo[]).map((m) => (
            <Pressable
              key={m}
              onPress={() => setMetodo(m)}
              style={[styles.metodo, metodo === m && styles.metodoActivo]}
              accessibilityRole="button"
            >
              <Text style={[styles.metodoText, metodo === m && { color: colors.red }]}>{m}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.warn}>Transferencia: verificación exclusiva del Dueño</Text>
        {metodo === 'Efectivo' && cambio > 0 ? (
          <Text style={styles.note}>Cambio a entregar: {money(cambio)}</Text>
        ) : null}
      </Card>

      <PrimaryButton
        label={guardando ? 'Registrando…' : 'Registrar pago e iniciar'}
        onPress={() => void registrar()}
      />
      <SecondaryButton label="Volver al resumen" onPress={goBack} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: 'rgba(239,68,68,0.18)',
    borderRadius: 12,
    padding: 12,
    gap: 4,
  },
  bannerKicker: { fontFamily: fonts.latoBold, fontSize: 11, color: colors.red },
  bannerText: { fontFamily: fonts.latoBold, fontSize: 13, color: colors.text },
  panel: { gap: 8 },
  label: { fontFamily: fonts.lato, fontSize: 12, color: colors.textMuted },
  input: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    fontFamily: fonts.latoBold,
    fontSize: 22,
  },
  row: { flexDirection: 'row', gap: 10 },
  metodo: {
    flex: 1,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  metodoActivo: { borderColor: colors.red, backgroundColor: 'rgba(239,68,68,0.15)' },
  metodoText: { fontFamily: fonts.lato, fontSize: 14, color: colors.text },
  warn: { fontFamily: fonts.lato, fontSize: 11, color: '#F5A524' },
  note: { fontFamily: fonts.lato, fontSize: 11.5, color: colors.textMuted },
});
