import { Feather } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { PrimaryButton } from '../../../components/Buttons';
import { Card } from '../../../components/Card';
import { OptionSheet, Stepper, type SelectOption } from '../../../components/Fields';
import { ScreenContainer } from '../../../components/ScreenContainer';
import { StatusBadge } from '../../../components/StatusBadge';
import { OVERNIGHT_MAX_PEOPLE_PER_CONSOLE, OVERNIGHT_PRICE_PER_PERSON } from '../../../constants/business';
import { colors, fonts } from '../../../constants/theme';
import { useNavigation } from '../../../navigation/NavigationContext';
import { useDemoStore } from '../../../store/DemoStore';
import { notify } from '../../../utils/alerts';
import { consoleName, money } from '../../../utils/format';
import { minDeposit, overnightTotal } from '../../../utils/overnight';

const DAYS = ['Hoy', 'Mañana', 'Sáb', 'Dom', 'Lun', 'Mar', 'Mié'];
const HOURS = ['20:00', '21:00', '22:00', '23:00'];

type Sheet = { kind: 'date' } | { kind: 'hour' } | { kind: 'console'; index: number } | null;

export function NewOvernightScreen() {
  const { navigate } = useNavigation();
  const { consoles } = useDemoStore();

  const [client, setClient] = useState('');
  const [phone, setPhone] = useState('');
  const [day, setDay] = useState<string | null>(null);
  const [hour, setHour] = useState<string | null>(null);
  // Siempre se reserva una consola física concreta (máx. 4 personas por consola).
  const [items, setItems] = useState([
    { consoleId: 1, people: 2 },
    { consoleId: 2, people: 2 },
  ]);
  const [sheet, setSheet] = useState<Sheet>(null);

  const total = overnightTotal({ consoles: items }, consoles);
  const deposit = minDeposit(total);
  const people = items.reduce((s, i) => s + i.people, 0);

  const typeOf = (id: number) => consoles.find((c) => c.id === id)!.type;
  const used = new Set(items.map((i) => i.consoleId));

  const addConsole = () => {
    const next = consoles.find((c) => !used.has(c.id));
    if (!next) return;
    setItems((list) => [...list, { consoleId: next.id, people: 1 }]);
  };

  const onContinue = () => {
    if (!client.trim() || phone.replace(/\D/g, '').length < 8 || !day || !hour) {
      notify('Datos obligatorios', 'Captura cliente, teléfono, fecha y hora de la desvelada.');
      return;
    }
    if (items.length === 0) {
      notify('Sin consolas', 'Agrega al menos una consola física.');
      return;
    }
    navigate('RegisterPayment', {
      draft: { client: client.trim(), date: `${day} · ${hour}`, consoles: items, payments: [] },
    });
  };

  const sheetOptions: SelectOption<string | number>[] =
    sheet?.kind === 'date'
      ? DAYS.map((d) => ({ label: d, value: d }))
      : sheet?.kind === 'hour'
        ? HOURS.map((h) => ({ label: h, value: h }))
        : sheet?.kind === 'console'
          ? consoles.map((c) => ({
              label: `${consoleName(c.id)} · ${c.type}`,
              value: c.id,
              disabled: used.has(c.id) && items[sheet.index].consoleId !== c.id,
              hint: `${money(OVERNIGHT_PRICE_PER_PERSON[c.type], 0)} por persona`,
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
          <InputTile label="Cliente" value={client} onChangeText={setClient} placeholder="Nombre del cliente" />
          <InputTile label="Teléfono" value={phone} onChangeText={setPhone} placeholder="Número de contacto" phone />
        </View>
        <View style={styles.grid}>
          <PickTile label="Fecha" value={day ?? 'Seleccionar fecha'} onPress={() => setSheet({ kind: 'date' })} />
          <PickTile label="Hora" value={hour ?? 'Seleccionar hora'} onPress={() => setSheet({ kind: 'hour' })} />
        </View>
      </Card>

      <Card flat style={styles.section}>
        <Text style={styles.blockTitle}>Consolas y personas</Text>
        {items.map((it, index) => {
          const type = typeOf(it.consoleId);
          const price = OVERNIGHT_PRICE_PER_PERSON[type];
          return (
            <View key={`${it.consoleId}-${index}`} style={styles.consoleBlock}>
              <View style={styles.consoleHead}>
                <Pressable
                  onPress={() => setSheet({ kind: 'console', index })}
                  style={styles.consolePick}
                  accessibilityRole="button"
                  accessibilityLabel={`Cambiar ${consoleName(it.consoleId)}`}
                >
                  <Text style={styles.consoleName}>
                    {consoleName(it.consoleId)} · {type}
                  </Text>
                  <Feather name="chevron-down" size={13} color={colors.text} />
                </Pressable>
                <Pressable
                  onPress={() => setItems((list) => list.filter((_, i) => i !== index))}
                  accessibilityRole="button"
                  accessibilityLabel={`Quitar ${consoleName(it.consoleId)}`}
                  hitSlop={8}
                >
                  <StatusBadge label="Quitar" tone="red" variant="outline" style={styles.remove} />
                </Pressable>
              </View>
              <View style={styles.peopleRow}>
                <Text style={styles.peopleLabel}>Personas</Text>
                <Stepper
                  variant="inline"
                  value={it.people}
                  min={1}
                  max={OVERNIGHT_MAX_PEOPLE_PER_CONSOLE}
                  label="personas"
                  onChange={(v) => setItems((list) => list.map((x, i) => (i === index ? { ...x, people: v } : x)))}
                />
                <Text style={styles.subtotal}>{money(it.people * price)}</Text>
              </View>
              <Text style={styles.caption}>
                {it.people} {it.people === 1 ? 'persona' : 'personas'} × {money(price, 0)} c/u · máximo {OVERNIGHT_MAX_PEOPLE_PER_CONSOLE} por consola
              </Text>
            </View>
          );
        })}
        <Pressable
          onPress={addConsole}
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
            <Text style={styles.sumValue}>{money(total)}</Text>
          </View>
          <View style={styles.sumTile}>
            <Text style={styles.tileLabel}>Anticipo Mín. (30 %)</Text>
            <Text style={[styles.sumValue, { color: colors.yellow }]}>{money(deposit)}</Text>
          </View>
        </View>
        <Text style={styles.caption}>
          {people} personas · {items.length} {items.length === 1 ? 'consola' : 'consolas'} · saldo antes del cobro {money(total, 0)}
        </Text>
      </Card>

      <PrimaryButton label="Continuar a Registrar pago →" onPress={onContinue} labelStyle={{ fontSize: 14.5 }} />
      <Text style={styles.warn}>Validar disponibilidad y mínimo del 30 % antes de confirmar.</Text>

      <OptionSheet<string | number>
        visible={sheet !== null}
        title={sheet?.kind === 'date' ? 'Fecha' : sheet?.kind === 'hour' ? 'Hora' : 'Consola física'}
        options={sheetOptions}
        value={sheet?.kind === 'date' ? day : sheet?.kind === 'hour' ? hour : sheet?.kind === 'console' ? items[sheet.index].consoleId : null}
        onClose={() => setSheet(null)}
        onSelect={(v) => {
          if (sheet?.kind === 'date') setDay(String(v));
          else if (sheet?.kind === 'hour') setHour(String(v));
          else if (sheet?.kind === 'console') {
            const index = sheet.index;
            setItems((list) => list.map((x, i) => (i === index ? { ...x, consoleId: Number(v) } : x)));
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
}: {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder: string;
  phone?: boolean;
}) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text}
        keyboardType={phone ? 'phone-pad' : 'default'}
        style={styles.tileInput}
        accessibilityLabel={label}
      />
    </View>
  );
}

function PickTile({ label, value, onPress }: { label: string; value: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.tile} accessibilityRole="button" accessibilityLabel={`${label}: ${value}`}>
      <Text style={styles.tileLabel}>{label}</Text>
      <Text style={styles.tileValue}>{value}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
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
