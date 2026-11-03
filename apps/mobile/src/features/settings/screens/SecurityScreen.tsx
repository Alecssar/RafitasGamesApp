import React, { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card, SectionLabel } from '../../../components/Card';
import { FormInput } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { notify } from '../../../utils/alerts';
import { Cargando, ErrorCarga } from '../../cash/components/EstadoCarga';
import {
  actualizarClaves,
  mensajeError,
  obtenerEstadoClaves,
  type EstadoClavesDto,
} from '../../more/services/masApi';

// Cambio de claves: solo el Dueño. No existe recuperación automática.
export function SecurityScreen() {
  const [estado, setEstado] = useState<EstadoClavesDto | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [staff, setStaff] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const control = new AbortController();
    setEstado(undefined);
    setError(null);

    obtenerEstadoClaves(control.signal)
      .then(setEstado)
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setError(mensajeError(e, 'No se pudo consultar la seguridad.'));
      });

    return () => control.abort();
  }, [intento]);

  if (error) {
    return (
      <ScreenContainer title="Seguridad / Claves">
        <ErrorCarga mensaje="No se pudo consultar la seguridad." detalle={error} onRetry={() => setIntento((n) => n + 1)} />
      </ScreenContainer>
    );
  }

  if (estado === undefined) {
    return (
      <ScreenContainer title="Seguridad / Claves">
        <Cargando />
      </ScreenContainer>
    );
  }

  // La primera vez todavía no hay clave del Dueño: no se pide la actual.
  const pideActual = estado.claveDuenoConfigurada;

  const onSave = async () => {
    const changingOwner = next || confirm;
    if (!changingOwner && !staff) return notify('Sin cambios', 'Captura la clave que deseas actualizar.');
    if (pideActual && !current) return notify('Clave actual', 'Captura la clave actual del Dueño para autorizar el cambio.');
    if (!pideActual && !next) return notify('Clave del Dueño', 'Primero registra la clave del Dueño.');
    if (changingOwner) {
      if (!next) return notify('Nueva clave', 'Captura la nueva clave.');
      if (next !== confirm) return notify('No coincide', 'La confirmación no coincide con la nueva clave.');
    }

    setGuardando(true);
    try {
      const nuevo = await actualizarClaves({
        claveActualDueno: pideActual ? current : null,
        nuevaClaveDueno: next || null,
        nuevaClaveEncargado: staff || null,
      });
      setEstado(nuevo);
      setCurrent('');
      setNext('');
      setConfirm('');
      setStaff('');
      notify('Claves actualizadas', 'Las claves se guardaron de forma segura.');
    } catch (e) {
      notify('No se pudieron actualizar', mensajeError(e, 'Intenta nuevamente.'));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScreenContainer title="Seguridad / Claves">
      <Card style={styles.panel}>
        <SectionLabel>CAPTURA / CONFIGURACIÓN</SectionLabel>
        <Text style={styles.group}>Clave del Dueño</Text>
        {pideActual ? (
          <FormInput label="Clave actual" value={current} onChangeText={setCurrent} placeholder="••••••••" secureTextEntry />
        ) : (
          <Text style={styles.hint}>Aún no hay clave del Dueño: registra la primera.</Text>
        )}
        <FormInput label="Nueva clave" value={next} onChangeText={setNext} placeholder="••••••••" secureTextEntry />
        <FormInput label="Confirmar nueva clave" value={confirm} onChangeText={setConfirm} placeholder="••••••••" secureTextEntry />
        <Text style={[styles.group, { marginTop: 16 }]}>Clave del Encargado</Text>
        <Text style={styles.hint}>
          {estado.claveEncargadoConfigurada ? 'Clave registrada · captura una nueva para cambiarla' : 'Sin clave registrada'}
        </Text>
        <FormInput label="Nueva clave general" value={staff} onChangeText={setStaff} placeholder="••••••••" secureTextEntry />
      </Card>
      <PrimaryButton label={guardando ? 'Guardando…' : 'Actualizar claves'} disabled={guardando} onPress={onSave} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  panel: {
    paddingTop: 13,
    paddingBottom: 18,
  },
  group: {
    fontFamily: fonts.montserratBold,
    fontSize: 13,
    color: colors.text,
    marginTop: 10,
  },
  hint: {
    fontFamily: fonts.lato,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 6,
  },
});
