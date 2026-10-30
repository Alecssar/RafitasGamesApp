import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card } from '../../../components/Card';
import { KeyValueRow, Stepper } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation } from '../../../navigation/NavigationContext';
import { notify } from '../../../utils/alerts';
import { money } from '../../../utils/format';
import { Cargando, ErrorCarga } from '../components/EstadoCarga';
import {
  abrirJornada,
  fechaHoraLocal,
  leerMonto,
  mensajeError,
  obtenerArticulos,
  obtenerResumenCaja,
  type ArticuloDto,
  type ResumenCajaDto,
} from '../services/cajaApi';

type Datos =
  | { tipo: 'abierta'; resumen: ResumenCajaDto }
  | { tipo: 'nueva'; articulos: ArticuloDto[] };

export function OpenDayScreen() {
  const { goBack } = useNavigation();

  const [datos, setDatos] = useState<Datos | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [intento, setIntento] = useState(0);

  const [fondo, setFondo] = useState('');
  const [conteo, setConteo] = useState<number[]>([]);
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    const control = new AbortController();
    setDatos(undefined);
    setError(null);

    (async () => {
      // Si ya hay una jornada abierta, se muestra su registro de apertura (solo lectura).
      const resumen = await obtenerResumenCaja(control.signal);
      if (resumen) {
        setDatos({ tipo: 'abierta', resumen });
        return;
      }
      const articulos = await obtenerArticulos(control.signal);
      setConteo(articulos.map(() => 0));
      setDatos({ tipo: 'nueva', articulos });
    })().catch((e: unknown) => {
      if (control.signal.aborted) return;
      setError(mensajeError(e, 'No se pudo cargar la apertura.'));
    });

    return () => control.abort();
  }, [intento]);

  if (error) {
    return (
      <ScreenContainer title="Abrir jornada">
        <ErrorCarga mensaje="No se pudo cargar la apertura." detalle={error} onRetry={() => setIntento((n) => n + 1)} />
      </ScreenContainer>
    );
  }

  if (datos === undefined) {
    return (
      <ScreenContainer title="Abrir jornada">
        <Cargando />
      </ScreenContainer>
    );
  }

  // ---------- Jornada ya abierta: registro de apertura (solo lectura) ----------
  if (datos.tipo === 'abierta') {
    const r = datos.resumen;
    const unidades = r.conteoInicial.reduce((s, a) => s + a.cantidad, 0);
    return (
      <ScreenContainer title="Registro de apertura">
        <Card flat style={styles.section}>
          <Text style={styles.stepTitle}>JORNADA ABIERTA · SOLO LECTURA</Text>
          <Text style={styles.fund}>{money(r.fondoInicial)}</Text>
          <Text style={styles.green}>Fondo inicial · Abierta el {fechaHoraLocal(r.fechaHoraApertura)}</Text>
        </Card>
        <Card flat style={styles.section}>
          <Text style={styles.blockTitle}>CONTEO INICIAL DE ARTÍCULOS</Text>
          {r.conteoInicial.map((a) => (
            <KeyValueRow key={a.claveTipoArticulo} label={a.nombre} value={String(a.cantidad)} />
          ))}
          <Text style={styles.muted}>
            {r.conteoInicial.length} tipos de artículo · {unidades} unidades registradas
          </Text>
        </Card>
        <PrimaryButton label="Volver a la caja" onPress={goBack} />
      </ScreenContainer>
    );
  }

  // ---------- Nueva apertura ----------
  const articulos = datos.articulos;
  const unidades = conteo.reduce((a, b) => a + b, 0);

  const onConfirm = async () => {
    const valor = leerMonto(fondo);
    if (!(valor > 0)) return notify('Fondo inicial', 'El fondo inicial es obligatorio.');
    if (articulos.length === 0) {
      return notify('Conteo inicial', 'No hay artículos en el catálogo para contar.');
    }

    setGuardando(true);
    try {
      await abrirJornada(
        valor,
        articulos.map((a, i) => ({ claveTipoArticulo: a.claveTipoArticulo, cantidad: conteo[i] ?? 0 }))
      );
      notify('Jornada abierta', 'Fondo y conteo inicial registrados. La fecha y hora se guardaron automáticamente.', goBack);
    } catch (e) {
      notify('No se pudo abrir la jornada', mensajeError(e, 'Intenta nuevamente.'));
    } finally {
      setGuardando(false);
    }
  };

  return (
    <ScreenContainer title="Abrir jornada">
      <Card flat style={styles.section}>
        <Text style={styles.stepTitle}>1 · FONDO INICIAL</Text>
        <View style={styles.fundRow}>
          <Text style={styles.fund}>$</Text>
          <TextInput
            value={fondo}
            onChangeText={setFondo}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor={colors.textMuted}
            style={[styles.fund, styles.fundInput]}
            accessibilityLabel="Fondo inicial"
            selectTextOnFocus
          />
        </View>
        <Text style={styles.green}>Captura obligatoria · Fecha/hora automáticas</Text>
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.blockTitle}>2 · CONTEO INICIAL DE ARTÍCULOS</Text>
        <Text style={styles.muted}>Tipos existentes en el catálogo · cantidades físicas</Text>
        <View style={{ gap: 6, marginTop: 4, marginBottom: 18 }}>
          {articulos.map((a, i) => (
            <View key={a.claveTipoArticulo} style={styles.itemRow}>
              <Text style={styles.itemName}>{a.nombre}</Text>
              <Stepper
                value={conteo[i] ?? 0}
                min={0}
                max={999}
                label={a.nombre}
                onChange={(v) => setConteo((lista) => lista.map((x, j) => (j === i ? v : x)))}
              />
            </View>
          ))}
        </View>
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.readyTitle}>● CONTEO INICIAL PREPARADO</Text>
        <Text style={styles.readyText}>
          {articulos.length} tipos de artículo · {unidades} unidades registradas
        </Text>
        <Text style={styles.muted}>Se guarda junto con el fondo al abrir la jornada.</Text>
      </Card>

      <PrimaryButton
        label={guardando ? 'Guardando…' : 'Confirmar apertura de jornada'}
        disabled={guardando}
        onPress={onConfirm}
        labelStyle={styles.cta}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 12,
    paddingVertical: 12,
    gap: 5,
  },
  stepTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 12,
    color: '#C9CCD2',
  },
  fundRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  fund: {
    fontFamily: fonts.lato,
    fontSize: 26,
    color: colors.text,
  },
  fundInput: {
    flex: 1,
    paddingVertical: 2,
    paddingHorizontal: 0,
  },
  green: {
    fontFamily: fonts.lato,
    fontSize: 10.5,
    color: colors.green,
  },
  blockTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 13,
    color: colors.text,
  },
  muted: {
    fontFamily: fonts.lato,
    fontSize: 10.5,
    color: colors.textMuted,
  },
  itemRow: {
    minHeight: 46,
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: 8,
    paddingRight: 34,
  },
  itemName: {
    fontFamily: fonts.latoBold,
    fontSize: 12,
    color: colors.text,
    alignSelf: 'flex-start',
    marginTop: 8,
  },
  readyTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 12,
    color: colors.green,
  },
  readyText: {
    fontFamily: fonts.latoBold,
    fontSize: 12,
    color: colors.text,
  },
  cta: {
    fontFamily: fonts.latoBold,
    fontSize: 14,
  },
});
