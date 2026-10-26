
import Constants from 'expo-constants';

const PUERTO_API = 5004;

export function obtenerUrlBaseApi(): string {
  if (__DEV__) {
    const hostUri = Constants.expoConfig?.hostUri;

    const host = hostUri
      ?.replace(/^[a-z]+:\/\//i, '')
      .split('/')[0]
      .split(':')[0];

    const esIpPrivada =
      host?.startsWith('192.168.') ||
      host?.startsWith('10.') ||
      /^172\.(1[6-9]|2\d|3[01])\./.test(host ?? '');

    if (host && esIpPrivada) {
      return `http://${host}:${PUERTO_API}`;
    }
  }

  const urlConfigurada = process.env.EXPO_PUBLIC_API_URL;

  if (urlConfigurada) {
    return urlConfigurada.replace(/\/+$/, '');
  }

  throw new Error(
    'No se pudo detectar la API. Comprueba Expo LAN o configura EXPO_PUBLIC_API_URL.'
  );
}
