import React, {useEffect, useRef, useState} from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';
import { useNavigation } from '../../../navigation/NavigationContext';
import { Card } from '../../../components/Card';
import { ConsoleCard } from '../../../components/ConsoleCard';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import {
  obtenerConsolas,
  type ConsolaVista,
} from '../services/consolasApi';
import { obtenerSesionActivaPorConsola } from '../../sessions/services/sesionesApi';
import { exigirCajaAbierta } from '../../cash/services/cajaApi';
export function ConsolesScreen() {
  const { navigate } = useNavigation();
  const consultaSesionEnCurso = useRef(false);
  const [consoles, setConsoles] = useState<ConsolaVista[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const cargarConsolas = async () => {
      setLoading(true);
      setError(null);
      try {
        const resultado = await obtenerConsolas(controller.signal);
        if (!controller.signal.aborted) {
          setConsoles(resultado);
        }
      } catch (err: unknown) {
        if (!controller.signal.aborted) {
          setConsoles([]);
          setError(
            err instanceof Error
              ? err.message
              : 'No fue posible cargar las consolas'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };
    void cargarConsolas();
    return () => {
      controller.abort();
    };
  }, [retry]);
  const available = consoles.filter(
    (c) => c.status === 'Disponible'
  ).length;
  const occupied = consoles.filter(
    (c) => c.status === 'Ocupada'
  ).length;
const open = async (c: ConsolaVista) => {
  if (c.status === 'Disponible') {
    if (!(await exigirCajaAbierta())) return;
    navigate('SessionConfig', {
      consoleId: c.claveConsola,
    });
    return;
  }
  if (c.status !== 'Ocupada' && c.status !== 'Pausada') {
    Alert.alert(
      'Consola no disponible',
      `La consola ${c.numeroConsola} no está disponible para configurar una sesión.`
    );
    return;
  }
  if (consultaSesionEnCurso.current) return;
  consultaSesionEnCurso.current = true;
  try {
    const sesion = await obtenerSesionActivaPorConsola(
      c.claveConsola
    );
    if (
      sesion.claveConsola !== c.claveConsola ||
      !Number.isInteger(sesion.claveSesionJuego) ||
      sesion.claveSesionJuego <= 0 ||
      !['Activa', 'Pausada'].includes(sesion.estadoSesion)
    ) {
      throw new Error(
        'La API devolvió una sesión incompatible con la consola seleccionada.'
      );
    }
    navigate('SessionActive', {
      consoleId: c.claveConsola,
      claveSesionJuego: sesion.claveSesionJuego,
    });
  } catch (error: unknown) {
    Alert.alert(
      'No se pudo abrir la sesión',
      error instanceof Error
        ? error.message
        : 'No fue posible consultar la sesión.'
    );
  } finally {
    consultaSesionEnCurso.current = false;
  }
};
  // Distribución original: dos consolas por fila.
  const rows: ConsolaVista[][] = [];
  for (let i = 0; i < consoles.length; i += 2) {
    rows.push(consoles.slice(i, i + 2));
  }
  return (
    <ScreenContainer title="Consolas" titleFont="lato">
      <Card style={styles.banner}>
        <Text style={styles.bannerText}>
          {loading
            ? 'CARGANDO CONSOLAS...'
            : error
              ? 'ERROR AL CONSULTAR CONSOLAS'
              : `${consoles.length} FÍSICAS · ${available} DISPONIBLES · ${occupied} OCUPADAS`}
        </Text>
      </Card>
      <View style={styles.grid}>
        {loading ? (
          <Text style={styles.footnote}>
            Consultando consolas...
          </Text>
        ) : error ? (
          <View>
            <Text style={styles.footnote}>{error}</Text>
            <Text
              style={[styles.footnote, { color: colors.green }]}
              onPress={() => setRetry((value) => value + 1)}
            >
              Reintentar
            </Text>
          </View>
        ) : consoles.length === 0 ? (
          <Text style={styles.footnote}>
            No hay consolas registradas.
          </Text>
        ) : (
          rows.map((row, i) => (
            <View key={i} style={styles.row}>
              {row.map((c) => (
                <ConsoleCard
                  key={c.claveConsola}
                  item={c}
                  onPress={() => open(c)}
                />
              ))}
              {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
            </View>
          ))
        )}
      </View>
      <Text style={styles.footnote}>
        Disponible → configurar · Ocupada → sesión activa
      </Text>
    </ScreenContainer>
  );
}
const styles = StyleSheet.create({
  banner: {
    height: 74,
    paddingTop: 13,
    marginBottom: 1,
  },
  bannerText: {
    fontFamily: fonts.latoBold,
    fontSize: 12.5,
    color: colors.green,
    letterSpacing: 0.2,
  },
  grid: {
    gap: 10,
  },
  row: {
    flexDirection: 'row',
    gap: 9,
  },
  footnote: {
    fontFamily: fonts.lato,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 6,
  },
});