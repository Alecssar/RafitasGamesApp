import { Feather, Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, fonts } from '../constants/theme';

/* ---------- Campo de solo lectura (Resumen de sesión, Detalle de apartado…) ---------- */

export function InfoField({ label, value, valueColor = colors.text }: { label: string; value: string; valueColor?: string }) {
  return (
    <View style={styles.infoField}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Text style={[styles.infoValue, { color: valueColor }]}>{value}</Text>
    </View>
  );
}

/* ---------- Input de captura ---------- */

interface FormInputProps {
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  secureTextEntry?: boolean;
  rightIcon?: React.ReactNode;
  error?: string;
}

export function FormInput({ label, value, onChangeText, placeholder, keyboardType, secureTextEntry, rightIcon, error }: FormInputProps) {
  // En campos de clave, el ojito muestra u oculta lo escrito.
  const [oculto, setOculto] = useState(true);
  return (
    <View style={styles.formField}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={[styles.inputBox, !!error && { borderColor: colors.red }]}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#C9CCD2"
          keyboardType={keyboardType}
          secureTextEntry={secureTextEntry && oculto}
          autoCapitalize={secureTextEntry ? 'none' : undefined}
          autoCorrect={secureTextEntry ? false : undefined}
          style={styles.input}
          accessibilityLabel={label}
        />
        {secureTextEntry ? (
          <Pressable
            onPress={() => setOculto((v) => !v)}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel={oculto ? 'Mostrar clave' : 'Ocultar clave'}
            style={{ paddingHorizontal: 4 }}
          >
            <Feather name={oculto ? 'eye' : 'eye-off'} size={18} color={colors.textMuted} />
          </Pressable>
        ) : null}
        {rightIcon}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

/* ---------- Selector (abre una hoja inferior con opciones) ---------- */

export interface SelectOption<T> {
  label: string;
  value: T;
  hint?: string;
  disabled?: boolean;
}

interface SelectFieldProps<T> {
  label: string;
  value: T | null;
  options: SelectOption<T>[];
  onChange: (v: T) => void;
  placeholder?: string;
  icon?: 'chevron' | 'calendar' | 'none';
}

export function SelectField<T>({ label, value, options, onChange, placeholder = 'Seleccionar', icon = 'chevron' }: SelectFieldProps<T>) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  return (
    <View style={styles.formField}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${selected?.label ?? placeholder}`}
        style={({ pressed }) => [styles.inputBox, pressed && { backgroundColor: colors.surfaceRow }]}
      >
        <Text style={styles.selectText} numberOfLines={1}>
          {selected?.label ?? placeholder}
        </Text>
        {icon === 'chevron' ? (
          <Ionicons name="chevron-down-circle-outline" size={19} color="#AEB4BF" />
        ) : icon === 'calendar' ? (
          <Feather name="calendar" size={15} color="#AEB4BF" />
        ) : null}
      </Pressable>
      <OptionSheet
        visible={open}
        title={label}
        options={options}
        value={value}
        onClose={() => setOpen(false)}
        onSelect={(v) => {
          onChange(v);
          setOpen(false);
        }}
      />
    </View>
  );
}

export function OptionSheet<T>({
  visible,
  title,
  options,
  value,
  onClose,
  onSelect,
}: {
  visible: boolean;
  title: string;
  options: SelectOption<T>[];
  value: T | null;
  onClose: () => void;
  onSelect: (v: T) => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Cerrar selector" />
      <SafeAreaView edges={['bottom']} style={styles.sheet}>
        <Text style={styles.sheetTitle}>{title}</Text>
        {options.map((o, i) => {
          const active = o.value === value;
          return (
            <Pressable
              key={`${o.label}-${i}`}
              disabled={o.disabled}
              onPress={() => onSelect(o.value)}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled: !!o.disabled }}
              style={({ pressed }) => [
                styles.option,
                active && { borderColor: colors.red, backgroundColor: colors.redBg },
                pressed && { opacity: 0.8 },
                o.disabled && { opacity: 0.4 },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={styles.optionText}>{o.label}</Text>
                {o.hint ? <Text style={styles.optionHint}>{o.hint}</Text> : null}
              </View>
              {active ? <Feather name="check" size={18} color={colors.red} /> : null}
            </Pressable>
          );
        })}
      </SafeAreaView>
    </Modal>
  );
}

/* ---------- Contador − n + ---------- */

interface StepperProps {
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  /** "boxed": botones cuadrados (Abrir jornada). "inline": − 2 + (Desvelada). */
  variant?: 'boxed' | 'inline';
  color?: string;
  label?: string;
  /** Texto más ligero (contador de controles en Configurar sesión). */
  light?: boolean;
}

export function Stepper({ value, min, max, onChange, variant = 'boxed', color = colors.green, label = 'Cantidad', light }: StepperProps) {
  const dec = () => onChange(Math.max(min, value - 1));
  const inc = () => onChange(Math.min(max, value + 1));
  if (variant === 'inline') {
    return (
      <View style={[styles.inlineStepper, light && { gap: 10 }]}>
        <Pressable onPress={dec} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Restar ${label}`}>
          <Text style={[styles.inlineSign, light && styles.inlineLight, { color }]}>−</Text>
        </Pressable>
        <Text style={[styles.inlineValue, light && styles.inlineLight, { color }]}>{value}</Text>
        <Pressable onPress={inc} hitSlop={10} accessibilityRole="button" accessibilityLabel={`Sumar ${label}`}>
          <Text style={[styles.inlineSign, light && styles.inlineLight, { color }]}>+</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <View style={styles.boxStepper}>
      <Pressable onPress={dec} style={[styles.stepBtn, styles.stepMinus]} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Restar ${label}`}>
        <Text style={styles.stepSign}>−</Text>
      </Pressable>
      <View style={styles.stepValueBox}>
        <Text style={styles.stepValue}>{value}</Text>
      </View>
      <Pressable onPress={inc} style={[styles.stepBtn, styles.stepPlus]} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Sumar ${label}`}>
        <Text style={[styles.stepSign, { color: colors.white }]}>+</Text>
      </Pressable>
    </View>
  );
}

