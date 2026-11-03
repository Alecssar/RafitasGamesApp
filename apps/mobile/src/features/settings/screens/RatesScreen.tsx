import React, { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card, SectionLabel } from '../../../components/Card';
import { FormInput, SelectField } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { notify } from '../../../utils/alerts';
import { money } from '../../../utils/format';
import { Cargando, ErrorCarga } from '../../cash/components/EstadoCarga';
import {
  actualizarTarifas,
  mensajeError,
  obtenerTarifas,
  type ConfiguracionTarifasDto,
} from '../../more/services/masApi';

function leerImporte(texto: string): number {
  const limpio = texto.replace(/[^0-9.]/g, '');
  return limpio === '' ? Number.NaN : Number(limpio);
}

export function RatesScreen() {
  const [config, setConfig] = useState<ConfiguracionTarifasDto | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  const [rate, setRate] = useState<string | null>(null);
  const [value, setValue] = useState('');
  const [extra, setExtra] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const control = new AbortController();
    setConfig(undefined);
    setError(null);

    obtenerTarifas(control.signal)
      .then(setConfig)
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setError(mensajeError(e, 'No se pudieron cargar las tarifas.'));
      });

    return () => control.abort();
  }, [intento]);

  if (error) {
    return (
      <ScreenContainer title="Tarifas y cargos">
        <ErrorCarga mensaje="No se pudieron cargar las tarifas." detalle={error} onRetry={() => setIntento((n) => n + 1)} />
      </ScreenContainer>
    );
  }

  if (config === undefined) {
    return (
      <ScreenContainer title="Tarifas y cargos">
        <Cargando />
      </ScreenContainer>
    );
  }

  const opciones = config.tarifas.map((t) => ({
    label: `${t.descripcion} (actual ${money(t.precioActual, 0)})`,
    value: t.clave,
  }));

  const onSave = async () => {
    const nuevoPrecio = leerImporte(value);
    const nuevoExtra = leerImporte(extra);
    const cambiaExtra = !Number.isNaN(nuevoExtra);

    if (!rate && !cambiaExtra) return notify('Sin cambios', 'Selecciona una tarifa o captura el cargo extra.');
    if (rate && !(nuevoPrecio > 0)) return notify('Valor nuevo', 'Captura el importe aplicable.');

    setGuardando(true);
    try {
      // Los precios anteriores se preservan; el cambio aplica a operaciones futuras.
      const actualizada = await actualizarTarifas({
        claveTarifa: rate,
        nuevoPrecio: rate ? nuevoPrecio : null,
        nuevoPrecioControlExtra: cambiaExtra ? nuevoExtra : null,
      });
      setConfig(actualizada);
      setRate(null);
      setValue('');
      setExtra('');
      notify('Tarifa guardada', 'El cambio aplica a operaciones futuras. Lo ya cobrado conserva su precio.');
    } catch (e) {
      notify('No se pudo guardar', mensajeError(e, 'Intenta nuevamente.'));
    } finally {
      setGuardando(false);
    }
  };

  const extraActual = config.precioControlExtra;

  return (
    <ScreenContainer title="Tarifas y cargos">
      <Card style={styles.panel}>
        <SectionLabel>CAPTURA / CONFIGURACIÓN</SectionLabel>
        <SelectField label="Tarifa seleccionada" value={rate} placeholder="Series S / Series X" options={opciones} onChange={setRate} icon="none" />
        <FormInput label="Valor nuevo" value={value} onChangeText={setValue} placeholder="Importe aplicable" keyboardType="decimal-pad" />
        <FormInput
          label="Cargo extra"
          value={extra}
          onChangeText={setExtra}
          placeholder={extraActual !== null ? `Actual ${money(extraActual, 0)} por control` : 'Importe por control'}
          keyboardType="decimal-pad"
        />
      </Card>
      <PrimaryButton
        label={guardando ? 'Guardando…' : 'Guardar para operaciones futuras'}
        disabled={guardando}
        onPress={onSave}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  panel: {
    minHeight: 278,
    paddingTop: 13,
  },
});
