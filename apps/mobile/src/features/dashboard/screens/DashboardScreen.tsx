import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card } from '../../../components/Card';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { StatCard } from '../../../components/StatCard';
import { StatusBadge } from '../../../components/StatusBadge';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation } from '../../../navigation/NavigationContext';
import { obtenerResumenCaja } from '../../cash/services/cajaApi';
import { obtenerConsolas } from '../../consoles/services/consolasApi';
import { obtenerApartados, obtenerTransferencias } from '../../more/services/masApi';
import { obtenerDesveladas } from '../../overnights/services/desveladasApi';

type Resumen = {
  consolas: number;
  ocupadas: number;
  apartados: number;
  desveladas: number;
  cajaAbierta: boolean;
  transferenciasPendientes: number;
};

const hoy = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

export function DashboardScreen() {
  const { navigate } = useNavigation();
  const [datos, setDatos] = useState<Resumen | null>(null);

  // Cada sección se consulta por separado: si una falla, las demás se muestran igual.
  useEffect(() => {
    const control = new AbortController();
    const s = control.signal;
    const seguro = <T,>(p: Promise<T>, defecto: T) => p.catch(() => defecto);
    void Promise.all([
      seguro(obtenerConsolas(s), []),
      seguro(obtenerApartados(s), []),
      seguro(obtenerDesveladas(s), []),
      seguro(obtenerResumenCaja(s), null),
      seguro(obtenerTransferencias(s), []),
    ]).then(([consolas, apartados, desveladas, caja, transferencias]) => {
      if (s.aborted) return;
      setDatos({
        consolas: consolas.length,
        ocupadas: consolas.filter((c) => c.status === 'Ocupada' || c.status === 'Pausada').length,
        apartados: apartados.filter((a) => a.estado === 'Vigente' && hoy(a.fechaHoraReservada)).length,
        desveladas: desveladas.filter(
          (d) => d.estadoDesvelada !== 'Cancelada' && new Date(d.fechaHoraProgramada).getTime() >= Date.now() - 12 * 3600 * 1000
        ).length,
        cajaAbierta: caja !== null,
        transferenciasPendientes: transferencias.filter((t) => t.estado === 'Pendiente').length,
      });
    });
    return () => control.abort();
  }, []);

  const n = (v: number | undefined) => (datos ? String(v ?? 0) : '…');
  const pendingTransfers = datos?.transferenciasPendientes ?? 0;

  return (
    <ScreenContainer title="Dashboard" padding={22}>
      <View>
        <View style={styles.row}>
          <StatCard
            label="CONSOLAS"
            value={n(datos?.consolas)}
            status={{ label: 'Estado / lectura', tone: 'green' }}
            onPress={() => navigate('Consoles')}
          />
          <StatCard
            label="OCUPADAS"
            value={n(datos?.ocupadas)}
            status={{ label: 'Estado / lectura', tone: 'red' }}
            onPress={() => navigate('Consoles')}
          />
        </View>
        <View style={[styles.row, { marginTop: 12 }]}>
          <StatCard
            label="APARTADOS"
            value={n(datos?.apartados)}
            status={{ label: 'Estado / lectura', tone: 'yellow' }}
            onPress={() => navigate('Reservations')}
          />
          <StatCard
            label="DESVELADAS"
            value={datos ? (datos.desveladas > 0 ? `${datos.desveladas} próximas` : 'Sin próximas') : '…'}
            small
            status={{ label: 'Estado / lectura', tone: 'orange' }}
            onPress={() => navigate('Overnights')}
          />
        </View>

        <Card style={[styles.bigCard, { marginTop: 25 }]} onPress={() => navigate('CashDay')} accessibilityLabel="Caja actual">
          <View style={styles.bigHead}>
            <Text style={styles.bigTitle}>Caja actual</Text>
            <StatusBadge
              label={datos?.cajaAbierta ? 'Abierta' : 'Cerrada'}
              tone={datos?.cajaAbierta ? 'green' : 'red'}
              style={styles.badge}
            />
          </View>
          <Text style={styles.bigDesc}>Fondo · cobros · retiros</Text>
        </Card>

        <Card style={[styles.bigCard, { marginTop: 16 }]} onPress={() => navigate('Transfers')} accessibilityLabel="Transferencias pendientes">
          <View style={styles.bigHead}>
            <Text style={styles.bigTitle}>Transferencias</Text>
            {/* Las transferencias son del día: sin caja abierta no hay nada que mostrar. */}
            {datos?.cajaAbierta ? (
              <StatusBadge
                label={pendingTransfers > 0 ? `${pendingTransfers} pendiente${pendingTransfers === 1 ? '' : 's'}` : 'Al día'}
                tone={pendingTransfers > 0 ? 'yellow' : 'green'}
                style={styles.badge}
              />
            ) : null}
          </View>
          <Text style={styles.bigDesc}>
            {datos && !datos.cajaAbierta ? 'Disponible al abrir la caja' : 'Verificar movimientos'}
          </Text>
        </Card>

        <PrimaryButton label="Ver consolas" onPress={() => navigate('Consoles')} style={{ marginTop: 14 }} />
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  bigCard: {
    height: 103,
    paddingHorizontal: 13,
    paddingTop: 13,
  },
  bigHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  bigTitle: {
    fontFamily: fonts.montserratBold,
    fontSize: 15,
    color: colors.text,
    marginTop: 2,
  },
  badge: {
    minWidth: 87,
    height: 27,
  },
  bigDesc: {
    fontFamily: fonts.montserrat,
    fontSize: 12.5,
    color: colors.textSubtle,
    marginTop: 8,
  },
});
