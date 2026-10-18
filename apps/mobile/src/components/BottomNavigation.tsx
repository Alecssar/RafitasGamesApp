import { Feather, Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts, tabTint } from '../constants/theme';
import { useNavigation } from '../navigation/NavigationContext';
import type { TabKey } from '../navigation/routes';

const ITEMS: { key: TabKey; label: string }[] = [
  { key: 'inicio', label: 'Inicio' },
  { key: 'consolas', label: 'Consolas' },
  { key: 'caja', label: 'Caja' },
  { key: 'mas', label: 'Más' },
];

function TabIcon({ tab, color }: { tab: TabKey; color: string }) {
  switch (tab) {
    case 'inicio':
      return <Feather name="home" size={19} color={color} />;
    case 'consolas':
      return <Ionicons name="game-controller-outline" size={21} color={color} />;
    case 'caja':
      return <Ionicons name="wallet-outline" size={19} color={color} />;
    default:
      return <Feather name="more-horizontal" size={20} color={color} />;
  }
}

export function BottomNavigation() {
  const { tab, switchTab } = useNavigation();

  return (
    <View style={styles.bar} accessibilityRole="tablist">
      {ITEMS.map((item) => {
        const selected = item.key === tab;
        const tint = tabTint[item.key];
        const color = selected ? tint.fg : colors.navInactive;
        return (
          <Pressable
            key={item.key}
            onPress={() => switchTab(item.key)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={item.label}
            style={({ pressed }) => [
              styles.item,
              selected && { backgroundColor: tint.bg },
              pressed && !selected && styles.pressed,
            ]}
          >
            <TabIcon tab={item.key} color={color} />
            <Text style={[styles.label, { color }]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    height: 70,
    marginHorizontal: 18,
    marginTop: 8,
    marginBottom: 10,
    paddingHorizontal: 9,
    paddingVertical: 9,
    gap: 4,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#2E3035',
    backgroundColor: colors.surface,
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    gap: 4,
  },
  pressed: {
    backgroundColor: colors.surfaceAlt,
  },
  label: {
    fontFamily: fonts.lato,
    fontSize: 11,
    lineHeight: 14,
  },
});
