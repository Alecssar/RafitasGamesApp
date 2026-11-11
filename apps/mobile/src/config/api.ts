import Constants from 'expo-constants';

const PUERTO_API = 5004;

// En el APK no hay Expo LAN: la IP de la compu con la API se escribe en el login.
let urlManual: string | null = null;

/** Acepta "192.168.1.5", "192.168.1.5:5004" o "http://192.168.1.5:5004". */
export function establecerUrlBaseApi(texto: string): string {
  let url = texto.trim().replace(/\/+$/, '');
  if (!/^https?:\/\//i.test(url)) url = `http://${url}`;
  if (!/:\d+$/.test(url.replace(/^https?:\/\//i, ''))) url = `${url}:${PUERTO_API}`;
  urlManual = url;
  return url;
}

/** La URL que se está usando ahora, o null si todavía no hay ninguna. */
export function urlBaseApiActual(): string | null {
  try {
    return obtenerUrlBaseApi();
  } catch {
    return null;
  }
}

export function obtenerUrlBaseApi(): string {
  if (urlManual) return urlManual;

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
    'No hay servidor configurado. Toca "Servidor" abajo del botón y escribe la IP de la compu con la API.'
  );
}
