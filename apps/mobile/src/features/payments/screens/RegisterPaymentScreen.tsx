import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card } from '../../../components/Card';
import { KeyValueRow } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation, useRouteParams } from '../../../navigation/NavigationContext';
import type { DesveladaDetalleApi } from '../../../types/desvelada';
import { notify } from '../../../utils/alerts';
import { money } from '../../../utils/format';
import { obtenerDesveladaPorClave } from '../../overnights/services/desveladasApi';
import { registrarPagoDesvelada } from '../../overnights/services/desveladasEscrituraApi';
import {
  cotizarCierreSesion,
  finalizarSesion,
  obtenerMonitoreoSesion,
  type CotizarCierreSesionRespuestaDto,
} from '../../sessions/services/sesionesApi';
type Metodo = 'Efectivo' | 'Transferencia';

/** Solo dígitos y un punto, con máximo 2 decimales. */
function limpiarMonto(valor: string): string {
  const limpio = valor.replace(/[^\d.]/g, '');
  const [entero, ...decimales] = limpio.split('.');
  return decimales.length ? `${entero}.${decimales.join('').slice(0, 2)}` : entero;
}

const aTexto = (n: number): string => String(Number(n.toFixed(2)));

export function RegisterPaymentScreen() {
  const { navigate } = useNavigation();
  const params = useRouteParams('RegisterPayment');

const esSesion = params?.origen === 'sesion';

const claveSesionJuego = esSesion
  ? params.claveSesionJuego
  : undefined;

const overnightId = params?.origen === 'desvelada'
  ? params.overnightId
  : undefined;

const clave = Number(overnightId);
  // undefined = cargando · null = no existe
  const [d, setD] = useState<DesveladaDetalleApi | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [monto, setMonto] = useState('');
  const [metodo, setMetodo] = useState<Metodo>('Efectivo');
  const [guardando, setGuardando] = useState(false);
  const [cotizacionSesion, setCotizacionSesion] =
  useState<CotizarCierreSesionRespuestaDto | null | undefined>(undefined);
const [errorSesion, setErrorSesion] = useState<string | null>(null);
const bloqueoPagoSesion = useRef(false);
const [resultadoSesion, setResultadoSesion] =
  useState<'Finalizada' | 'PendientePagoCierre' | null>(null);
const [cierreSinConfirmar, setCierreSinConfirmar] = useState(false);
const [mensajeSesion, setMensajeSesion] = useState<string | null>(null);
  useEffect(() => {
    if (!overnightId) return undefined;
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
  }, [overnightId, clave, intento]);
  useEffect(() => {
  if (!esSesion || !claveSesionJuego) {
    setCotizacionSesion(null);
    setErrorSesion(null);
    return;
  }

  let vigente = true;

  setCotizacionSesion(undefined);
  setErrorSesion(null);

  cotizarCierreSesion(claveSesionJuego)
    .then((cotizacion) => {
      if (!vigente) return;

      if (
        cotizacion.claveSesionJuego !== claveSesionJuego ||
        !Number.isFinite(cotizacion.total) ||
        cotizacion.total < 0
      ) {
        throw new Error('El servidor devolvió una cotización de cierre inválida.');
      }

      setCotizacionSesion(cotizacion);
    })
    .catch((e: unknown) => {
      if (!vigente) return;

      setErrorSesion(
        e instanceof Error
          ? e.message
          : 'No se pudo consultar el importe del cierre.'
      );
      setCotizacionSesion(null);
    });

  return () => {
    vigente = false;
  };
}, [esSesion, claveSesionJuego, intento]);

const cotizacion = cotizacionSesion;
if (
  !claveSesionJuego ||
  !cotizacion ||
  guardando ||
  cierreSinConfirmar ||
  bloqueoPagoSesion.current
) return;
const registrarCierreSesion = async () => {
  if (
    !claveSesionJuego ||
    !cotizacionSesion ||
    guardando ||
    cierreSinConfirmar ||
    bloqueoPagoSesion.current
  ) return;

  const total = cotizacion.total;
  const recibido = total === 0 ? 0 : Number(monto);

  if (!Number.isFinite(recibido) || recibido < total) {
    notify('Monto insuficiente', 'El monto recibido debe cubrir el total del cierre.');
    return;
  }

  if (metodo === 'Transferencia' && recibido !== total) {
    notify('Monto incorrecto', 'La transferencia debe coincidir exactamente con el total.');
    return;
  }

  bloqueoPagoSesion.current = true;
  setGuardando(true);
  setMensajeSesion(null);

  try {
    const sesion = await finalizarSesion(claveSesionJuego, {
      metodoPago: metodo,
      totalConfirmado: total,
      montoRecibido: metodo === 'Transferencia' ? total : recibido,
    });

    if (sesion.claveSesionJuego !== claveSesionJuego) {
      throw new Error('La respuesta corresponde a otra sesión.');
    }

    if (!['Finalizada', 'PendientePagoCierre'].includes(sesion.estadoSesion)) {
      throw new Error('El servidor no confirmó un estado de cierre válido.');
    }

    setResultadoSesion(sesion.estadoSesion as 'Finalizada' | 'PendientePagoCierre');
  } catch (error: unknown) {
    try {
      const actual = await obtenerMonitoreoSesion(claveSesionJuego);

      if (actual.claveSesionJuego !== claveSesionJuego) {
        throw new Error('El monitoreo corresponde a otra sesión.');
      }

      if (
        actual.estadoSesion === 'Finalizada' ||
        actual.estadoSesion === 'PendientePagoCierre'
      ) {
        setResultadoSesion(actual.estadoSesion);
      } else if (['Activa', 'Pausada'].includes(actual.estadoSesion)) {
        setMensajeSesion(
          'El servidor no confirma el cierre. Se consultó el estado actual; actualiza la cotización antes de volver a intentar.'
        );
        setMonto('');
        setIntento(n => n + 1);
      } else {
        setCierreSinConfirmar(true);
        setMensajeSesion(
          'No se pudo determinar el resultado. No repitas el pago hasta verificar el estado de la sesión.'
        );
      }
    } catch {
      setCierreSinConfirmar(true);
      setMensajeSesion(
        'No se pudo verificar el resultado. No repitas el pago hasta confirmar el estado de la sesión.'
      );
    }
  } finally {
    bloqueoPagoSesion.current = false;
    setGuardando(false);
  }
};

if (esSesion) {
  if (!claveSesionJuego) {
    return (
      <ScreenContainer title="Registrar pago">
        <Text style={styles.sub}>Identificador de sesión inválido.</Text>
      </ScreenContainer>
    );
  }

  if (errorSesion) {
    return (
      <ScreenContainer title="Registrar pago">
        <View style={styles.centro}>
          <Text style={styles.mensaje}>No se pudo cotizar el cierre.</Text>
          <Text style={styles.sub}>{errorSesion}</Text>
          <PrimaryButton
            label="Reintentar"
            onPress={() => setIntento(n => n + 1)}
          />
        </View>
      </ScreenContainer>
    );
  }

  if (!cotizacionSesion) {
    return (
      <ScreenContainer title="Registrar pago">
        <View style={styles.centro}>
          <ActivityIndicator color={colors.red} />
          <Text style={styles.sub}>Calculando cierre de sesión…</Text>
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer title="Registrar pago" subtitle="Cierre de sesión">
      <Card flat style={styles.section}>
        <Text style={styles.sectionTitle}>DESGLOSE DEL CIERRE</Text>

        <KeyValueRow
          label="Horas cobradas"
          value={String(cotizacionSesion.horasCobradas)}
        />
        <KeyValueRow
          label="Importe por horas"
          value={money(cotizacionSesion.importeHoras)}
        />
        <KeyValueRow
          label="Controles extra"
          value={money(cotizacionSesion.importeControlesExtra)}
        />
        <KeyValueRow
          label="Total a pagar"
          value={money(cotizacionSesion.total)}
          valueColor={colors.yellow}
        />
      </Card>

      {resultadoSesion ? (
        <Card flat style={styles.section}>
          <Text style={styles.sectionTitle}>
            {resultadoSesion === 'Finalizada'
              ? 'SESIÓN FINALIZADA'
              : 'TRANSFERENCIA PENDIENTE'}
          </Text>
          <Text style={styles.sub}>
            {resultadoSesion === 'Finalizada'
              ? 'El cierre fue confirmado y la consola quedó liberada.'
              : 'El cierre fue registrado, pero la consola permanece ocupada hasta que el Dueño verifique la transferencia.'}
          </Text>
        </Card>
      ) : (
        <Card flat style={styles.section}>
          <Text style={styles.sectionTitle}>DATOS DEL PAGO</Text>

          {cotizacionSesion.total > 0 ? (
            <>
              <Text style={styles.tileLabel}>Monto recibido</Text>
              <TextInput
                value={monto}
                onChangeText={v => setMonto(limpiarMonto(v))}
                placeholder="$0.00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                style={styles.input}
                editable={!guardando && !cierreSinConfirmar}
              />

              <Pressable
                onPress={() => setMonto(aTexto(cotizacionSesion.total))}
                style={styles.quick}
              >
                <Text style={styles.quickText}>Importe exacto</Text>
              </Pressable>
            </>
          ) : (
            <Text style={styles.sub}>
              No existe saldo pendiente. El cierre no generará un pago.
            </Text>
          )}

          <Text style={styles.tileLabel}>Método de pago</Text>
          <View style={styles.row}>
            {(['Efectivo', 'Transferencia'] as const).map(m => (
              <Pressable
                key={m}
                onPress={() => setMetodo(m)}
                disabled={guardando || cierreSinConfirmar || cotizacionSesion.total === 0}
                style={[styles.chip, metodo === m && styles.chipActivo]}
              >
                <Text style={styles.chipText}>{m}</Text>
              </Pressable>
            ))}
          </View>

          {metodo === 'Transferencia' && cotizacionSesion.total > 0 && (
            <Text style={styles.caption}>
              La transferencia quedará pendiente de verificación del Dueño.
            </Text>
          )}

          {mensajeSesion && (
            <Text style={styles.warn}>{mensajeSesion}</Text>
          )}

          <PrimaryButton
            label={guardando ? 'Registrando…' : 'Confirmar cierre'}
            onPress={registrarCierreSesion}
            disabled={guardando || cierreSinConfirmar}
          />
        </Card>
      )}
    </ScreenContainer>
  );
}

  if (!overnightId) {
    return (
      <ScreenContainer title="Registrar pago">
        <Text style={styles.sub}>Abre esta pantalla desde el detalle de una desvelada.</Text>
        <PrimaryButton label="Volver" onPress={() => navigate('Overnights')} />
      </ScreenContainer>
    );
  }
  if (error) {
    return (
      <ScreenContainer title="Registrar pago">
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
      <ScreenContainer title="Registrar pago">
        <View style={styles.centro}>
          <ActivityIndicator color={colors.red} />
          <Text style={styles.sub}>Cargando…</Text>
        </View>
      </ScreenContainer>
    );
  }
  if (d === null) {
    return (
      <ScreenContainer title="Registrar pago">
        <Text style={styles.sub}>Esta desvelada no existe o fue eliminada.</Text>
        <PrimaryButton label="Volver" onPress={() => navigate('Overnights')} />
      </ScreenContainer>
    );
  }

  const folio = `DV-${String(d.claveDesvelada).padStart(4, '0')}`;
  const pagada = d.saldo <= 0;
  const faltaAnticipo = Math.max(0, d.anticipoMinimo - d.pagado);
  const montoNum = Number(monto);
  const irAlDetalle = () => navigate('OvernightDetail', { id: String(d.claveDesvelada) });

  const onPagar = async () => {
    if (guardando) return;
    if (!(montoNum > 0)) {
      notify('Monto inválido', 'Ingresa un monto mayor a $0.');
      return;
    }

    setGuardando(true);
    try {
      const r = await registrarPagoDesvelada(d.claveDesvelada, { monto: montoNum, metodoPago: metodo });
      setGuardando(false);
      notify(
        'Pago registrado',
        r.anticipoCubierto
          ? 'Anticipo mínimo cubierto. Ya puedes confirmar la desvelada.'
          : `Faltan ${money(Math.max(0, r.anticipoMinimo - r.pagado))} para el anticipo mínimo.`
      );
      irAlDetalle();
    } catch (e) {
      setGuardando(false);
      notify('No se pudo registrar el pago', e instanceof Error ? e.message : 'Error desconocido.');
    }
  };

  return (
    <ScreenContainer title="Registrar pago" subtitle="Cobro de desvelada">
      <Card flat style={styles.section}>
        <Text style={styles.folio}>
          {folio} · {d.estadoDesvelada}
        </Text>
        <KeyValueRow label="Total de la desvelada" value={money(d.total)} />
        <KeyValueRow label="Pagado registrado" value={money(d.pagado)} valueColor={colors.green} />
        <KeyValueRow label="Saldo antes del pago" value={money(d.saldo)} valueColor={colors.yellow} />
        <KeyValueRow label="Anticipo mínimo" value={money(d.anticipoMinimo)} valueColor={colors.yellow} />
        <Text style={[styles.note, { color: d.anticipoCubierto ? colors.green : colors.yellow }]}>
          {d.anticipoCubierto
            ? 'Anticipo mínimo cubierto'
            : `Faltan ${money(faltaAnticipo)} para el anticipo mínimo`}
        </Text>
      </Card>

      {pagada ? (
        <Card flat style={styles.section}>
          <Text style={styles.paidText}>Sin saldo pendiente</Text>
          <PrimaryButton label="Volver al detalle" onPress={irAlDetalle} />
        </Card>
      ) : (
        <Card flat style={styles.section}>
          <Text style={styles.sectionTitle}>DATOS DEL MOVIMIENTO</Text>

          <View style={styles.tile}>
            <Text style={styles.tileLabel}>Monto recibido</Text>
            <TextInput
              value={monto}
              onChangeText={(v) => setMonto(limpiarMonto(v))}
              placeholder="$0.00"
              placeholderTextColor={colors.textMuted}
              keyboardType="decimal-pad"
              style={styles.input}
              accessibilityLabel="Monto recibido"
            />
          </View>

          <View style={styles.row}>
            {faltaAnticipo > 0 ? (
              <Pressable
                onPress={() => setMonto(aTexto(faltaAnticipo))}
                style={styles.quick}
                accessibilityRole="button"
              >
                <Text style={styles.quickText}>Anticipo mínimo</Text>
              </Pressable>
            ) : null}
            <Pressable onPress={() => setMonto(aTexto(d.saldo))} style={styles.quick} accessibilityRole="button">
              <Text style={styles.quickText}>Saldo completo</Text>
            </Pressable>
          </View>

          <Text style={styles.tileLabel}>Método de pago · elegir uno por movimiento</Text>
          <View style={styles.row}>
            {(['Efectivo', 'Transferencia'] as const).map((m) => (
              <Pressable
                key={m}
                onPress={() => setMetodo(m)}
                style={[styles.chip, metodo === m && styles.chipActivo]}
                accessibilityRole="button"
                accessibilityState={{ selected: metodo === m }}
              >
                <Text style={styles.chipText}>{m}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={styles.warn}>Pago mixto: registra efectivo y transferencia en movimientos separados.</Text>
          <Text style={styles.caption}>
            Las transferencias quedan pendientes de verificación del Dueño; el registro no equivale a su
            confirmación.
          </Text>

          <PrimaryButton label={guardando ? 'Registrando…' : 'Registrar pago'} onPress={onPagar} />
          <Pressable onPress={irAlDetalle} style={styles.secondary} accessibilityRole="button">
            <Text style={styles.secondaryText}>Cancelar · volver a la desvelada</Text>
          </Pressable>
        </Card>
      )}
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
  sub: {
    fontFamily: fonts.lato,
    fontSize: 12,
    color: colors.textMuted,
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
  },
  folio: {
    fontFamily: fonts.latoBold,
    fontSize: 16,
    color: colors.text,
  },
  note: {
    fontFamily: fonts.latoBold,
    fontSize: 11,
  },
  paidText: {
    fontFamily: fonts.latoBold,
    fontSize: 16,
    color: colors.green,
  },
  tile: {
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  tileLabel: {
    fontFamily: fonts.lato,
    fontSize: 10.5,
    color: colors.textMuted,
  },
  input: {
    fontFamily: fonts.latoBold,
    fontSize: 20,
    color: colors.text,
    paddingVertical: 4,
    paddingHorizontal: 0,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
  },
  quick: {
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  quickText: {
    fontFamily: fonts.latoBold,
    fontSize: 11.5,
    color: colors.text,
  },
  chip: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipActivo: {
    borderColor: colors.red,
    backgroundColor: '#3A1D22',
  },
  chipText: {
    fontFamily: fonts.latoBold,
    fontSize: 13,
    color: colors.text,
  },
  warn: {
    fontFamily: fonts.lato,
    fontSize: 10.5,
    color: colors.yellow,
  },
  caption: {
    fontFamily: fonts.lato,
    fontSize: 10.5,
    color: colors.textMuted,
  },
  secondary: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryText: {
    fontFamily: fonts.latoBold,
    fontSize: 13,
    color: colors.text,
  },
});