import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card, SectionLabel } from '../../../components/Card';
import { SelectField, Stepper } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { CONTROLS_INCLUDED, CONTROLS_MAX } from '../../../constants/business';
import { colors, fonts } from '../../../constants/theme';

import { useNavigation, useRouteParams } from '../../../navigation/NavigationContext';


import type { SessionMode } from '../../../types/index';
import { notify } from '../../../utils/alerts';
import { pad2 } from '../../../utils/format';

import {
  asignarTipoConsola,
  obtenerConsolaPorClave,
  obtenerTiposConsola,
  tipoCorto,
  type ConsolaVista,
  type TipoConsolaDto,
} from '../../consoles/services/consolasApi';

import {
  obtenerOpcionesSesion,
  cotizarSesion,
  type OpcionSesionDto,
} from '../services/sesionesApi';



const MODES: SessionMode[] = ['Fijo', 'Promoción', 'Abierto'];

export function SessionConfigScreen() {
  const { consoleId, claveDesvelada } = useRouteParams('SessionConfig');

  const { navigate } = useNavigation();

  const [mode, setMode] = useState<SessionMode | null>(null);
  const [optionIndex, setOptionIndex] = useState<number | null>(null);
  const [controls, setControls] = useState(CONTROLS_INCLUDED);
  const [consolaApi, setConsolaApi] = useState<ConsolaVista | null>(null);
  const [opcionesApi, setOpcionesApi] = useState<OpcionSesionDto[]>([]);
  const [cargandoApi, setCargandoApi] = useState(true);
  const [errorApi, setErrorApi] = useState<string | null>(null);
  // El tipo (Series S / X) lo elige el encargado: las consolas físicas pueden cambiar.
  const [tipos, setTipos] = useState<TipoConsolaDto[]>([]);
  const [tipoElegido, setTipoElegido] = useState<number | null>(null);

  useEffect(() => {
    const control = new AbortController();
    obtenerTiposConsola(control.signal).then(setTipos).catch(() => setTipos([]));
    return () => control.abort();
  }, []);

  const elegirTipo = async (claveTipo: number) => {
    try {
      const consola = await asignarTipoConsola(consoleId, claveTipo);
      const opciones = await obtenerOpcionesSesion(consoleId);
      setConsolaApi(consola);
      setOpcionesApi(opciones);
      setTipoElegido(claveTipo);
      if (!claveDesvelada) {
        setMode(null);
        setOptionIndex(null);
      } else {
        setOptionIndex(opciones.some((o) => o.modalidad === 'Abierto') ? 0 : null);
      }
    } catch (error: unknown) {
      notify('No se pudo asignar el tipo', error instanceof Error ? error.message : 'Intenta nuevamente.');
    }
  };

  useEffect(() => {
  const controller = new AbortController();

  const cargarConfiguracion = async () => {
    setCargandoApi(true);
    setErrorApi(null);

    try {
      const [consola, opciones] = await Promise.all([
        obtenerConsolaPorClave(consoleId, controller.signal),
        obtenerOpcionesSesion(consoleId, controller.signal),
      ]);

      if (!controller.signal.aborted) {
        setConsolaApi(consola);
        setOpcionesApi(opciones);
      }
    } catch (error: unknown) {
      if (!controller.signal.aborted) {
        setErrorApi(
          error instanceof Error
            ? error.message
            : 'No fue posible consultar la configuración.'
        );
      }
    } finally {
      if (!controller.signal.aborted) {
        setCargandoApi(false);
      }
    }
  };

  void cargarConfiguracion();

  return () => {
    controller.abort();
  };
}, [consoleId]);







// Una desvelada ya está pagada: su sesión se registra como tiempo abierto
// sin cobro (el cierre devuelve $0), por eso no se ofrecen otras modalidades.
const modosPermitidos: SessionMode[] = claveDesvelada ? ['Abierto'] : MODES;

useEffect(() => {
  if (!claveDesvelada || mode || opcionesApi.length === 0) return;
  setMode('Abierto');
  setOptionIndex(opcionesApi.some((o) => o.modalidad === 'Abierto') ? 0 : null);
}, [claveDesvelada, mode, opcionesApi]);

const options = useMemo(() => {
  if (!mode) return [];

  return opcionesApi
    .filter((opcion) => opcion.modalidad === mode)
    .map((opcion) => ({
      label: opcion.etiqueta,
      hours: opcion.duracionMinutos === null
        ? null
        : opcion.duracionMinutos / 60,
      price: opcion.precioBase,
      disabled: false,
    }));
}, [mode, opcionesApi]);



const onContinue = async () => {
  if (cargandoApi || errorApi || !consolaApi) {
    return notify(
      'Error de conexión',
      errorApi ?? 'La información todavía no está disponible.'
    );
  }

  if (consolaApi.status !== 'Disponible') {
    return notify('Consola no disponible', 'No se puede cotizar esta consola.');
  }

  if (tipoElegido === null) {
    return notify('Falta información', 'Elige si la consola es Series S o Series X.');
  }

  if (!mode || optionIndex === null) {
    return notify('Falta información', 'Selecciona modalidad y duración.');
  }

  const seleccion = opcionesApi
    .filter((opcion) => opcion.modalidad === mode)[optionIndex];

  if (!seleccion) {
    return notify('Opción inválida', 'Selecciona una opción vigente.');
  }

  try {
    const cotizacion = await cotizarSesion({
      claveConsola: consolaApi.claveConsola,
      modalidad: mode,
      cantidadControles: controls,
      duracionMinutos: mode === 'Fijo'
        ? seleccion.duracionMinutos
        : null,
      clavePromocion: mode === 'Promoción'
        ? seleccion.clavePromocion
        : null,
    });

    navigate('SessionSummary', {
  consoleId: consolaApi.claveConsola,
  mode,
  optionIndex,
  controls,
  cotizacion,
  numeroConsola: consolaApi.numeroConsola,
  tipoConsola: consolaApi.type,
  claveDesvelada,
});
  } catch (error: unknown) {
    notify(
      'Error al cotizar',
      error instanceof Error ? error.message : 'Error desconocido.'
    );
  }
};



  return (
    <ScreenContainer title="Configurar sesión">
      <Card style={styles.panel}>
        <SectionLabel>CAPTURA / CONFIGURACIÓN</SectionLabel>

        <Text style={styles.label}>Consola</Text>
        <View style={styles.readonly}>
          <Text style={styles.readonlyText}>
            {cargandoApi
            ? 'Cargando consola...'
            : errorApi
            ? 'Error al consultar consola'
            : consolaApi
            ? `Consola ${pad2(consolaApi.numeroConsola)}`
            : 'Consola no disponible'}
          </Text>
        </View>


        <View style={styles.gap} />
        <SelectField
          label="Tipo de consola"
          value={tipoElegido}
          placeholder="Series S / Series X"
          options={tipos.map((t) => ({ label: tipoCorto(t.nombre), value: t.claveTipoConsola }))}
          onChange={(v) => void elegirTipo(v)}
        />

        <View style={styles.gap} />
        <SelectField
          label="Modalidad"
          value={mode}
          placeholder="Fijo / Promoción / Abierto"
          options={modosPermitidos.map((m) => ({
            label: m === 'Fijo' ? 'Fijo (tiempo normal)' : m === 'Abierto' ? 'Tiempo abierto' : 'Promoción',
            value: m,
          }))}
          onChange={(m) => {
            setMode(m);
          const next = opcionesApi.filter((opcion) => opcion.modalidad === m);
          setOptionIndex(next.length > 0 ? 0 : null);

          }}
        />

        <View style={styles.gap} />
        <SelectField
          label="Duración o promoción"
          value={optionIndex}
          placeholder={mode ? 'Seleccionar opción vigente' : 'Seleccionar opción vigente'}
          options={options.map((o, i) => ({ label: o.label, value: i, disabled: o.disabled }))}
          onChange={setOptionIndex}
        />

        <View style={styles.gap} />
        <Text style={styles.label}>Controles</Text>
        <View style={styles.readonly}>
          <Stepper
            variant="inline"
            value={controls}
            min={1}
            max={CONTROLS_MAX}
            onChange={setControls}
            color={colors.text}
            light
            label="controles"
          />
          <Text style={styles.max}>(máx. {CONTROLS_MAX})</Text>
        </View>
      </Card>

      <PrimaryButton label="Continuar al resumen" onPress={onContinue} style={{ marginTop: 8 }} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  panel: {
    minHeight: 354,
    paddingTop: 13,
  },
  label: {
    fontFamily: fonts.montserrat,
    fontSize: 11.5,
    color: colors.textMuted,
    marginTop: 10,
    marginBottom: 6,
  },
  readonly: {
    minHeight: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  readonlyText: {
    fontFamily: fonts.montserrat,
    fontSize: 13,
    color: colors.text,
  },
  max: {
    fontFamily: fonts.montserrat,
    fontSize: 13,
    color: colors.text,
  },
  gap: {
    height: 8,
  },
});
