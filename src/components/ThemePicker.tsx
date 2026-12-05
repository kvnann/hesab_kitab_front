import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useI18n } from '../i18n';
import { lightHaptic } from './press';
import { darkColors, lightColors, type Palette } from '../theme/palettes';
import { useTheme, useThemeStore, type ThemePreference } from '../theme/theme';
import { font, layout } from '../theme/tokens';

const SWATCH = 56;
const RING_GAP = 4;
const RING_WIDTH = 2;
const RING = SWATCH + (RING_GAP + RING_WIDTH) * 2;

function Swatch({ preference }: { preference: ThemePreference }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  if (preference === 'system') {
    return (
      <View style={[styles.swatch, styles.split]}>
        <View style={[styles.half, { backgroundColor: lightColors.bg.base }]} />
        <View style={[styles.half, { backgroundColor: darkColors.bg.base }]} />
      </View>
    );
  }
  const palette = preference === 'dark' ? darkColors : lightColors;
  return (
    <View style={[styles.swatch, { backgroundColor: palette.bg.base }]}>
      <Ionicons
        name={preference === 'dark' ? 'moon' : 'sunny'}
        size={22}
        color={palette.text.primary}
      />
    </View>
  );
}

export function ThemePicker() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const preference = useThemeStore((state) => state.preference);
  const requestPreference = useThemeStore((state) => state.requestPreference);
  const options: { value: ThemePreference; label: string }[] = [
    { value: 'light', label: t.settings.light },
    { value: 'dark', label: t.settings.dark },
    { value: 'system', label: t.settings.system },
  ];

  return (
    <View style={styles.row} accessibilityRole="radiogroup">
      {options.map((option) => {
        const selected = option.value === preference;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              if (selected) return;
              lightHaptic();
              requestPreference(option.value);
            }}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            style={({ pressed }) => [styles.option, pressed && { opacity: 0.7 }]}
          >
            <View style={[styles.ring, selected && { borderColor: colors.text.primary }]}>
              <Swatch preference={option.value} />
            </View>
            <Text style={[styles.label, selected && styles.labelSelected]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      paddingVertical: 4,
    },
    option: { alignItems: 'center', gap: 8, minWidth: 72 },
    ring: {
      width: RING,
      height: RING,
      borderRadius: RING / 2,
      borderWidth: RING_WIDTH,
      borderColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
    },
    swatch: {
      width: SWATCH,
      height: SWATCH,
      borderRadius: SWATCH / 2,
      alignItems: 'center',
      justifyContent: 'center',
      borderWidth: layout.hairline,
      borderColor: colors.surface.border,
      overflow: 'hidden',
    },
    split: { flexDirection: 'row' },
    half: { flex: 1, alignSelf: 'stretch' },
    label: {
      fontSize: 12,
      fontFamily: font.medium,
      color: colors.text.tertiary,
    },
    labelSelected: { color: colors.text.primary, fontFamily: font.semibold },
  });
