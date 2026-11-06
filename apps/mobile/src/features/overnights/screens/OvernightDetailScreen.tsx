import { Feather } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card } from '../../../components/Card';
import { KeyValueRow } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation, useRouteParams } from '../../../navigation/NavigationContext';
import type { DesveladaDetalleApi, DesveladaConsolaApi } from '../../../types/desvelada';
import { notify } from '../../../utils/alerts';
import { money } from '../../../utils/format';
import { formatearFechaHora, obtenerDesveladaPorClave } from '../services/desveladasApi';
import { confirmarDesvelada } from '../services/desveladasEscrituraApi';
import { asignarTipoConsola, obtenerTiposConsola } from '../../consoles/services/consolasApi';
import { cotizarSesion, registrarSesion } from '../../sessions/services/sesionesApi';

function resumenConsolas(d: DesveladaDetalleApi): string {
  const personas = d.consolas.reduce(
    (suma, c) => suma + c.cantidadPersonas,
    0
  );

  if (d.consolas.length === 1) {
    return `${personas} personas · ${d.consolas[0].tipoConsola}`;
  }

  return `${personas} personas · ${d.consolas.length} consolas`;
}

function etiquetaPago(
  indice: number,
  cantidad: number,
  saldo: number
): string {
  if (indice === 0) return 'Anticipo';
  if (saldo <= 0 && indice === cantidad - 1) return 'Pago restante';
  return 'Pago';
}

export function OvernightDetailScreen() {
  const { id } = useRouteParams('OvernightDetail');
  const { navigate } = useNavigation();
  const clave = Number(id);

  // undefined = cargando · null = no existe
  const [d, setD] = useState<DesveladaDetalleApi | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);
  const [confirmando, setConfirmando] = useState(false);
  const [iniciando, setIniciando] = useState<number | null>(null);

  useEffect(() => {
    const control = new AbortController();

    setD(undefined);
    setError(null);

    obtenerDesveladaPorClave(clave, control.signal)
      .then(setD)
      .catch((e: unknown) => {
        if (control.signal.aborted) return;

        setError(
          e instanceof Error
            ? e.message
            : 'No se pudo cargar la desvelada.'
        );
      });

    return () => control.abort();
  }, [clave, intento]);

  if (error) {
    return (
      <ScreenContainer title="Detalle de desvelada">
        <View style={styles.centro}>
          <Text style={styles.mensaje}>
            No se pudo cargar la desvelada.
          </Text>

          <Text style={styles.sub}>{error}</Text>

          <PrimaryButton
            label="Reintentar"
            onPress={() => setIntento((n) => n + 1)}
          />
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
        <Text style={styles.sub}>
          Esta desvelada no existe o fue eliminada.
        </Text>
      </ScreenContainer>
    );
  }

  const folio = `DV-${String(d.claveDesvelada).padStart(4, '0')}`;
  const pendiente = d.estadoDesvelada === 'Pendiente';
  const confirmada = d.estadoDesvelada === 'Confirmada';
  const pagadaCompleta = d.saldo <= 0;

  const porcentaje =
    d.total > 0
      ? Math.round((d.pagado / d.total) * 100)
      : 0;

  const falta = Math.max(0, d.anticipoMinimo - d.pagado);

  const nota = pagadaCompleta
    ? 'Completamente pagada'
    : d.anticipoCubierto
      ? `Anticipo registrado (${porcentaje} %)`
      : d.pagado > 0
        ? `Anticipo incompleto: faltan ${money(falta)}`
        : 'Sin pagos registrados';

  const colorNota = pagadaCompleta ? colors.green : colors.yellow;

  const irAPagar = () =>
  navigate('RegisterPayment', {
    origen: 'desvelada',
    overnightId: String(d.claveDesvelada),
  });

