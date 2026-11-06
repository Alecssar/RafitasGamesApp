import { Lato_400Regular, Lato_700Bold } from '@expo-google-fonts/lato';
import {
  Montserrat_400Regular,
  Montserrat_500Medium,
  Montserrat_600SemiBold,
  Montserrat_700Bold,
  useFonts,
} from '@expo-google-fonts/montserrat';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AlertHost } from './src/components/AlertHost';
import { colors } from './src/constants/theme';
import { AppNavigator } from './src/navigation/AppNavigator';
import { usarAvisosPropios } from './src/utils/alerts';

usarAvisosPropios();
import { DemoStoreProvider } from './src/store/DemoStore';

export default function App() {
  const [fontsLoaded] = useFonts({
    Montserrat_400Regular,
    Montserrat_500Medium,
    Montserrat_600SemiBold,
    Montserrat_700Bold,
    Lato_400Regular,
    Lato_700Bold,
  });

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      {fontsLoaded ? (
        <DemoStoreProvider>
          <AppNavigator />
          <AlertHost />
        </DemoStoreProvider>
      ) : (
        <View style={styles.loading}>
          <ActivityIndicator color={colors.red} />
        </View>
      )}
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
