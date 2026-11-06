import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from '../../components/Buttons';
import { Card } from '../../components/Card';
import { ScreenContainer } from '../../components/ScreenContainer';
import { StatusBadge } from '../../components/StatusBadge';
import { colors, fonts } from '../../constants/theme';
import { obtenerConfiguracion } from '../../features/settings/services/configuracionApi';
import {
  crearPromocion,
  obtenerTiposConsola,
  reemplazarPromocion,
  terminarPromocion,
  type TipoConsolaOpcionApi,
} from '../../features/settings/services/promocionesApi';
import type { PromocionConfigApi } from '../../types/configuracion';
import type { BadgeTone } from '../../types/index';
import { notify } from '../../utils/alerts';
import { money } from '../../utils/format';

type Resumen = { texto: string; badge: { label: string; tone: BadgeTone } };

/** Resume las promociones vigentes de una serie, como en el diseño: "3 h = $40 · 5 h = $60". */
function resumenSerie(promociones: PromocionConfigApi[], serie: 'S' | 'X'): Resumen {
  const clave = `series ${serie.toLowerCase()}`;
  const vigentes = promociones
    .filter((p) => p.vigente && p.tipoConsola.toLowerCase().includes(clave))
    .sort((a, b) => a.duracionHoras - b.duracionHoras);

  if (vigentes.length === 0) {
    return {
      texto: `Sin promoción vigente Series ${serie}`,
      badge: { label: 'Sin vigente', tone: 'gray' },
    };
  }

  const detalle = vigentes.map((p) => `${p.duracionHoras} h = ${money(p.precio, 0)}`).join(' · ');
  return {
    texto: `Promoción vigente Series ${serie} · ${detalle}`,
    badge: { label: 'Vigente', tone: 'green' },
  };
}

function PromoCard({ titulo, descripcion, badge }: { titulo: string; descripcion: string; badge: Resumen['badge'] }) {
  return (
    <Card flat style={styles.card}>
      <View style={styles.cardHead}>
        <Text style={styles.cardTitle}>{titulo}</Text>
        <StatusBadge label={badge.label} tone={badge.tone} />
      </View>
      <Text style={styles.cardDesc}>{descripcion}</Text>
    </Card>
  );
}

