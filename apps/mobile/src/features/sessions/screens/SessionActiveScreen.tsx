import React, { useEffect, useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Card } from '../../../components/Card';
import { InfoField } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { StatusBadge } from '../../../components/StatusBadge';
import { colors, fonts } from '../../../constants/theme';
import { CONTROLS_MAX } from '../../../constants/business';
import { AgregarControlesModal } from '../components/AgregarControlesModal';
import { CambiarConsolaModal } from '../components/CambiarConsolaModal';
import { obtenerConsolaPorClave, type ConsolaVista } from '../../consoles/services/consolasApi';
import {
  useNavigation,
  useRouteParams,
} from '../../../navigation/NavigationContext';
import { clock, pad2 } from '../../../utils/format';
import { confirmAction, notify } from '../../../utils/alerts';
import {
  agregarControlesSesion,
  cambiarConsolaSesion,
  obtenerOpcionesCambioConsola,
  cotizarAgregarControles,
  cotizarCierreSesion,
  finalizarSesion,
  obtenerMonitoreoSesion,
  pausarSesion,
  reanudarSesion,
  type CotizarCierreSesionRespuestaDto,
  type CotizarControlesRespuestaDto,
  type MonitoreoSesionRespuestaDto,
  type OpcionesCambioConsolaRespuestaDto,
} from '../services/sesionesApi';


