import { Alert } from 'react-native';

// Avisos de la app con el estilo de Rafitas Games (en lugar del cuadro blanco del sistema).
// La ventana la dibuja <AlertHost /> (montado en App.tsx); aquí solo se encolan los avisos.

export type Tono = 'ok' | 'error' | 'info';

export type Aviso = {
  id: number;
  title: string;
  message: string;
  tono: Tono;
  botones: { label: string; estilo: 'primario' | 'secundario'; onPress?: () => void }[];
};

type Oyente = (avisos: Aviso[]) => void;

let cola: Aviso[] = [];
let siguienteId = 1;
const oyentes = new Set<Oyente>();

const emitir = () => oyentes.forEach((o) => o(cola));

export function suscribirAvisos(oyente: Oyente): () => void {
  oyentes.add(oyente);
  oyente(cola);
  return () => {
    oyentes.delete(oyente);
  };
}

export function cerrarAviso(id: number) {
  cola = cola.filter((a) => a.id !== id);
  emitir();
}

function mostrar(aviso: Omit<Aviso, 'id'>) {
  cola = [...cola, { ...aviso, id: siguienteId++ }];
  emitir();
}

// El tono se deduce del título para no tener que cambiar cada llamada.
function tonoDe(title: string): Tono {
  const t = title.toLowerCase();
  if (/(no se pudo|error|inválid|insuficiente|incorrect|falta|sin |no disponible|no se puede)/.test(t)) return 'error';
  if (/(registrad|iniciad|finalizad|actualizad|guardad|aceptad|verificad|listo|cerrad)/.test(t)) return 'ok';
  return 'info';
}

export function notify(title: string, message: string, onClose?: () => void) {
  mostrar({ title, message, tono: tonoDe(title), botones: [{ label: 'Aceptar', estilo: 'primario', onPress: onClose }] });
}

export function confirmAction(title: string, message: string, confirmLabel: string, onConfirm: () => void) {
  mostrar({
    title,
    message,
    tono: 'info',
    botones: [
      { label: 'Cancelar', estilo: 'secundario' },
      { label: confirmLabel, estilo: 'primario', onPress: onConfirm },
    ],
  });
}

/** Acción que en la app real irá contra la API. */
export function demoAction(title: string, onClose?: () => void) {
  notify(title, 'Acción de demostración. En la aplicación real se guardará mediante la API.', onClose);
}

/**
 * Algunas pantallas llaman a Alert.alert directamente. Se redirigen aquí para
 * que todos los avisos tengan el mismo diseño. Se activa desde App.tsx.
 */
export function usarAvisosPropios() {
  Alert.alert = (title, message, buttons) => {
    const lista = buttons && buttons.length > 0 ? buttons : [{ text: 'Aceptar' }];
    const titulo = title ?? '';
    mostrar({
      title: titulo,
      message: message ?? '',
      tono: tonoDe(titulo),
      botones: lista.map((b) => ({
        label: b.text ?? 'Aceptar',
        estilo: b.style === 'cancel' ? 'secundario' : 'primario',
        onPress: b.onPress ? () => b.onPress?.() : undefined,
      })),
    });
  };
}
