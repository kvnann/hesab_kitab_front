import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { LANGUAGES, useI18n } from '../i18n';
import type { Palette } from '../theme/palettes';
import { useTheme } from '../theme/theme';
import { font } from '../theme/tokens';

export function LanguagePicker({ variant = 'compact' }: { variant?: 'compact' | 'row' }) {
  const { colors, type } = useTheme();
  const { t, language } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const current = LANGUAGES[language];

  return variant === 'row' ? (
        <Pressable
          onPress={() => router.push('/language')}
          accessibilityRole="button"
          accessibilityLabel={`${t.settings.language}: ${current.label}`}
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
        >
          <Text style={type.body}>{t.settings.language}</Text>
          <Text
            style={[type.body, styles.rowValue, { color: colors.text.secondary }]}
            numberOfLines={1}
          >
            {current.label}
          </Text>
          <Ionicons name="chevron-forward" size={16} color={colors.text.tertiary} />
        </Pressable>
      ) : (
        <Pressable
          onPress={() => router.push('/language')}
          accessibilityRole="button"
          accessibilityLabel={`${t.auth.chooseLanguage}: ${current.label}`}
          hitSlop={8}
          style={({ pressed }) => [styles.trigger, pressed && { opacity: 0.6 }]}
        >
          <Text style={styles.flag}>{current.flag}</Text>
          <Text style={styles.triggerText}>{current.label}</Text>
          <Ionicons name="chevron-down" size={14} color={colors.text.secondary} />
        </Pressable>
      );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    trigger: {
      flexDirection: 'row',
      alignItems: 'center',
      alignSelf: 'center',
      gap: 8,
      paddingVertical: 6,
      paddingHorizontal: 10,
    },
    flag: { fontSize: 18 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      minHeight: 56,
    },
    rowValue: {
      flex: 1,
      textAlign: 'right',
    },
    triggerText: {
      fontSize: 14,
      fontFamily: font.medium,
      color: colors.text.secondary,
    },
  });
