import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Card } from '../../../components/Card';
import { ConsoleCard } from '../../../components/ConsoleCard';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { TOTAL_CONSOLES } from '../../../constants/business';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation } from '../../../navigation/NavigationContext';
import { useDemoStore } from '../../../store/DemoStore';
import type { GameConsole } from '../../../types/index';

export function ConsolesScreen() {
  const { navigate } = useNavigation();
  const { consoles, reservations } = useDemoStore();

  const available = consoles.filter((c) => c.status === 'Disponible').length;
  const occupied = consoles.filter((c) => c.status === 'Ocupada').length;

  const open = (c: GameConsole) => {
    switch (c.status) {
      case 'Disponible':
        navigate('SessionConfig', { consoleId: c.id });
        break;
      case 'Ocupada':
      case 'Pausada':
        navigate('SessionActive', { consoleId: c.id });
        break;
      case 'Apartada': {
        const r = reservations.find((x) => x.consoleId === c.id && x.status === 'Vigente');
        if (r) navigate('ReservationDetail', { id: r.id });
        else navigate('Reservations');
        break;
      }
    }
  };

  const rows: GameConsole[][] = [];
  for (let i = 0; i < consoles.length; i += 2) rows.push(consoles.slice(i, i + 2));

  return (
    <ScreenContainer title="Consolas" titleFont="lato">
      <Card style={styles.banner}>
        <Text style={styles.bannerText}>
          {TOTAL_CONSOLES} FÍSICAS · {available} DISPONIBLES · {occupied} OCUPADAS
        </Text>
      </Card>

      <View style={styles.grid}>
        {rows.map((row, i) => (
          <View key={i} style={styles.row}>
            {row.map((c) => (
              <ConsoleCard key={c.id} item={c} onPress={() => open(c)} />
            ))}
            {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
          </View>
        ))}
      </View>

      <Text style={styles.footnote}>Disponible → configurar · Ocupada → sesión activa</Text>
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
