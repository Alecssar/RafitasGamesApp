import { Feather } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card } from '../../../components/Card';
import { OptionSheet, Stepper, type SelectOption } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { StatusBadge } from '../../../components/StatusBadge';
import { OVERNIGHT_MAX_PEOPLE_PER_CONSOLE } from '../../../constants/business';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation } from '../../../navigation/NavigationContext';
import type { CotizarDesveladaRespuestaApi } from '../../../types/desvelada';
import { notify } from '../../../utils/alerts';
import { money } from '../../../utils/format';
import {
  cotizarDesvelada,
  obtenerConsolasParaDesvelada,
  registrarDesvelada,
  type ConsolaOpcionApi,
} from '../services/desveladasEscrituraApi';
import { obtenerTiposConsola, tipoCorto, type TipoConsolaDto } from '../../consoles/services/consolasApi';

const HOURS = ['21:00', '22:00', '23:00'];
const DIAS_CORTOS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

type Fila = { claveConsola: number; personas: number; tipo: number | null };
type Sheet =
  | { kind: 'date' }
  | { kind: 'hour' }
  | { kind: 'console'; index: number }
  | { kind: 'tipo'; index: number }
  | null;

function construirDias(): { value: string; label: string }[] {
  const hoy = new Date();
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + i);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const label = i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : `${DIAS_CORTOS[d.getDay()]} ${dd}/${mm}`;
    return { value: `${d.getFullYear()}-${mm}-${dd}`, label };
  });
}

/** Fecha y hora locales -> ISO en UTC (termina en "Z"), como la espera la API. */
function aIsoUtc(dia: string, hora: string): string {
  const [y, m, d] = dia.split('-').map(Number);
  const [hh, mm] = hora.split(':').map(Number);
  return new Date(y, m - 1, d, hh, mm).toISOString();
}