export function SessionActiveScreen() {
const { navigate, switchTab } = useNavigation();

// Número y tipo reales de la consola (cambian si se mueve la sesión).
const [infoConsola, setInfoConsola] = useState<ConsolaVista | null>(null);
const { consoleId, claveSesionJuego } = useRouteParams('SessionActive');
const [monitoreoApi, setMonitoreoApi] =
  useState<MonitoreoSesionRespuestaDto | null>(null);
const [desfase, setDesfase] = useState(0);
// Cada respuesta nueva de la API reinicia el desfase; mientras la sesión
// está activa, el reloj avanza cada segundo sin esperar la siguiente consulta.
useEffect(() => {
  setDesfase(0);
  if (monitoreoApi?.estadoSesion !== 'Activa' || monitoreoApi?.claveDesvelada) return;
  const id = setInterval(() => setDesfase((d) => d + 1), 1000);
  return () => clearInterval(id);
}, [monitoreoApi]);
const [errorMonitoreo, setErrorMonitoreo] =
  useState<string | null>(null);
const [accionEnCurso, setAccionEnCurso] = useState(false);
const [consultandoCierre, setConsultandoCierre] = useState(false);
const [mostrarCobro, setMostrarCobro] = useState(false);
const [cierreCotizado, setCierreCotizado] = useState<CotizarCierreSesionRespuestaDto | null>(null);
const [efectivoTexto, setEfectivoTexto] = useState('');
const [cierreSinConfirmar, setCierreSinConfirmar] = useState(false);
const bloqueoCierre = useRef(false);
const bloqueoControles = useRef(false);
const bloqueoCambio = useRef(false);
const [mostrarCambio, setMostrarCambio] = useState(false);
const [opcionesCambio, setOpcionesCambio] = useState<OpcionesCambioConsolaRespuestaDto | null>(null);
const [cargandoCambio, setCargandoCambio] = useState(false);
const [errorCambio, setErrorCambio] = useState<string | null>(null);
const [destinoCambio, setDestinoCambio] = useState<number | null>(null);
const [cambioSinConfirmar, setCambioSinConfirmar] = useState(false);
const aperturaCambioId = useRef(0);
const [mostrarControles, setMostrarControles] = useState(false);
const [cantidadAgregar, setCantidadAgregar] = useState(0);
const [controlesAlAbrir, setControlesAlAbrir] = useState<number | null>(null);
const [cotizandoControles, setCotizandoControles] = useState(false);
const [errorCotizacionControles, setErrorCotizacionControles] = useState<string | null>(null);
const [cotizacionControles, setCotizacionControles] = useState<CotizarControlesRespuestaDto | null>(null);
const [controlesSinConfirmar, setControlesSinConfirmar] = useState(false);
const efectivoNormalizado = efectivoTexto.trim().replace(',', '.');
const montoRecibido = /^\d+(\.\d{1,2})?$/.test(efectivoNormalizado)
  ? Number(efectivoNormalizado)
  : Number.NaN;
const pagoValido = cierreCotizado !== null &&
  Number.isFinite(montoRecibido) &&
  montoRecibido >= cierreCotizado.total;

useEffect(() => {
  if (!claveSesionJuego) {
    setMonitoreoApi(null);
    setErrorMonitoreo(null);
    return;
  }
  const controller = new AbortController();
  let consultando = false;
  setMonitoreoApi(null);
  setErrorMonitoreo(null);
  const actualizarMonitoreo = async () => {
    if (consultando || controller.signal.aborted) return;
    consultando = true;
    try {
      const resultado = await obtenerMonitoreoSesion(
        claveSesionJuego,
        controller.signal
      );
      if (!controller.signal.aborted) {
        setMonitoreoApi(resultado);
        setErrorMonitoreo(null);
      }
    } catch (error: unknown) {
      if (!controller.signal.aborted) {
        setErrorMonitoreo(
          error instanceof Error
            ? error.message
            : 'No fue posible consultar la sesión.'
        );
      }
    } finally {
      consultando = false;
    }
  };
  void actualizarMonitoreo();
  const intervalo = setInterval(() => {
    void actualizarMonitoreo();
  }, 5000);
  return () => {
    clearInterval(intervalo);
    controller.abort();
  };
}, [claveSesionJuego]);

const alternarPausa = async () => {
  const datos = monitoreoApi;
  if (
    !claveSesionJuego ||
    !datos ||
    datos.claveSesionJuego !== claveSesionJuego ||
    accionEnCurso ||
    consultandoCierre ||
    mostrarCobro ||
    mostrarControles ||
    mostrarCambio ||
    cambioSinConfirmar ||
    !['Activa', 'Pausada'].includes(datos.estadoSesion)
  ) {
    return;
  }
  setAccionEnCurso(true);
  try {
    if (datos.estadoSesion === 'Activa') {
      await pausarSesion(claveSesionJuego);
    } else {
      await reanudarSesion(claveSesionJuego);
    }
    const actualizado = await obtenerMonitoreoSesion(
      claveSesionJuego
    );
    setMonitoreoApi(actualizado);
    setErrorMonitoreo(null);
  } catch (error: unknown) {
    notify(
      'No se pudo cambiar el estado',
      error instanceof Error
        ? error.message
        : 'Ocurrió un error al procesar la sesión.'
    );
  } finally {
    setAccionEnCurso(false);
  }
};

// Finalizar: si ya no hay nada que cobrar (pago previo o desvelada) solo cierra;
// si hay saldo (tiempo abierto o controles extra) abre Registrar pago.
const finalizarOCobrar = async () => {
  if (!claveSesionJuego || bloqueoCierre.current || accionEnCurso) return;
  bloqueoCierre.current = true;
  setConsultandoCierre(true);
  let cotizacion: CotizarCierreSesionRespuestaDto;
  try {
    cotizacion = await cotizarCierreSesion(claveSesionJuego);
  } catch (error: unknown) {
    notify('No se pudo consultar el cierre',
      error instanceof Error ? error.message : 'Error al consultar el importe.');
    return;
  } finally {
    bloqueoCierre.current = false;
    setConsultandoCierre(false);
  }
  if (cotizacion.total > 0) {
    navigate('RegisterPayment', { origen: 'sesion', claveSesionJuego });
    return;
  }
  confirmAction('Finalizar sesión', 'La sesión ya está pagada. ¿Finalizar y liberar la consola?', 'Finalizar', () => {
    void (async () => {
      setAccionEnCurso(true);
      try {
        await finalizarSesion(claveSesionJuego, { metodoPago: 'Efectivo', totalConfirmado: 0, montoRecibido: 0 });
        notify('Sesión finalizada', 'La consola quedó disponible.', () => switchTab('consolas'));
      } catch (error: unknown) {
        notify('No se pudo finalizar', error instanceof Error ? error.message : 'Intenta nuevamente.');
      } finally {
        setAccionEnCurso(false);
      }
    })();
  });
};

const abrirCobro = async () => {
  if (!claveSesionJuego || !monitoreoApi ||
      !['Activa', 'Pausada'].includes(monitoreoApi.estadoSesion) ||
      accionEnCurso || consultandoCierre || cierreSinConfirmar || mostrarControles || mostrarCambio || cambioSinConfirmar || bloqueoCierre.current) {
    return;
  }
  bloqueoCierre.current = true;
  setConsultandoCierre(true);
  try {
    const cotizacion = await cotizarCierreSesion(claveSesionJuego);
    if (cotizacion.claveSesionJuego !== claveSesionJuego || cotizacion.total <= 0) {
      throw new Error('El servidor devolvió una cotización de cierre inválida.');
    }
    setCierreCotizado(cotizacion);
    setEfectivoTexto('');
    setMostrarCobro(true);
  } catch (error: unknown) {
    notify('No se pudo cotizar el cierre',
      error instanceof Error ? error.message : 'Error al consultar el importe.');
  } finally {
    bloqueoCierre.current = false;
    setConsultandoCierre(false);
  }
};

const confirmarCobro = async () => {
  if (!claveSesionJuego || !cierreCotizado || !pagoValido ||
      accionEnCurso || bloqueoCierre.current) return;

  bloqueoCierre.current = true;
  setAccionEnCurso(true);
  const importeCobrado = cierreCotizado.total;
  const cambio = Math.max(0, montoRecibido - importeCobrado);
  const mensajeConfirmado =
    `Se registró el cobro de $${importeCobrado.toFixed(2)} en efectivo. ` +
    `Cambio a entregar: $${cambio.toFixed(2)}.`;

  try {
    const sesion = await finalizarSesion(claveSesionJuego, {
      metodoPago: 'Efectivo',
      totalConfirmado: importeCobrado,
      montoRecibido,
    });
    if (sesion.estadoSesion !== 'Finalizada') {
      throw new Error('La API no confirmó el estado final de la sesión.');
    }
    setMostrarCobro(false);
    setCierreCotizado(null);
    setCierreSinConfirmar(false);
    setErrorMonitoreo(null);
    setMonitoreoApi(prev => prev
      ? { ...prev, estadoSesion: 'Finalizada' }
      : prev);
    notify('Sesión finalizada', mensajeConfirmado);
  } catch (error: unknown) {
    // Una respuesta perdida no prueba que el servidor no haya cobrado.
    // Primero verificamos el estado real, sin repetir el POST.
    try {
      const actual = await obtenerMonitoreoSesion(claveSesionJuego);
      setMonitoreoApi(actual);
      setErrorMonitoreo(null);
      setMostrarCobro(false);
      setCierreCotizado(null);
      if (actual.estadoSesion === 'Finalizada') {
        setCierreSinConfirmar(false);
        notify('Sesión finalizada', mensajeConfirmado);
      } else {
        notify('No se finalizó la sesión',
          (error instanceof Error ? error.message : 'No se pudo registrar el cierre.') +
          ' Consulta de nuevo el importe antes de intentarlo.');
      }
    } catch {
      setMostrarCobro(false);
      setCierreCotizado(null);
      setCierreSinConfirmar(true);
      notify('Resultado pendiente de verificar',
        'No repitas el cobro. Confirma el estado de la sesión en Consolas o en la API antes de volver a intentarlo.');
    }
  } finally {
    bloqueoCierre.current = false;
    setAccionEnCurso(false);
  }
};


// El incremento se cotiza antes de modificar la sesión. No se registra un pago aquí:
// el cargo adicional se incorporará al cierre normal de la sesión.

const abrirAgregarControles = () => {
  const datos = monitoreoApi;
  if (!claveSesionJuego || !datos || datos.claveSesionJuego !== claveSesionJuego ||
      errorMonitoreo || accionEnCurso || consultandoCierre || mostrarCobro ||
      cierreSinConfirmar || controlesSinConfirmar || mostrarControles || mostrarCambio || cambioSinConfirmar ||
      !['Activa', 'Pausada'].includes(datos.estadoSesion) ||
      !Number.isInteger(datos.cantidadControles) ||
      datos.cantidadControles >= CONTROLS_MAX) return;
  // Igual que Desktop, el selector inicia en la cantidad actual.
  setCantidadAgregar(0);
  setControlesAlAbrir(datos.cantidadControles);
  setCotizacionControles(null);
  setErrorCotizacionControles(null);
  setMostrarControles(true);
};

const cerrarAgregarControles = () => {
  if (accionEnCurso || bloqueoControles.current) return;
  setMostrarControles(false);
  setCotizacionControles(null);
  setErrorCotizacionControles(null);
};

const seleccionarTotalControles = (total: number) => {
  const actuales = controlesAlAbrir;
  if (accionEnCurso || !mostrarControles || actuales === null ||
      monitoreoApi?.cantidadControles !== actuales ||
      total < actuales || total > CONTROLS_MAX) return;
  setCantidadAgregar(total - actuales);
  // Nunca se puede confirmar una cotización de una selección anterior.
  setCotizacionControles(null);
  setErrorCotizacionControles(null);
};

// Cotización automática al pulsar +/-; la API es la única fuente del precio.
// Las respuestas tardías o de una selección anterior se descartan.
useEffect(() => {
  const actual = monitoreoApi?.cantidadControles;
  const estado = monitoreoApi?.estadoSesion;
  if (!mostrarControles || !claveSesionJuego || actual === undefined ||
      !['Activa', 'Pausada'].includes(estado ?? '') ||
      cantidadAgregar < 1 || actual + cantidadAgregar > CONTROLS_MAX) {
    setCotizacionControles(null);
    setCotizandoControles(false);
    setErrorCotizacionControles(null);
    return;
  }

  if (actual !== controlesAlAbrir) {
    setCotizacionControles(null);
    setCotizandoControles(false);
    setErrorCotizacionControles('La cantidad de controles cambió. Cierra el diálogo y vuelve a abrirlo.');
    return;
  }

  let cancelada = false;
  setCotizacionControles(null);
  setCotizandoControles(true);
  setErrorCotizacionControles(null);
  const temporizador = setTimeout(() => {
    void (async () => {
      try {
        const cotizacion = await cotizarAgregarControles(claveSesionJuego, cantidadAgregar);
        if (cancelada) return;
        if (cotizacion.claveSesionJuego !== claveSesionJuego ||
            cotizacion.cantidadActual !== actual ||
            cotizacion.cantidadAgregar !== cantidadAgregar ||
            cotizacion.cantidadResultante !== actual + cantidadAgregar ||
            !Number.isFinite(cotizacion.importeAdicional) ||
            cotizacion.importeAdicional < 0) {
          throw new Error('La sesión cambió. Cierra esta ventana y vuelve a abrirla.');
        }
        setCotizacionControles(cotizacion);
      } catch (error: unknown) {
        if (!cancelada) {
          setCotizacionControles(null);
          setErrorCotizacionControles(error instanceof Error
            ? error.message : 'No se pudo obtener el precio de los controles.');
        }
      } finally {
        if (!cancelada) setCotizandoControles(false);
      }
    })();
  }, 180);
  return () => {
    cancelada = true;
    clearTimeout(temporizador);
  };
}, [mostrarControles, claveSesionJuego, cantidadAgregar,
    monitoreoApi?.cantidadControles, monitoreoApi?.estadoSesion, controlesAlAbrir]);

// Fijo / Promoción: antes de agregar, se cobran los controles extra (efectivo o transferencia).
// Tiempo abierto: se agregan y se suman al cobro final. El reloj nunca se detiene.
const confirmarAgregarControles = () => {
  const cotizacion = cotizacionControles;
  const datos = monitoreoApi;
  if (!cotizacion || !datos) return;
  if (datos.modalidad === 'Abierto' || cotizacion.importeAdicional <= 0) {
    void agregarControlesConPago();
    return;
  }
  // Se cierra la ventana de controles para que el cobro se vea encima.
  setMostrarControles(false);
  Alert.alert(
    `Cobrar $${cotizacion.importeAdicional.toFixed(2)}`,
    `${cotizacion.cantidadAgregar} control(es) extra. ¿Cómo paga el cliente? El tiempo sigue corriendo.`,
    [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Efectivo', onPress: () => void agregarControlesConPago('Efectivo') },
      { text: 'Transferencia', onPress: () => void agregarControlesConPago('Transferencia') },
    ]
  );
};

const agregarControlesConPago = async (metodoPago?: 'Efectivo' | 'Transferencia') => {
  const cotizacion = cotizacionControles;
  if (!claveSesionJuego || !cotizacion ||
      accionEnCurso || bloqueoControles.current ||
      monitoreoApi?.cantidadControles !== cotizacion.cantidadActual ||
      controlesAlAbrir !== cotizacion.cantidadActual ||
      cotizacion.cantidadAgregar !== cantidadAgregar) return;

  bloqueoControles.current = true;
  setAccionEnCurso(true);
  try {
    const actualizada = await agregarControlesSesion(claveSesionJuego, {
      cantidadEsperada: cotizacion.cantidadActual,
      cantidadAgregar: cotizacion.cantidadAgregar,
      importeAdicionalConfirmado: cotizacion.importeAdicional,
      metodoPago,
    });
    if (actualizada.cantidadControles !== cotizacion.cantidadResultante)
      throw new Error('La API no confirmó la nueva cantidad de controles.');
    setMonitoreoApi(prev => prev
      ? { ...prev, cantidadControles: actualizada.cantidadControles }
      : prev);
    setMostrarControles(false);
    setCotizacionControles(null);
    setControlesSinConfirmar(false);
    notify('Controles actualizados',
      `La sesión ahora tiene ${actualizada.cantidadControles} controles. ` +
      `Cargo adicional: $${cotizacion.importeAdicional.toFixed(2)}, ` +
      (actualizada.modalidadSesion === 'Abierto'
        ? 'incluido en el cobro final.'
        : metodoPago === 'Transferencia'
          ? 'pagado por transferencia (pendiente de verificar por el dueño).'
          : 'cobrado en efectivo y registrado en caja.'));
  } catch (error: unknown) {
    // Si se perdió la respuesta, comprobamos el nuevo estado antes de repetir un POST.
    try {
      const actual = await obtenerMonitoreoSesion(claveSesionJuego);
      setMonitoreoApi(actual);
      setMostrarControles(false);
      setCotizacionControles(null);
      if (actual.cantidadControles === cotizacion.cantidadResultante) {
        setControlesSinConfirmar(false);
        notify('Controles actualizados',
          `Se confirmó que la sesión tiene ${actual.cantidadControles} controles. ` +
          `Cargo adicional: $${cotizacion.importeAdicional.toFixed(2)}.`);
      } else {
        notify('No se agregaron los controles',
          (error instanceof Error ? error.message : 'No fue posible actualizar.') +
          ' Consulta nuevamente el estado antes de volver a intentarlo.');
      }
    } catch {
      setMostrarControles(false);
      setCotizacionControles(null);
      setControlesSinConfirmar(true);
      notify('Operación pendiente de verificar',
        'No repitas la operación. Verifica la cantidad de controles en la sesión antes de volver a intentarlo.');
    }
  } finally {
    bloqueoControles.current = false;
    setAccionEnCurso(false);
  }
};

// Cambio de consola: consulta del servidor y mutación transaccional; no reinicia M-06.
const abrirCambioConsola = async () => {
  const datos = monitoreoApi;
  if (!claveSesionJuego || !datos || datos.claveSesionJuego !== claveSesionJuego ||
      errorMonitoreo || accionEnCurso || consultandoCierre || mostrarCobro ||
      mostrarControles || mostrarCambio || cierreSinConfirmar ||
      controlesSinConfirmar || cambioSinConfirmar || bloqueoCambio.current ||
      !['Activa', 'Pausada'].includes(datos.estadoSesion)) return;

  const idApertura = ++aperturaCambioId.current;
  setOpcionesCambio(null);
  setDestinoCambio(null);
  setErrorCambio(null);
  setCargandoCambio(true);
  setMostrarCambio(true);
  try {
    const opciones = await obtenerOpcionesCambioConsola(claveSesionJuego);
    if (idApertura !== aperturaCambioId.current) return;
    if (opciones.claveSesionJuego !== claveSesionJuego ||
        opciones.claveConsolaActual !== datos.claveConsola) {
      throw new Error('La sesión cambió de consola. Cierra y vuelve a abrir esta ventana.');
    }
    setOpcionesCambio(opciones);
  } catch (error: unknown) {
    if (idApertura === aperturaCambioId.current) {
      setErrorCambio(error instanceof Error ? error.message : 'No se pudieron consultar las consolas.');
    }
  } finally {
    if (idApertura === aperturaCambioId.current) setCargandoCambio(false);
  }
};

const cerrarCambioConsola = () => {
  if (accionEnCurso || bloqueoCambio.current) return;
  aperturaCambioId.current += 1;
  setMostrarCambio(false);
  setDestinoCambio(null);
  setOpcionesCambio(null);
  setErrorCambio(null);
};

const confirmarCambioConsola = async () => {
  const opciones = opcionesCambio;
  const destino = opciones?.consolasDisponibles.find(c =>
    c.claveConsola === destinoCambio && c.compatible);
  if (!claveSesionJuego || !mostrarCambio || !opciones || !destino ||
      bloqueoCambio.current || accionEnCurso || cargandoCambio ||
      monitoreoApi?.claveConsola !== opciones.claveConsolaActual) return;

  bloqueoCambio.current = true;
  setAccionEnCurso(true);
  try {
    const actualizado = await cambiarConsolaSesion(
      claveSesionJuego, opciones.claveConsolaActual, destino.claveConsola);
    if (actualizado.claveConsola !== destino.claveConsola) {
      throw new Error('La API no confirmó el destino de la sesión.');
    }
    setMonitoreoApi(prev => prev ? { ...prev, claveConsola: actualizado.claveConsola } : prev);
    setMostrarCambio(false);
    setOpcionesCambio(null);
    setDestinoCambio(null);
    setCambioSinConfirmar(false);
    notify('Consola actualizada',
      `La sesión continúa en Consola ${String(destino.numeroConsola).padStart(2, '0')}. ` +
      'Se conservó el tiempo transcurrido y la tarifa original.');
    try {
      setMonitoreoApi(await obtenerMonitoreoSesion(claveSesionJuego));
      setErrorMonitoreo(null);
    } catch { /* El siguiente sondeo actualizará el monitoreo. */ }
  } catch (error: unknown) {
    // La respuesta perdida no implica que se haya abortado el cambio en PostgreSQL.
    try {
      const actual = await obtenerMonitoreoSesion(claveSesionJuego);
      setMonitoreoApi(actual);
      setErrorMonitoreo(null);
      setMostrarCambio(false);
      setOpcionesCambio(null);
      if (actual.claveConsola === destino.claveConsola) {
        setCambioSinConfirmar(false);
        notify('Cambio confirmado', 'La API confirmó la consola de destino.');
      } else {
        notify('No se confirmó el cambio',
          (error instanceof Error ? error.message : 'Error al cambiar de consola.') +
          ' Vuelve a consultar los destinos antes de otro intento.');
      }
    } catch {
      setMostrarCambio(false);
      setOpcionesCambio(null);
      setCambioSinConfirmar(true);
      notify('Resultado pendiente de verificar',
        'No repitas el cambio. Revisa la consola asociada en M-06 o en la API.');
    }
  } finally {
    bloqueoCambio.current = false;
    setAccionEnCurso(false);
  }
};

if (!claveSesionJuego) {
  return (
    <ScreenContainer title="Detalle de sesión activa">
      <Card>
        <Text style={styles.empty}>
          No existe una sesión real identificada para monitorear.
        </Text>
      </Card>
    </ScreenContainer>
  );
}
if (claveSesionJuego) {
  const datos = monitoreoApi?.claveSesionJuego === claveSesionJuego
    ? monitoreoApi
    : null;
  const pausadaApi = datos?.estadoSesion === 'Pausada';
  // Entre consultas a la API (cada 5 s) el reloj avanza segundo a segundo.
  const segundos = datos
    ? datos.tiempoRestanteSegundos !== null
      ? Math.max(0, datos.tiempoRestanteSegundos - desfase)
      : datos.tiempoEfectivoSegundos + desfase
    : 0;
  return (
    <ScreenContainer title="Detalle de sesión activa">
      <View style={[styles.timerCard, pausadaApi && styles.timerPaused]}>
        {datos && !errorMonitoreo ? (
          <>
            <StatusBadge
              label={datos.estadoSesion}
              tone={pausadaApi ? 'yellow' : 'red'}
              variant="outline"
              style={styles.timerBadge}
            />
            <Text style={styles.timer}>
              {datos.claveDesvelada ? 'Desvelada' : clock(segundos)}
            </Text>
            <Text style={styles.caption}>
              {datos.claveDesvelada
                ? `SE LIBERA SOLA ${datos.liberacionDesvelada
                    ? `A LAS ${new Date(datos.liberacionDesvelada).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}`
                    : 'EN LA APERTURA'} · YA PAGADA`
                : pausadaApi
                ? 'PAUSADA · EL TIEMPO NO SE CONSUME'
                : datos.tiempoRestanteSegundos === null
                  ? 'TIEMPO TRANSCURRIDO · ABIERTO'
                  : 'TIEMPO RESTANTE'}
            </Text>
          </>
        ) : (
          <Text style={styles.empty}>
            {errorMonitoreo ?? 'Consultando sesión...'}
          </Text>
        )}
      </View>
      {datos && !errorMonitoreo && (
    <Card style={styles.info}>
    <ConsolaInfo claveConsola={datos.claveConsola} info={infoConsola} onInfo={setInfoConsola} />
    <InfoField
    label="Controles"
    value={`${datos.cantidadControles} de ${CONTROLS_MAX}`}
    />
    <InfoField
    label="Pago"
    value={datos.claveDesvelada ? 'Pagado con la desvelada' : datos.modalidad === 'Abierto' ? 'Se cobra al finalizar' : 'Pagado (previo)'}
    />
    <InfoField
    label="Modalidad"
    value={datos.modalidad}
  />
</Card>
)}
<Card style={styles.actions}>
  <ActionButton
    label={
      accionEnCurso
        ? 'Procesando...'
        : datos?.estadoSesion === 'Pausada'
          ? 'Reanudar'
          : 'Pausar / Reanudar'
    }
    onPress={() => void alternarPausa()}
    disabled={
      !datos ||
      !!errorMonitoreo ||
      accionEnCurso ||
      consultandoCierre ||
      mostrarCobro ||
      mostrarControles || mostrarCambio || cambioSinConfirmar ||
      !['Activa', 'Pausada'].includes(datos.estadoSesion)
    }
  />
  <View style={styles.actionRow}>
    <ActionButton
      grow
      label="Agregar controles"
      onPress={abrirAgregarControles}
      disabled={
        !datos || !!errorMonitoreo || accionEnCurso || consultandoCierre ||
        mostrarCobro || mostrarControles || mostrarCambio || cambioSinConfirmar || controlesSinConfirmar ||
        cierreSinConfirmar ||
        !['Activa', 'Pausada'].includes(datos.estadoSesion) ||
        datos.cantidadControles >= CONTROLS_MAX
      }
    />
    <ActionButton
      grow
      label="Solicitar cancelación"
      onPress={() => {}}
      disabled
    />
  </View>
  <View style={styles.actionRow}>
    <ActionButton
      grow
      label="Cambiar consola"
      onPress={() => { void abrirCambioConsola(); }}
      disabled={
        !datos || !!errorMonitoreo || accionEnCurso || consultandoCierre ||
        mostrarCobro || mostrarControles || mostrarCambio || cierreSinConfirmar ||
        controlesSinConfirmar || cambioSinConfirmar ||
        !['Activa', 'Pausada'].includes(datos.estadoSesion)
      }
    />
    <ActionButton
      grow
      primary
      label={consultandoCierre ? 'Consultando...' : accionEnCurso ? 'Procesando...' : 'Finalizar'}
      onPress={() => { void finalizarOCobrar(); }}
      disabled={
        !datos || !!errorMonitoreo || accionEnCurso || consultandoCierre ||
        cierreSinConfirmar || mostrarControles || mostrarCambio || cambioSinConfirmar || !['Activa', 'Pausada'].includes(datos.estadoSesion)
      }
    />
  </View>
</Card>

<CambiarConsolaModal
  visible={mostrarCambio}
  opciones={opcionesCambio}
  cargando={cargandoCambio}
  guardando={accionEnCurso}
  error={errorCambio}
  seleccionada={destinoCambio}
  consolaActualReal={datos?.claveConsola ?? null}
  onSeleccionar={setDestinoCambio}
  onConfirmar={() => void confirmarCambioConsola()}
  onCancelar={cerrarCambioConsola}
/>

<AgregarControlesModal
  visible={mostrarControles}
  claveConsola={datos?.claveConsola ?? 0}
  controlesActuales={controlesAlAbrir ?? 0}
  controlesSeleccionados={(controlesAlAbrir ?? 0) + cantidadAgregar}
  cotizacion={cotizacionControles}
  cotizando={cotizandoControles}
  errorCotizacion={errorCotizacionControles}
  guardando={accionEnCurso}
  cobroInmediato={!!datos && datos.modalidad !== 'Abierto'}
  sesionModificable={!!datos && ['Activa', 'Pausada'].includes(datos.estadoSesion) &&
    datos.cantidadControles === controlesAlAbrir}
  onCambiarTotal={seleccionarTotalControles}
  onGuardar={() => void confirmarAgregarControles()}
  onCancelar={cerrarAgregarControles}
/>
      <Modal
        transparent
        animationType="fade"
        visible={mostrarCobro}
        onRequestClose={() => { if (!accionEnCurso) setMostrarCobro(false); }}
      >
        <KeyboardAvoidingView
          style={styles.cobroFondo}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.cobroPanel}>
            <Text style={styles.cobroTitulo}>Finalizar sesión</Text>
            {cierreCotizado && (
              <>
                <Text style={styles.cobroTexto}>
                  Horas cobradas: {cierreCotizado.horasCobradas}
                </Text>
                <Text style={styles.cobroTexto}>
                  Tiempo: ${cierreCotizado.importeHoras.toFixed(2)} · Controles extra: ${cierreCotizado.importeControlesExtra.toFixed(2)}
                </Text>
                <Text style={styles.cobroTotal}>
                  Total: ${cierreCotizado.total.toFixed(2)}
                </Text>
                <Text style={styles.cobroEtiqueta}>Efectivo recibido ($)</Text>
                <TextInput
                  style={styles.cobroEntrada}
                  keyboardType="decimal-pad"
                  value={efectivoTexto}
                  onChangeText={setEfectivoTexto}
                  placeholder="Ej. 20.00"
                  placeholderTextColor={colors.textMuted}
                  editable={!accionEnCurso}
                  accessibilityLabel="Monto de efectivo recibido"
                />
                {pagoValido && (
                  <Text style={styles.cobroCambio}>
                    Cambio: ${Math.max(0, montoRecibido - cierreCotizado.total).toFixed(2)}
                  </Text>
                )}
                <Text style={styles.cobroAviso}>
                  Confirma únicamente cuando hayas recibido el efectivo. El cobro y el cierre serán reales.
                </Text>
                <View style={styles.actionRow}>
                  <ActionButton
                    grow
                    label="Cancelar"
                    onPress={() => setMostrarCobro(false)}
                    disabled={accionEnCurso}
                  />
                  <ActionButton
                    grow
                    primary
                    label={accionEnCurso ? 'Procesando...' : 'Confirmar cobro'}
                    onPress={() => void confirmarCobro()}
                    disabled={!pagoValido || accionEnCurso}
                  />
                </View>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </ScreenContainer>
  );
}
}
function ActionButton({
  label,
  onPress,
  primary,
  grow,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  primary?: boolean;
  grow?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.action,
        grow && styles.grow,
        primary && styles.actionPrimary,
        pressed && !disabled && { opacity: 0.8 },
      ]}
    >
      <Text
        style={styles.actionText}
        numberOfLines={1}
        adjustsFontSizeToFit
      >
        {label}
      </Text>
    </Pressable>
  );
}
const styles = StyleSheet.create({
  timerCard: {
    minHeight: 162,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.red,
    backgroundColor: colors.redBg,
    paddingHorizontal: 14,
    paddingTop: 14,
    paddingBottom: 14,
    marginHorizontal: 4,
  },
  timerPaused: {
    borderColor: colors.yellow,
    backgroundColor: colors.yellowBg,
  },
  timerBadge: {
    alignSelf: 'flex-start',
    minWidth: 0,
    height: 25,
    paddingHorizontal: 6,
  },
  timer: {
    fontFamily: fonts.montserratBold,
    fontSize: 46,
    lineHeight: 56,
    color: colors.text,
    marginTop: 8,
    fontVariant: ['tabular-nums'],
  },
  caption: {
    fontFamily: fonts.montserratBold,
    fontSize: 11,
    color: colors.yellow,
    marginTop: 4,
  },
  info: {
    marginHorizontal: 4,
    paddingTop: 4,
    paddingBottom: 12,
  },
  actions: {
    marginHorizontal: 4,
    gap: 8,
    paddingVertical: 12,
  },
  actionRow: {
    flexDirection: 'row',
    gap: 7,
  },
  grow: {
    flex: 1,
  },
  action: {
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'center',
    paddingHorizontal: 11,
  },
  actionPrimary: {
    backgroundColor: colors.red,
    borderColor: colors.red,
  },
  actionText: {
    fontFamily: fonts.montserratSemiBold,
    fontSize: 12.5,
    color: colors.text,
  },
  empty: {
    fontFamily: fonts.montserrat,
    fontSize: 13,
    color: colors.textMuted,
  },
  // Estilos nuevos del diálogo de cobro; los estilos originales de M-06 no se alteran.
  cobroFondo: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
  },
  cobroPanel: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 14,
    padding: 16,
    gap: 10,
    backgroundColor: colors.surfaceAlt,
  },
  cobroTitulo: {
    fontFamily: fonts.montserratBold,
    fontSize: 18,
    color: colors.text,
  },
  cobroTexto: {
    fontFamily: fonts.montserrat,
    fontSize: 12,
    color: colors.text,
  },
  cobroTotal: {
    fontFamily: fonts.montserratBold,
    fontSize: 20,
    color: colors.text,
  },
  cobroEtiqueta: {
    fontFamily: fonts.montserratSemiBold,
    fontSize: 13,
    color: colors.text,
  },
  cobroEntrada: {
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: colors.text,
    fontSize: 17,
  },
  cobroCambio: {
    fontFamily: fonts.montserratSemiBold,
    fontSize: 13,
    color: colors.green,
  },
  cobroAviso: {
    fontFamily: fonts.montserrat,
    fontSize: 11,
    color: colors.textMuted,
  },
});

/** Muestra "Consola 01 · Series X" consultando la consola actual de la sesión. */
function ConsolaInfo({
  claveConsola,
  info,
  onInfo,
}: {
  claveConsola: number;
  info: ConsolaVista | null;
  onInfo: (c: ConsolaVista | null) => void;
}) {
  useEffect(() => {
    if (info?.claveConsola === claveConsola) return;
    const control = new AbortController();
    obtenerConsolaPorClave(claveConsola, control.signal).then(onInfo).catch(() => onInfo(null));
    return () => control.abort();
  }, [claveConsola, info, onInfo]);
  return (
    <InfoField
      label="Consola"
      value={info ? `Consola ${pad2(info.numeroConsola)} · ${info.type}` : `Consola ${claveConsola}`}
    />
  );
}
