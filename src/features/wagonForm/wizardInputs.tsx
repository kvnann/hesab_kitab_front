import { Ionicons } from '@expo/vector-icons';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
  type TextInputInstance,
} from 'react-native';
import { CaretEndInput } from '../../components/caretEndInput';
import { lightHaptic } from '../../components/press';
import { useI18n } from '../../i18n';
import type { Palette } from '../../theme/palettes';
import { useTheme } from '../../theme/theme';
import { font, layout, radius } from '../../theme/tokens';
import { formatMoney } from '../../utils/format';
import type { WagonFigures } from './model';

export function BigInput({
  value,
  onChangeText,
  placeholder,
  unit,
  keyboardType,
  maxLength,
  accessibilityLabel,
  autoFocus = true,
  onSubmit,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  unit?: string;
  autoFocus?: boolean;
  keyboardType: KeyboardTypeOptions;
  maxLength?: number;
  accessibilityLabel: string;
  onSubmit: () => void;
}) {
  const { colors, scale } = useTheme();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  const inputRef = useRef<TextInputInstance>(null);
  const [width, setWidth] = useState(0);
  return (
    <Pressable onPress={() => inputRef.current?.focus()} style={styles.bigRow}>
      <Text
        style={[styles.bigText, styles.measure]}
        onLayout={(event) => setWidth(Math.ceil(event.nativeEvent.layout.width))}
        accessible={false}
      >
        {value || placeholder}
      </Text>
      <CaretEndInput
        inputRef={inputRef}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text.tertiary}
        selectionColor={colors.accent.lime}
        keyboardType={keyboardType}
        maxLength={maxLength}
        accessibilityLabel={unit ? `${accessibilityLabel}, ${unit}` : accessibilityLabel}
        autoFocus={autoFocus}
        submitBehavior="submit"
        onSubmitEditing={onSubmit}
        style={[styles.bigText, { width: width + 4 }]}
      />
      {unit ? (
        <Text style={[styles.bigUnit, !value && { color: colors.text.tertiary }]}>{unit}</Text>
      ) : null}
    </Pressable>
  );
}

export function LabeledInput({
  label,
  value,
  onChangeText,
  placeholder,
  autoFocus,
  onFocus,
  onBlur,
  onSubmit,
}: {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  autoFocus?: boolean;
  onFocus?: () => void;
  onBlur?: () => void;
  onSubmit: () => void;
}) {
  const { colors, type, scale } = useTheme();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  const inputRef = useRef<TextInputInstance>(null);
  return (
    <Pressable onPress={() => inputRef.current?.focus()} style={styles.box}>
      <Text style={type.caption}>{label}</Text>
      <TextInput
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text.tertiary}
        selectionColor={colors.accent.lime}
        accessibilityLabel={label}
        autoFocus={autoFocus}
        autoCorrect={false}
        onFocus={onFocus}
        onBlur={onBlur}
        submitBehavior="submit"
        onSubmitEditing={onSubmit}
        style={styles.boxInput}
      />
    </Pressable>
  );
}

function Pill({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  const { colors, scale } = useTheme();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  if (!onPress) return <View style={styles.pill}>{children}</View>;
  return (
    <Pressable
      onPress={() => {
        lightHaptic();
        onPress();
      }}
      accessibilityRole="button"
      style={({ pressed }) => [styles.pill, pressed && { opacity: 0.7 }]}
    >
      {children}
    </Pressable>
  );
}

export function TotalsPills({ figures }: { figures: WagonFigures }) {
  const { colors, scale } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  const totals = [
    { key: 'buy', label: t.wagonForm.buySection, value: figures.buyTotal },
    { key: 'sell', label: t.wagonForm.sellSection, value: figures.sellTotal },
  ].filter((total) => total.value !== null);
  if (totals.length === 0) return null;
  return (
    <View style={styles.pillRow}>
      {totals.map((total) => (
        <Pill key={total.key}>
          <Text style={styles.pillLabel}>{total.label}</Text>
          <Text style={styles.pillValue}>{formatMoney(total.value ?? 0)}</Text>
        </Pill>
      ))}
    </View>
  );
}

export function CashPill({ value, onChange }: { value: boolean; onChange: (next: boolean) => void }) {
  const { colors, scale } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  return (
    <View style={styles.pillRow}>
      <Pill onPress={() => onChange(!value)}>
        <Ionicons
          name={value ? 'checkmark-circle' : 'ellipse-outline'}
          size={18}
          color={value ? colors.text.primary : colors.text.tertiary}
        />
        <Text style={styles.pillValue}>
          {value ? t.wagonForm.fromCash : t.wagonForm.notFromCash}
        </Text>
      </Pill>
    </View>
  );
}

const createStyles = (colors: Palette, scale: number) =>
  StyleSheet.create({
    bigRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      justifyContent: 'center',
      minHeight: Math.round(64 * scale),
    },
    bigText: {
      fontSize: Math.round(44 * scale),
      fontFamily: font.semibold,
      color: colors.text.primary,
      padding: 0,
      flexShrink: 1,
      fontVariant: ['tabular-nums'],
    },
    measure: {
      position: 'absolute',
      opacity: 0,
    },
    bigUnit: {
      marginLeft: 8,
      fontSize: Math.round(22 * scale),
      fontFamily: font.semibold,
      color: colors.text.secondary,
    },
    box: {
      borderRadius: radius.md,
      borderWidth: layout.hairline,
      borderColor: colors.surface.border,
      backgroundColor: colors.surface.glass,
      paddingHorizontal: 18,
      paddingVertical: 12,
      gap: 2,
    },
    boxInput: {
      fontSize: Math.round(17 * scale),
      fontFamily: font.regular,
      color: colors.text.primary,
      padding: 0,
    },
    pillRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      justifyContent: 'center',
      gap: 8,
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      height: Math.round(36 * scale),
      paddingHorizontal: 14,
      borderRadius: radius.pill,
      borderWidth: layout.hairline,
      borderColor: colors.surface.border,
      backgroundColor: colors.surface.glass,
    },
    pillLabel: {
      fontSize: Math.round(14 * scale),
      fontFamily: font.regular,
      color: colors.text.secondary,
    },
    pillValue: {
      fontSize: Math.round(14 * scale),
      fontFamily: font.semibold,
      color: colors.text.primary,
    },
  });
