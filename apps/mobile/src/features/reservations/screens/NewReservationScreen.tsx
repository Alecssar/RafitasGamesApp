import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card, SectionLabel } from '../../../components/Card';
import { FormInput, SelectField } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { TOLERANCE_MINUTES } from '../../../constants/business';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation } from '../../../navigation/NavigationContext';
import { notify } from '../../../utils/alerts';
import { pad2 } from '../../../utils/format';
import { Cargando, ErrorCarga } from '../../cash/components/EstadoCarga';
import { obtenerConsolas, type ConsolaVista } from '../../consoles/services/consolasApi';
import { crearApartado, mensajeError } from '../../more/services/masApi';

// Apartado normal: mismo día, sin anticipo, tolerancia de 10 minutos.
const HOURS = ['12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '18:30', '19:00', '20:00', '21:00', '22:00'];

/** Fecha y hora de hoy (hora local) para "HH:mm". */
function hoyA(hora: string): Date {
  const [h, m] = hora.split(':').map(Number);
  const f = new Date();
  f.setHours(h, m, 0, 0);
  return f;
}

export function NewReservationScreen() {
  const { goBack } = useNavigation();

  const [consolas, setConsolas] = useState<ConsolaVista[] | undefined>(undefined);
  const [errorCarga, setErrorCarga] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  const [client, setClient] = useState('');
  const [phone, setPhone] = useState('');
  const [consoleId, setConsoleId] = useState<number | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const control = new AbortController();
    setConsolas(undefined);
    setErrorCarga(null);

    obtenerConsolas(control.signal)
      .then(setConsolas)
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setErrorCarga(mensajeError(e, 'No se pudieron cargar las consolas.'));
      });

    return () => control.abort();
  }, [intento]);

  // Solo horas que todavía no pasan (con la tolerancia).
  const horas = useMemo(() => {
    const limite = Date.now() - TOLERANCE_MINUTES * 60 * 1000;
    return HOURS.filter((h) => hoyA(h).getTime() >= limite);
  }, []);

  if (errorCarga) {
    return (
      <ScreenContainer title="Nuevo apartado">
        <ErrorCarga mensaje="No se pudieron cargar las consolas." detalle={errorCarga} onRetry={() => setIntento((n) => n + 1)} />
      </ScreenContainer>
    );
  }

  if (consolas === undefined) {
    return (
      <ScreenContainer title="Nuevo apartado">
        <Cargando />
      </ScreenContainer>
    );
  }

  const available = consolas.filter((c) => c.status === 'Disponible');
  const elegida = available.find((c) => c.claveConsola === consoleId);

  const onSave = async () => {
    const e: Record<string, string> = {};
    if (!client.trim()) e.client = 'Captura el nombre del cliente';
    if (phone.replace(/\D/g, '').length < 8) e.phone = 'Captura un teléfono de contacto';
    if (!consoleId) e.console = 'Selecciona una consola disponible';
    if (!time) e.time = 'Selecciona la hora';
    setErrors(e);
    if (Object.keys(e).length || !consoleId || !time) return;

    setGuardando(true);
    try {
      const creado = await crearApartado({
        nombreCliente: client.trim(),
        telefonoCliente: phone.trim(),
        claveConsola: consoleId,
        fechaHoraReservada: hoyA(time).toISOString(),
      });
      notify(
        'Apartado guardado',
        `${creado.folio} · Consola ${pad2(creado.numeroConsola)} · Hoy ${time}. Tolerancia de ${creado.toleranciaMinutos} minutos.`,
        goBack
      );
    } catch (err) {
      notify('No se pudo guardar el apartado', mensajeError(err, 'Intenta nuevamente.'));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScreenContainer title="Nuevo apartado">
      <Card style={styles.panel}>
        <SectionLabel>CAPTURA / CONFIGURACIÓN</SectionLabel>
        <FormInput label="Cliente" value={client} onChangeText={setClient} placeholder="Nombre" error={errors.client} />
        <FormInput label="Teléfono" value={phone} onChangeText={setPhone} placeholder="Contacto" keyboardType="phone-pad" error={errors.phone} />
        <SelectField
          label="Consola"
          value={consoleId}
          placeholder={available.length ? 'Seleccionar disponible' : 'Sin consolas disponibles'}
          options={available.map((c) => ({ label: `Consola ${pad2(c.numeroConsola)} · ${c.type}`, value: c.claveConsola }))}
          onChange={setConsoleId}
        />
        {errors.console ? <Text style={styles.error}>{errors.console}</Text> : null}
        <SelectField
          label="Hora"
          value={time}
          icon="calendar"
          placeholder={horas.length ? 'Seleccionar hora' : 'Sin horarios para hoy'}
          options={horas.map((h) => ({ label: `Hoy · ${h}`, value: h }))}
          onChange={setTime}
        />
        {errors.time ? <Text style={styles.error}>{errors.time}</Text> : null}
        {elegida ? <Text style={styles.hint}>La consola no se bloquea: se inicia la sesión cuando llegue el cliente.</Text> : null}
      </Card>
      <PrimaryButton label={guardando ? 'Guardando…' : 'Guardar apartado'} disabled={guardando} onPress={onSave} />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  panel: {
    minHeight: 344,
    paddingTop: 13,
  },
  error: {
    fontFamily: fonts.montserratMedium,
    fontSize: 11,
    color: colors.red,
    marginTop: 4,
  },
  hint: {
    fontFamily: fonts.lato,
    fontSize: 10.5,
    color: colors.textMuted,
    marginTop: 10,
  },
});
