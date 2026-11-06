import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PrimaryButton } from '../../../components/Buttons';
import { BUSINESS_NAME } from '../../../constants/business';
import { colors, fonts } from '../../../constants/theme';
import { useDemoStore } from '../../../store/DemoStore';
import { notify } from '../../../utils/alerts';
import { mensajeError, obtenerEstadoClaves, verificarClave } from '../../more/services/masApi';

// Imagen del hero exportada del Figma (M-01 · Iniciar sesión).
// Para mayor nitidez, reemplazar assets/images/login-hero.png por una
// exportación 3x del mismo frame con el mismo nombre.
const hero = require('../../../../assets/images/login-hero.png');

export function LoginScreen() {
  const { login } = useDemoStore();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [code, setCode] = useState('');
  const [hidden, setHidden] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [validando, setValidando] = useState(false);

  // Proporción del hero en Figma: 390 × 330.
  const heroHeight = Math.round(Math.min(width, 520) * (330 / 390)) + insets.top;

  // La app móvil es exclusiva del Dueño: solo entra con la clave del Dueño.
  const onSubmit = async () => {
    if (validando) return;
    if (code.trim().length === 0) {
      setError('Ingresa el código de acceso');
      return;
    }
    setError(null);
    setValidando(true);
    try {
      const estado = await obtenerEstadoClaves();
      if (!estado.claveDuenoConfigurada) {
        // Primera vez: todavía no hay clave guardada; se pide registrarla.
        notify('Clave sin configurar', 'Aún no hay clave del Dueño. Regístrala en Más → Configuración → Seguridad.', login);
        return;
      }
      const valida = await verificarClave('Dueño', code.trim());
      if (!valida) {
        setError('Código incorrecto');
        return;
      }
      login();
    } catch (e) {
      setError(mensajeError(e, 'No se pudo conectar con la API.'));
    } finally {
      setValidando(false);
    }
  };

  return (
    <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <View style={[styles.heroWrap, { height: heroHeight }]}>
          <Image source={hero} style={styles.hero} resizeMode="cover" accessibilityIgnoresInvertColors />
        </View>

        <Text style={styles.title} accessibilityRole="header">
          {BUSINESS_NAME}
        </Text>
        <Text style={styles.subtitle}>Ingresa el código para empezar</Text>

        <View style={styles.form}>
          <Text style={styles.label} nativeID="codeLabel">
            Código de acceso
          </Text>
          <View style={[styles.inputBox, !!error && { borderColor: colors.red }]}>
            <TextInput
              value={code}
              onChangeText={(v) => {
                setCode(v);
                if (error) setError(null);
              }}
              secureTextEntry={hidden}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="go"
              onSubmitEditing={() => void onSubmit()}
              style={[styles.input, hidden && code.length > 0 && styles.inputHidden]}
              placeholder="•••••••"
              placeholderTextColor="#5E575A"
              accessibilityLabel="Código de acceso"
              accessibilityLabelledBy="codeLabel"
            />
            <Pressable
              onPress={() => setHidden((h) => !h)}
              hitSlop={12}
              style={styles.eye}
              accessibilityRole="button"
              accessibilityLabel={hidden ? 'Mostrar código' : 'Ocultar código'}
            >
              <Feather name={hidden ? 'eye-off' : 'eye'} size={19} color={colors.loginIcon} />
            </Pressable>
          </View>
          {error ? <Text style={styles.error}>{error}</Text> : null}

          <PrimaryButton label={validando ? "Validando…" : "Ingresar"} align="center" height={56} onPress={() => void onSubmit()} style={styles.button} labelStyle={styles.buttonText} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scroll: {
    flexGrow: 1,
  },
  heroWrap: {
    width: '100%',
    overflow: 'hidden',
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    backgroundColor: '#8E1210',
  },
  hero: {
    width: '100%',
    height: '100%',
  },
  title: {
    marginTop: 32,
    textAlign: 'center',
    fontFamily: fonts.montserratBold,
    fontSize: 30,
    lineHeight: 38,
    color: colors.red,
  },
  subtitle: {
    marginTop: 10,
    textAlign: 'center',
    fontFamily: fonts.montserrat,
    fontSize: 15.5,
    lineHeight: 21,
    color: colors.textSoft,
  },
  form: {
    marginTop: 56,
    paddingHorizontal: 24,
  },
  label: {
    fontFamily: fonts.montserratSemiBold,
    fontSize: 13,
    color: '#EEEEEE',
    marginBottom: 12,
  },
  inputBox: {
    height: 56,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.loginInputBorder,
    backgroundColor: colors.loginInputBg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: 20,
    paddingRight: 12,
  },
  input: {
    flex: 1,
    height: '100%',
    fontFamily: fonts.montserratSemiBold,
    fontSize: 16,
    color: colors.white,
  },
  inputHidden: {
    fontSize: 20,
    letterSpacing: 2,
  },
  eye: {
    padding: 4,
  },
  error: {
    marginTop: 8,
    fontFamily: fonts.montserratMedium,
    fontSize: 12,
    color: colors.red,
  },
  button: {
    marginTop: 22,
  },
  buttonText: {
    fontFamily: fonts.montserratMedium,
    fontSize: 12.5,
  },
});