export function NewOvernightScreen() {
  const { navigate } = useNavigation();
  const dias = useMemo(construirDias, []);

  const [consolas, setConsolas] = useState<ConsolaOpcionApi[] | null>(null);
  const [errorConsolas, setErrorConsolas] = useState<string | null>(null);
  const [intentoConsolas, setIntentoConsolas] = useState(0);

  const [cliente, setCliente] = useState('');
  const [telefono, setTelefono] = useState('');
  // Regla del negocio: la desvelada es siempre del día de hoy a las 21:00.
  // Una desvelada para otro día la autoriza el dueño y se registra ese día.
  const [dia] = useState<string | null>(() => dias[0].value);
  const [hora] = useState<string | null>('21:00');
  const [items, setItems] = useState<Fila[]>([]);
  const [sheet, setSheet] = useState<Sheet>(null);

  const [cotizacion, setCotizacion] = useState<CotizarDesveladaRespuestaApi | null>(null);
  const [errorCotizacion, setErrorCotizacion] = useState<string | null>(null);
  const [cotizando, setCotizando] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const fechaIso = dia && hora ? aIsoUtc(dia, hora) : null;
  const [tipos, setTipos] = useState<TipoConsolaDto[]>([]);
  useEffect(() => {
    const control = new AbortController();
    obtenerTiposConsola(control.signal).then(setTipos).catch(() => setTipos([]));
    return () => control.abort();
  }, []);
  // Solo se cotiza cuando todas las consolas tienen tipo elegido.
  const filasListas = items.length > 0 && items.every((i) => i.tipo !== null);
  const clave = filasListas ? items.map((i) => `${i.claveConsola}:${i.personas}:${i.tipo}`).join(',') : '';

  // 1) Consolas físicas desde la API
  useEffect(() => {
    const control = new AbortController();
    setErrorConsolas(null);

    obtenerConsolasParaDesvelada(control.signal)
      .then((lista) => {
        setConsolas(lista);
      })
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setErrorConsolas(e instanceof Error ? e.message : 'No se pudieron cargar las consolas.');
      });

    return () => control.abort();
  }, [intentoConsolas]);

  // 2) Cotización en el servidor: total y anticipo mínimo los calcula la API
  useEffect(() => {
    if (!fechaIso || !filasListas) {
      setCotizacion(null);
      setErrorCotizacion(null);
      return undefined;
    }

    const control = new AbortController();
    setCotizando(true);
    setErrorCotizacion(null);

    cotizarDesvelada(
      {
        fechaHoraProgramada: fechaIso,
        consolas: items.map((i) => ({ claveConsola: i.claveConsola, cantidadPersonas: i.personas, claveTipoConsola: i.tipo })),
      },
      control.signal
    )
      .then((r) => setCotizacion(r))
      .catch((e: unknown) => {
        if (control.signal.aborted) return;
        setCotizacion(null);
        setErrorCotizacion(e instanceof Error ? e.message : 'No se pudo calcular la cotización.');
      })
      .finally(() => {
        if (!control.signal.aborted) setCotizando(false);
      });

    return () => control.abort();
  }, [fechaIso, clave]);

  if (consolas === null) {
    return (
      <ScreenContainer title="Nueva desvelada" subtitle="Distribuye personas por consola">
        {errorConsolas ? (
          <View style={styles.centro}>
            <Text style={styles.mensaje}>No se pudieron cargar las consolas.</Text>
            <Text style={styles.detalle}>{errorConsolas}</Text>
            <PrimaryButton label="Reintentar" onPress={() => setIntentoConsolas((n) => n + 1)} />
          </View>
        ) : (
          <View style={styles.centro}>
            <ActivityIndicator color={colors.red} />
            <Text style={styles.detalle}>Cargando consolas…</Text>
          </View>
        )}
      </ScreenContainer>
    );
  }

  const consolaDe = (claveConsola: number) => consolas.find((c) => c.claveConsola === claveConsola);
  const nombreConsola = (c?: ConsolaOpcionApi) =>
    c ? `Consola ${String(c.numeroConsola).padStart(2, '0')}` : 'Consola';
  const nombreTipo = (t: number | null) => {
    const tipo = tipos.find((x) => x.claveTipoConsola === t);
    return tipo ? tipoCorto(tipo.nombre) : 'Elegir tipo';
  };
  const usadas = new Set(items.map((i) => i.claveConsola));
  const personasTotal = items.reduce((suma, i) => suma + i.personas, 0);

  const agregarConsola = () => {
    const siguiente = consolas.find((c) => !usadas.has(c.claveConsola));
    if (!siguiente) return;
    setItems((lista) => [...lista, { claveConsola: siguiente.claveConsola, personas: 1, tipo: null }]);
  };

  const onRegistrar = async () => {
    if (guardando) return;

    const tel = telefono.replace(/\D/g, '');
    if (!cliente.trim() || tel.length !== 10 || !fechaIso) {
      notify('Datos obligatorios', 'Captura cliente, teléfono (10 dígitos), fecha y hora de la desvelada.');
      return;
    }
    if (items.length === 0) {
      notify('Sin consolas', 'Agrega al menos una consola física.');
      return;
    }
    if (!filasListas) {
      notify('Falta el tipo', 'Elige si cada consola es Series S o Series X.');
      return;
    }
    if (cotizacion === null) {
      notify('No se puede registrar', errorCotizacion ?? 'Espera a que se calcule la cotización.');
      return;
    }

    setGuardando(true);
    try {
      const r = await registrarDesvelada({
        nombreCliente: cliente.trim(),
        telefonoCliente: tel,
        fechaHoraProgramada: fechaIso,
        consolas: items.map((i) => ({ claveConsola: i.claveConsola, cantidadPersonas: i.personas, claveTipoConsola: i.tipo })),
      });
      setGuardando(false);
      notify(
        'Desvelada registrada',
        `Queda Pendiente hasta cubrir el anticipo mínimo de ${money(r.anticipoMinimo, 0)} y confirmarla.`
      );
      navigate('OvernightDetail', { id: String(r.claveDesvelada) });
    } catch (e) {
      setGuardando(false);
      notify('No se pudo registrar', e instanceof Error ? e.message : 'Error desconocido.');
    }
  };

  const opcionesSheet: SelectOption<string | number>[] =
    sheet?.kind === 'date'
      ? dias.map((d) => ({ label: d.label, value: d.value }))
      : sheet?.kind === 'hour'
        ? HOURS.map((h) => ({ label: h, value: h }))
        : sheet?.kind === 'tipo'
          ? tipos.map((t) => ({ label: tipoCorto(t.nombre), value: t.claveTipoConsola }))
          : sheet?.kind === 'console'
          ? consolas.map((c) => ({
              label: nombreConsola(c),
              value: c.claveConsola,
              disabled: usadas.has(c.claveConsola) && items[sheet.index].claveConsola !== c.claveConsola,
            }))
          : [];

  return (
    <ScreenContainer title="Nueva desvelada" subtitle="Distribuye personas por consola">
      <Card flat style={styles.section}>
        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>01  DATOS DE RESERVA</Text>
          <Text style={styles.required}>Obligatorios</Text>
        </View>
        <View style={styles.grid}>
          <InputTile label="Cliente" value={cliente} onChangeText={setCliente} placeholder="Nombre del cliente" />
          <InputTile
            label="Teléfono"
            value={telefono}
            onChangeText={(v) => setTelefono(v.replace(/\D/g, '').slice(0, 10))}
            placeholder="10 dígitos"
            phone
            maxLength={10}
          />
        </View>
        <View style={styles.grid}>
          <PickTile label="Fecha" value="Hoy" />
          <PickTile label="Hora" value="21:00" />
        </View>
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.blockTitle}>Consolas y personas</Text>
        {items.map((it, index) => {
          const consola = consolaDe(it.claveConsola);
          const linea = cotizacion?.consolas.find((l) => l.claveConsola === it.claveConsola);
          return (
            <View key={`${it.claveConsola}-${index}`} style={styles.consoleBlock}>
              <View style={styles.consoleHead}>
                <Pressable
                  onPress={() => setSheet({ kind: 'console', index })}
                  style={styles.consolePick}
                  accessibilityRole="button"
                  accessibilityLabel={`Cambiar ${nombreConsola(consola)}`}
                >
                  <Text style={styles.consoleName}>{nombreConsola(consola)}</Text>
                  <Feather name="chevron-down" size={13} color={colors.text} />
                </Pressable>
                <Pressable
                  onPress={() => setSheet({ kind: 'tipo', index })}
                  style={styles.consolePick}
                  accessibilityRole="button"
                  accessibilityLabel="Elegir tipo de consola"
                >
                  <Text style={[styles.consoleName, it.tipo === null && { color: colors.yellow }]}>
                    {nombreTipo(it.tipo)}
                  </Text>
                  <Feather name="chevron-down" size={13} color={colors.text} />
                </Pressable>
                <Pressable
                  onPress={() => setItems((lista) => lista.filter((_, i) => i !== index))}
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar ${nombreConsola(consola)}`}
                  hitSlop={8}
                >
                  <StatusBadge label="Quitar" tone="red" variant="outline" style={styles.remove} />
                </Pressable>
              </View>
              <View style={styles.peopleRow}>
                <Text style={styles.peopleLabel}>Personas</Text>
                <Stepper
                  variant="inline"
                  value={it.personas}
                  min={1}
                  max={OVERNIGHT_MAX_PEOPLE_PER_CONSOLE}
                  label="personas"
                  onChange={(v) =>
                    setItems((lista) => lista.map((x, i) => (i === index ? { ...x, personas: v } : x)))
                  }
                />
                <Text style={styles.subtotal}>{linea ? money(linea.subtotal) : '—'}</Text>
              </View>
              <Text style={styles.caption}>
                {it.personas} {it.personas === 1 ? 'persona' : 'personas'}
                {linea ? ` × ${money(linea.precioPorPersona, 0)} c/u` : ''} · máximo{' '}
                {OVERNIGHT_MAX_PEOPLE_PER_CONSOLE} por consola
              </Text>
            </View>
          );
        })}
        <Pressable
          onPress={agregarConsola}
          style={({ pressed }) => [styles.addBtn, pressed && { opacity: 0.8 }]}
          accessibilityRole="button"
          accessibilityLabel="Agregar otra consola física"
        >
          <Feather name="plus" size={15} color={colors.green} />
          <Text style={styles.addText}>Agregar otra consola física</Text>
        </Pressable>
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.blockTitle}>Resumen de desvelada</Text>
        <View style={styles.grid}>
          <View style={styles.sumTile}>
            <Text style={styles.tileLabel}>Total</Text>
            <Text style={styles.sumValue}>{cotizacion ? money(cotizacion.total) : cotizando ? '…' : '—'}</Text>
          </View>
          <View style={styles.sumTile}>
            <Text style={styles.tileLabel}>
              {cotizacion ? `Anticipo mín. (${Math.round(cotizacion.porcentajeAnticipo * 100)} %)` : 'Anticipo mínimo'}
            </Text>
            <Text style={[styles.sumValue, { color: colors.yellow }]}>
              {cotizacion ? money(cotizacion.anticipoMinimo) : cotizando ? '…' : '—'}
            </Text>
          </View>
        </View>
        <Text style={styles.caption}>
          {personasTotal} personas · {items.length} {items.length === 1 ? 'consola' : 'consolas'}
        </Text>
        {errorCotizacion ? (
          <Text style={styles.error}>{errorCotizacion}</Text>
        ) : !fechaIso ? (
          <Text style={styles.caption}>Selecciona fecha y hora para calcular el total.</Text>
        ) : null}
      </Card>

      <PrimaryButton
        label={guardando ? 'Registrando…' : 'Registrar desvelada →'}
        onPress={onRegistrar}
        labelStyle={{ fontSize: 14.5 }}
      />
      <Text style={styles.warn}>Queda Pendiente hasta cubrir el 30 % y confirmarla.</Text>

      <OptionSheet<string | number>
        visible={sheet !== null}
        title={sheet?.kind === 'date' ? 'Fecha' : sheet?.kind === 'hour' ? 'Hora' : sheet?.kind === 'tipo' ? 'Tipo de consola' : 'Consola física'}
        options={opcionesSheet}
        value={
          sheet?.kind === 'date'
            ? dia
            : sheet?.kind === 'hour'
              ? hora
              : sheet?.kind === 'console'
                ? items[sheet.index].claveConsola
                : sheet?.kind === 'tipo'
                  ? items[sheet.index].tipo
                  : null
        }
        onClose={() => setSheet(null)}
        onSelect={(v) => {
          if (sheet?.kind === 'tipo') {
            const index = sheet.index;
            setItems((lista) => lista.map((x, i) => (i === index ? { ...x, tipo: Number(v) } : x)));
          } else if (sheet?.kind === 'console') {
            const index = sheet.index;
            setItems((lista) => lista.map((x, i) => (i === index ? { ...x, claveConsola: Number(v) } : x)));
          }
          setSheet(null);
        }}
      />
    </ScreenContainer>
  );
}

function InputTile({
  label,
  value,
  onChangeText,
  placeholder,
  phone,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  phone?: boolean;
  maxLength?: number;
}) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text}
        keyboardType={phone ? 'number-pad' : 'default'}
        maxLength={maxLength}
        style={styles.tileInput}
        accessibilityLabel={label}
      />
    </View>
  );
}

function PickTile({ label, value, onPress }: { label: string; value: string; onPress?: () => void }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} style={styles.tile} accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue}>{value}</Text>
    </Pressable>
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
  error: {
    fontFamily: fonts.latoBold,
    fontSize: 11,
    color: colors.red,
  },
  section: {
    paddingHorizontal: 10,
    paddingVertical: 11,
    gap: 8,
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingRight: 30,
  },
  sectionTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 12,
    color: colors.text,
  },
  required: {
    fontFamily: fonts.lato,
    fontSize: 11,
    color: colors.textMuted,
  },
  grid: {
    flexDirection: 'row',
    gap: 8,
  },
  tile: {
    flex: 1,
    minHeight: 46,
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 6,
    justifyContent: 'center',
  },
  tileLabel: {
    fontFamily: fonts.lato,
    fontSize: 9.5,
    color: colors.textMuted,
  },
  tileInput: {
    fontFamily: fonts.latoBold,
    fontSize: 12.5,
    color: colors.text,
    paddingVertical: 2,
    paddingHorizontal: 0,
  },
  tileValue: {
    fontFamily: fonts.latoBold,
    fontSize: 12.5,
    color: colors.text,
    marginTop: 3,
  },
  blockTitle: {
    fontFamily: fonts.latoBold,
    fontSize: 11.5,
    color: colors.text,
  },
  consoleBlock: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: '#1E2026',
    paddingHorizontal: 8,
    paddingTop: 7,
    paddingBottom: 6,
    gap: 6,
  },
  consoleHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  consolePick: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  consoleName: {
    fontFamily: fonts.latoBold,
    fontSize: 12.5,
    color: colors.text,
  },
  remove: {
    height: 18,
    minWidth: 66,
    borderRadius: 6,
    paddingHorizontal: 8,
  },
  peopleRow: {
    minHeight: 30,
    borderRadius: 6,
    backgroundColor: colors.surfaceAlt,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
  },
  peopleLabel: {
    width: 80,
    fontFamily: fonts.lato,
    fontSize: 11,
    color: colors.textMuted,
  },
  subtotal: {
    flex: 1,
    textAlign: 'right',
    fontFamily: fonts.latoBold,
    fontSize: 15,
    color: colors.text,
    paddingRight: 30,
  },
  caption: {
    fontFamily: fonts.lato,
    fontSize: 9.5,
    color: colors.textMuted,
  },
  addBtn: {
    height: 30,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.green,
    backgroundColor: colors.greenBg,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 9,
    gap: 6,
  },
  addText: {
    fontFamily: fonts.latoBold,
    fontSize: 11.5,
    color: colors.green,
  },
  sumTile: {
    flex: 1,
    minHeight: 50,
    borderRadius: 8,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 2,
  },
  sumValue: {
    fontFamily: fonts.lato,
    fontSize: 17,
    color: colors.text,
  },
  warn: {
    fontFamily: fonts.lato,
    fontSize: 10.5,
    color: colors.yellow,
    marginTop: -4,
  },
});