// La desvelada ya está pagada: no se configura ni se cobra nada.
// Se inicia directo (desde las 21:00) y la consola queda marcada como "Desvelada".
const yaEsHora = Date.now() >= new Date(d.fechaHoraProgramada).getTime();
const iniciarSesionDesdeDesvelada = async (consola: DesveladaConsolaApi) => {
  if (!confirmada) {
    notify('Desvelada no confirmada', 'Primero debes confirmar la desvelada.');
    return;
  }
  if (!yaEsHora) {
    notify('Aún no es hora', 'La desvelada se puede iniciar a partir de las 21:00.');
    return;
  }
  if (iniciando !== null) return;
  setIniciando(consola.claveConsola);
  try {
    // La consola se usa con el tipo que se eligió al registrar la desvelada.
    const tipos = await obtenerTiposConsola();
    const tipo = tipos.find((t) => t.nombre === consola.tipoConsola);
    if (tipo) await asignarTipoConsola(consola.claveConsola, tipo.claveTipoConsola);
    const cotizacion = await cotizarSesion({
      claveConsola: consola.claveConsola,
      modalidad: 'Abierto',
      cantidadControles: Math.min(5, Math.max(1, consola.cantidadPersonas)),
      duracionMinutos: null,
      clavePromocion: null,
    });
    const r = await registrarSesion({
      claveConsola: cotizacion.claveConsola,
      modalidad: 'Abierto',
      cantidadControles: cotizacion.cantidadControles,
      duracionMinutos: null,
      clavePromocion: null,
      claveDesvelada: d.claveDesvelada,
    });
    notify('Desvelada iniciada', `Consola ${consola.numeroConsola} en desvelada. Se libera sola a la apertura.`, () =>
      navigate('SessionActive', { consoleId: r.claveConsola, claveSesionJuego: r.claveSesionJuego })
    );
  } catch (e) {
    notify('No se pudo iniciar', e instanceof Error ? e.message : 'Intenta nuevamente.');
  } finally {
    setIniciando(null);
  }
};

  const onConfirmar = async () => {
    if (confirmando) return;

    setConfirmando(true);

    try {
      await confirmarDesvelada(d.claveDesvelada);

      setConfirmando(false);

      notify(
        'Desvelada confirmada',
        'La consola asignada queda protegida desde la hora de inicio.'
      );

      setIntento((n) => n + 1);
    } catch (e) {
      setConfirmando(false);

      notify(
        'No se pudo confirmar',
        e instanceof Error ? e.message : 'Error desconocido.'
      );
    }
  };

  return (
    <ScreenContainer title="Detalle de desvelada">
      <Card flat style={styles.head}>
        <Text style={styles.folio}>
          {folio} · {d.estadoDesvelada}
        </Text>

        <Text style={styles.sub}>
          {resumenConsolas(d)} · {formatearFechaHora(d.fechaHoraProgramada)}
        </Text>

        <Text style={styles.sub}>
          Cliente: {d.nombreCliente}
        </Text>

        <Text style={styles.total}>
          Importe total: {money(d.total)}
        </Text>
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.sectionTitle}>RESUMEN DE PAGOS</Text>

        <KeyValueRow
          label="Pagado"
          value={money(d.pagado)}
          valueColor={colors.green}
        />

        <KeyValueRow
          label="Saldo restante"
          value={money(Math.max(0, d.saldo))}
          valueColor={pagadaCompleta ? colors.green : colors.yellow}
        />

        <Text style={[styles.note, { color: colorNota }]}>
          {nota}
        </Text>
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.sectionTitle}>HISTORIAL</Text>

        {d.pagos.map((p, i) => (
          <KeyValueRow
            key={p.clavePago}
            label={etiquetaPago(i, d.pagos.length, d.saldo)}
            value={`${money(p.montoPagado)} · ${p.metodoPago}${
              p.estadoVerificacionTransferencia
                ? ` · Verificación: ${p.estadoVerificacionTransferencia}`
                : ''
            }`}
            valueColor={colors.green}
          />
        ))}

        {!pagadaCompleta ? (
          <KeyValueRow
            label="Pago restante"
            value="Aún pendiente"
            valueColor={colors.yellow}
          />
        ) : null}
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.actionTitle}>Acción disponible</Text>

        {pendiente && d.anticipoCubierto ? (
          <PrimaryButton
            label={confirmando ? 'Confirmando…' : 'Confirmar desvelada'}
            height={48}
            onPress={onConfirmar}
          />
        ) : null}

        {pagadaCompleta ? (
          <View style={styles.paidBox}>
            <Feather
              name="check"
              size={20}
              color={colors.green}
            />

            <Text style={styles.paidText}>
              Sin saldo pendiente
            </Text>
          </View>
        ) : (
          <PrimaryButton
            label={
              pendiente && !d.anticipoCubierto
                ? 'Registrar anticipo'
                : 'Solicitar pago restante'
            }
            height={48}
            onPress={irAPagar}
          />
        )}

        <Text style={styles.foot}>
          Reprogramación: solo Dueño y según requisitos.
        </Text>
      </Card>

      {/* NUEVA SECCIÓN: INICIAR SESIONES DESDE DESVELADAS */}
      {confirmada ? (
        <Card flat style={styles.section}>
          <Text style={styles.sectionTitle}>
            INICIAR SESIÓN
          </Text>

          <Text style={styles.sub}>
            Selecciona la consola en la que deseas iniciar una sesión.
          </Text>

          {d.consolas.map((consola) => (
            <View
              key={consola.claveConsola}
              style={styles.consoleBox}
            >
              <View style={styles.consoleInfo}>
                <Text style={styles.consoleTitle}>
                  Consola {consola.numeroConsola}
                </Text>

                <Text style={styles.sub}>
                  {consola.tipoConsola} · {consola.cantidadPersonas} personas
                </Text>
              </View>

              <PrimaryButton
                label={
                  iniciando === consola.claveConsola
                    ? 'Iniciando…'
                    : yaEsHora
                      ? 'Iniciar desvelada'
                      : 'Disponible a las 21:00'
                }
                height={44}
                onPress={() => void iniciarSesionDesdeDesvelada(consola)}
              />
            </View>
          ))}
        </Card>
      ) : null}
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
  consoleBox: {
    gap: 10,
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.background,
    marginTop: 6,
  },
  consoleInfo: {
    gap: 4,
  },
  consoleTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 14,
    color: colors.text,
  },
});
