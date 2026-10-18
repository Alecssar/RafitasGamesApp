import { Alert, Platform } from 'react-native';

// En la versión web (respaldo para presentar desde la laptop) Alert.alert no
// muestra nada, por eso se usa window.alert/confirm en ese caso.

const web = globalThis as unknown as { alert?: (m: string) => void; confirm?: (m: string) => boolean };

export function notify(title: string, message: string, onClose?: () => void) {
  if (Platform.OS === 'web' && web.alert) {
    web.alert(`${title}\n\n${message}`);
    onClose?.();
    return;
  }
  Alert.alert(title, message, [{ text: 'Aceptar', onPress: onClose }], { cancelable: !onClose });
}

export function confirmAction(title: string, message: string, confirmLabel: string, onConfirm: () => void) {
  if (Platform.OS === 'web' && web.confirm) {
    if (web.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Cancelar', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}

/** Acción que en la app real irá contra la API. */
export function demoAction(title: string, onClose?: () => void) {
  notify(title, 'Acción de demostración. En la aplicación real se guardará mediante la API.', onClose);
}