export function PromotionsScreen() {
  const [promociones, setPromociones] = useState<PromocionConfigApi[]>([]);
  const [tiposConsola, setTiposConsola] = useState<TipoConsolaOpcionApi[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  const [mostrarFormulario, setMostrarFormulario] = useState(false);
  const [consola, setConsola] = useState<number | null>(null);
  const [duracion, setDuracion] = useState('3');
  const [precio, setPrecio] = useState('');

  const cargarDatos = async () => {
    setError(null);
    try {
      const [configuracion, tipos] = await Promise.all([obtenerConfiguracion(), obtenerTiposConsola()]);
      setPromociones(configuracion.promociones);
      setTiposConsola(tipos);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudieron cargar las promociones.');
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    void cargarDatos();
  }, []);

  const historicas = promociones.filter((p) => !p.vigente);
  const serieS = resumenSerie(promociones, 'S');
  const serieX = resumenSerie(promociones, 'X');

  // Si ya hay una vigente de ese tipo y duración, guardar la reemplaza.
  const tipoSeleccionado = tiposConsola.find((t) => t.claveTipoConsola === consola) ?? null;
  const vigenteSeleccionada = tipoSeleccionado
    ? (promociones.find(
        (p) =>
          p.vigente &&
          p.tipoConsola.trim().toLowerCase() === tipoSeleccionado.nombre.trim().toLowerCase() &&
          p.duracionHoras === Number(duracion),
      ) ?? null)
    : null;

  const limpiarFormulario = () => {
    setConsola(null);
    setDuracion('3');
    setPrecio('');
    setMostrarFormulario(false);
  };

  const guardar = async () => {
    if (guardando) return;

    if (consola === null) {
      notify('Selecciona una consola', 'Elige Xbox Series S o Xbox Series X.');
      return;
    }

    const horas = Number(duracion);
    const importe = Number(precio.replace(',', '.'));

    if (!Number.isInteger(horas) || horas < 1 || horas > 24) {
      notify('Duración inválida', 'La duración debe ser de 1 a 24 horas.');
      return;
    }

    if (
      !precio.trim() ||
      !Number.isFinite(importe) ||
      importe <= 0 ||
      Math.abs(importe * 100 - Math.round(importe * 100)) > 1e-6
    ) {
      notify('Precio inválido', 'Captura un precio mayor a cero y con máximo dos decimales.');
      return;
    }

    setGuardando(true);
    try {
      const datos = {
        claveTipoConsola: consola,
        duracionHoras: horas,
        precio: importe,
        vigenciaDesde: null,
        vigenciaHasta: null,
      };

      if (vigenteSeleccionada) {
        await reemplazarPromocion(vigenteSeleccionada.clavePromocion, datos);
      } else {
        await crearPromocion(datos);
      }

      await cargarDatos();
      limpiarFormulario();
      notify('Promoción guardada', 'La promoción se registró correctamente.');
    } catch (e) {
      notify('No se pudo guardar', e instanceof Error ? e.message : 'Ocurrió un error al guardar.');
    } finally {
      setGuardando(false);
    }
  };

  const ejecutarTerminar = async (clave: number) => {
    setGuardando(true);
    try {
      await terminarPromocion(clave);
      await cargarDatos();
      limpiarFormulario();
      notify('Promoción terminada', 'La promoción ya no estará vigente.');
    } catch (e) {
      notify('No se pudo terminar', e instanceof Error ? e.message : 'Ocurrió un error.');
    } finally {
      setGuardando(false);
    }
  };

  const terminar = () => {
    if (!vigenteSeleccionada || guardando) return;
    const { clavePromocion, duracionHoras, precio: importe } = vigenteSeleccionada;

    Alert.alert(
      'Terminar promoción',
      `¿Terminar la promoción de ${duracionHoras} h (${money(importe, 0)})? Las operaciones anteriores conservan su precio.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Terminar', style: 'destructive', onPress: () => void ejecutarTerminar(clavePromocion) },
      ],
    );
  };

  return (
    <ScreenContainer title="Promociones">
      {error ? (
        <View style={styles.centro}>
          <Text style={styles.mensaje}>No se pudieron cargar las promociones.</Text>
          <Text style={styles.detalle}>{error}</Text>
          <PrimaryButton
            label="Reintentar"
            onPress={() => {
              setCargando(true);
              void cargarDatos();
            }}
          />
        </View>
      ) : cargando ? (
        <View style={styles.centro}>
          <ActivityIndicator color={colors.red} />
          <Text style={styles.detalle}>Cargando promociones…</Text>
        </View>
      ) : (
        <>
          <PromoCard titulo="PROMO S" descripcion={serieS.texto} badge={serieS.badge} />
          <PromoCard titulo="PROMO X" descripcion={serieX.texto} badge={serieX.badge} />
          <PromoCard
            titulo="PROMO HIST."
            descripcion={
              historicas.length === 0
                ? 'Preservar precios anteriores'
                : `Preservar precios anteriores · ${historicas.length} ${historicas.length === 1 ? 'registrada' : 'registradas'}`
            }
            badge={{ label: 'Histórica', tone: 'yellow' }}
          />

          {!mostrarFormulario ? (
            <PrimaryButton label="Configurar promoción" onPress={() => setMostrarFormulario(true)} />
          ) : (
            <Card flat style={styles.formulario}>
              <Text style={styles.formTitulo}>
                {vigenteSeleccionada ? 'REEMPLAZAR PROMOCIÓN' : 'NUEVA PROMOCIÓN'}
              </Text>

              <Text style={styles.etiqueta}>Tipo de consola</Text>
              <View style={styles.fila}>
                {tiposConsola.map((tipo) => {
                  const activo = consola === tipo.claveTipoConsola;
                  return (
                    <Pressable
                      key={tipo.claveTipoConsola}
                      style={[styles.opcion, activo && styles.opcionActiva]}
                      onPress={() => setConsola(tipo.claveTipoConsola)}
                      accessibilityRole="button"
                      accessibilityState={{ selected: activo }}
                    >
                      <Text style={styles.textoOpcion}>{tipo.nombre}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={styles.etiqueta}>Duración (horas)</Text>
              <View style={styles.duraciones}>
                {Array.from({ length: 24 }, (_, i) => i + 1).map((h) => {
                  const activo = duracion === String(h);
                  return (
                    <Pressable
                      key={h}
                      style={[styles.hora, activo && styles.opcionActiva]}
                      onPress={() => setDuracion(String(h))}
                      accessibilityRole="button"
                      accessibilityState={{ selected: activo }}
                    >
                      <Text style={styles.textoOpcion}>{h}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {vigenteSeleccionada ? (
                <Text style={styles.aviso}>
                  Ya hay una promoción vigente de {vigenteSeleccionada.duracionHoras} h a{' '}
                  {money(vigenteSeleccionada.precio, 0)}. Al guardar se reemplaza y el historial se conserva.
                </Text>
              ) : null}

              <Text style={styles.etiqueta}>Precio de la promoción</Text>
              <TextInput
                style={styles.input}
                value={precio}
                onChangeText={(v) => setPrecio(v.replace(/[^\d.,]/g, ''))}
                placeholder="Ej. 45.00"
                placeholderTextColor={colors.textMuted}
                keyboardType="decimal-pad"
                accessibilityLabel="Precio de la promoción"
              />

              <PrimaryButton
                label={
                  guardando ? 'Guardando...' : vigenteSeleccionada ? 'Reemplazar promoción' : 'Guardar promoción'
                }
                onPress={guardar}
              />

              {vigenteSeleccionada ? (
                <Pressable style={styles.terminar} onPress={terminar} accessibilityRole="button">
                  <Text style={styles.textoSecundario}>Terminar promoción vigente</Text>
                </Pressable>
              ) : null}

              <Pressable style={styles.cancelar} onPress={limpiarFormulario} accessibilityRole="button">
                <Text style={styles.textoSecundario}>Cancelar</Text>
              </Pressable>
            </Card>
          )}
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  centro: {
    alignItems: 'center',
    gap: 12,
    paddingVertical: 24,
  },
  mensaje: {
    fontFamily: fonts.latoBold,
    fontSize: 14,
    color: colors.text,
    textAlign: 'center',
  },
  detalle: {
    fontFamily: fonts.lato,
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'center',
  },
  card: {
    paddingHorizontal: 16,
    paddingVertical: 16,
    minHeight: 88,
    gap: 12,
  },
  cardHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    fontFamily: fonts.montserratBold,
    fontSize: 16,
    color: colors.text,
  },
  cardDesc: {
    fontFamily: fonts.lato,
    fontSize: 13.5,
    color: colors.textMuted,
  },
  formulario: {
    paddingHorizontal: 12,
    paddingVertical: 14,
    gap: 10,
  },
  formTitulo: {
    fontFamily: fonts.latoBold,
    fontSize: 13,
    color: colors.text,
  },
  etiqueta: {
    fontFamily: fonts.lato,
    fontSize: 11.5,
    color: colors.textMuted,
    marginTop: 4,
  },
  fila: {
    flexDirection: 'row',
    gap: 8,
  },
  opcion: {
    flex: 1,
    height: 44,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  opcionActiva: {
    borderColor: colors.red,
    backgroundColor: '#3A1D22',
  },
  textoOpcion: {
    fontFamily: fonts.latoBold,
    fontSize: 13,
    color: colors.text,
  },
  duraciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  hora: {
    width: 40,
    height: 40,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aviso: {
    fontFamily: fonts.lato,
    fontSize: 11.5,
    color: colors.yellow,
  },
  input: {
    fontFamily: fonts.latoBold,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.surfaceAlt,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  terminar: {
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.red,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelar: {
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textoSecundario: {
    fontFamily: fonts.latoBold,
    fontSize: 13,
    color: colors.text,
  },
});