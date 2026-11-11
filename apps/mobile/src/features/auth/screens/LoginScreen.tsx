import { Feather } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import {
  Image,
  ImageBackground,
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
import { establecerUrlBaseApi, urlBaseApiActual } from '../../../config/api';

// Mismo logo y foto del login de escritorio, adaptados a móvil.
const logo = require('../../../../assets/images/logo-rafitas.png');
const portada = require('../../../../assets/images/login-portada.jpg');

export function LoginScreen() {
  const { login } = useDemoStore();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [code, setCode] = useState('');
  const [hidden, setHidden] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [validando, setValidando] = useState(false);

  const heroHeight = Math.round(Math.min(width, 520) * 0.82) + insets.top;
  // Al escribir, se baja el contenido para que el teclado no tape el campo.
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const verCampo = () => setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 250);

  const [servidor, setServidor] = useState<string | null>(() => urlBaseApiActual());
  const [editandoServidor, setEditandoServidor] = useState(() => urlBaseApiActual() === null);
  const [ipTexto, setIpTexto] = useState('');

  const guardarServidor = () => {
    if (ipTexto.trim().length === 0) {
      setError('Escribe la IP de la compu donde corre la API');
      return;
    }
    setServidor(establecerUrlBaseApi(ipTexto));
    setEditandoServidor(false);
    setError(null);
  };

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
    <KeyboardAvoidingView style={styles.root} behavior="padding">
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
        keyboardShouldPersistTaps="handled"
        bounces={false}
      >
        <ImageBackground
          source={portada}
          resizeMode="cover"
          style={[styles.heroWrap, { height: heroHeight, paddingTop: insets.top }]}
          imageStyle={styles.heroImage}
        >
          <View style={styles.heroShade} />
          <Image source={logo} style={styles.logo} resizeMode="contain" accessibilityLabel={BUSINESS_NAME} />
        </ImageBackground>

        <Text style={styles.title} accessibilityRole="header">
          {BUSINESS_NAME.toUpperCase()}
        </Text>
        <Text style={styles.subtitle}>Ingresa el código, para avanzar</Text>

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
              onFocus={verCampo}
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

          {/* IP de la compu donde corre la API (en el APK se escribe aquí). */}
          {editandoServidor ? (
            <View style={styles.servidorBox}>
              <TextInput
                value={ipTexto}
                onChangeText={setIpTexto}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="url"
                returnKeyType="done"
                onSubmitEditing={guardarServidor}
                onFocus={verCampo}
                placeholder="Ej. 192.168.1.70"
                placeholderTextColor="#5E575A"
                style={styles.servidorInput}
                accessibilityLabel="IP del servidor"
              />
              <Pressable onPress={guardarServidor} hitSlop={8} accessibilityRole="button">
                <Text style={styles.servidorAccion}>Guardar</Text>
              </Pressable>
            </View>
          ) : (
            <Pressable
              onPress={() => setEditandoServidor(true)}
              hitSlop={8}
              style={styles.servidorLink}
              accessibilityRole="button"
            >
              <Text style={styles.servidorTexto}>
                Servidor: {servidor ?? 'sin configurar'} · <Text style={styles.servidorAccion}>Cambiar</Text>
              </Text>
            </Pressable>
          )}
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
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    backgroundColor: '#0B0B0E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroImage: {
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  // Oscurece la foto para que resalte el logo, como en escritorio.
  heroShade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(8,8,12,0.62)',
  },
  logo: {
    width: '78%',
    height: '62%',
  },
  title: {
    marginTop: 28,
    textAlign: 'center',
    fontFamily: fonts.montserratBold,
    fontSize: 32,
    lineHeight: 40,
    letterSpacing: 1,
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
    marginTop: 36,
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
  servidorLink: {
    marginTop: 18,
    alignSelf: 'center',
  },
  servidorTexto: {
    fontFamily: fonts.montserrat,
    fontSize: 12,
    color: colors.textSoft,
    textAlign: 'center',
  },
  servidorAccion: {
    fontFamily: fonts.montserratSemiBold,
    fontSize: 12,
    color: colors.red,
  },
  servidorBox: {
    marginTop: 18,
    height: 46,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.loginInputBorder,
    backgroundColor: colors.loginInputBg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    gap: 12,
  },
  servidorInput: {
    flex: 1,
    height: '100%',
    fontFamily: fonts.montserratMedium,
    fontSize: 14,
    color: colors.white,
  },
});