/* ---------- Fila etiqueta / valor (Caja, Detalle desvelada, Revisión precorte) ---------- */

export function KeyValueRow({
  label,
  value,
  valueColor = colors.text,
  style,
}: {
  label: string;
  value: string;
  valueColor?: string;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[styles.kvRow, style]}>
      <Text style={styles.kvLabel}>{label}</Text>
      <Text style={[styles.kvValue, { color: valueColor }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fieldLabel: {
    fontFamily: fonts.montserrat,
    fontSize: 11.5,
    color: colors.textMuted,
  },
  infoField: {
    gap: 3,
    marginTop: 10,
  },
  infoValue: {
    fontFamily: fonts.montserratBold,
    fontSize: 15,
  },
  formField: {
    gap: 6,
    marginTop: 10,
  },
  inputBox: {
    minHeight: 32,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 9,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  input: {
    flex: 1,
    minHeight: 30,
    paddingVertical: 4,
    fontFamily: fonts.montserrat,
    fontSize: 13,
    color: colors.text,
  },
  selectText: {
    flex: 1,
    fontFamily: fonts.montserrat,
    fontSize: 13,
    color: colors.text,
    paddingVertical: 7,
  },
  error: {
    fontFamily: fonts.montserratMedium,
    fontSize: 11,
    color: colors.red,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 18,
    paddingTop: 16,
    paddingBottom: 12,
    gap: 8,
  },
  sheetTitle: {
    fontFamily: fonts.montserratBold,
    fontSize: 15,
    color: colors.text,
    marginBottom: 4,
  },
  option: {
    minHeight: 48,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  optionText: {
    fontFamily: fonts.montserratSemiBold,
    fontSize: 13.5,
    color: colors.text,
  },
  optionHint: {
    fontFamily: fonts.montserrat,
    fontSize: 11,
    color: colors.textMuted,
    marginTop: 2,
  },
  inlineStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  inlineSign: {
    fontFamily: fonts.montserratBold,
    fontSize: 15,
    paddingHorizontal: 2,
  },
  inlineLight: {
    fontFamily: fonts.montserrat,
    fontSize: 13,
  },
  inlineValue: {
    fontFamily: fonts.montserratBold,
    fontSize: 15,
  },
  boxStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  stepBtn: {
    width: 28,
    height: 28,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepMinus: {
    backgroundColor: '#2A2C33',
  },
  stepPlus: {
    backgroundColor: colors.red,
  },
  stepSign: {
    fontFamily: fonts.montserratBold,
    fontSize: 15,
    color: colors.textMuted,
  },
  stepValueBox: {
    width: 42,
    height: 32,
    borderRadius: 7,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepValue: {
    fontFamily: fonts.lato,
    fontSize: 16,
    color: colors.text,
  },
  kvRow: {
    minHeight: 30,
    borderRadius: 8,
    backgroundColor: colors.surfaceRow,
    paddingHorizontal: 10,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
  },
  kvLabel: {
    flex: 1,
    fontFamily: fonts.lato,
    fontSize: 12,
    color: colors.textMuted,
  },
  kvValue: {
    flex: 1,
    fontFamily: fonts.latoBold,
    fontSize: 13,
  },
});
