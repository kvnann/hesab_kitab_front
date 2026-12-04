import { Ionicons } from '@expo/vector-icons';
import { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LANGUAGES, LANGUAGE_CODES, useI18n, type Language } from '../i18n';
import type { Palette } from '../theme/palettes';
import { useTheme } from '../theme/theme';
import { font, layout, radius, spacing } from '../theme/tokens';

export function LanguagePicker() {
  const { colors } = useTheme();
  const { t, language, setLanguage } = useI18n();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [open, setOpen] = useState(false);
  const current = LANGUAGES[language];

  function choose(code: Language) {
    setLanguage(code);
    setOpen(false);
  }

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${t.auth.chooseLanguage}: ${current.label}`}
        hitSlop={8}
        style={({ pressed }) => [styles.trigger, pressed && { opacity: 0.6 }]}
      >
        <Text style={styles.flag}>{current.flag}</Text>
        <Text style={styles.triggerText}>{current.label}</Text>
        <Ionicons name="chevron-down" size={14} color={colors.text.secondary} />
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
      >
        <Pressable
          style={styles.backdrop}
          onPress={() => setOpen(false)}
          accessibilityLabel={t.common.cancel}
        >
          <Pressable style={[styles.sheet, { marginBottom: insets.bottom + 16 }]}>
            <Text style={styles.sheetTitle} accessibilityRole="header">
              {t.auth.chooseLanguage}
            </Text>
            {LANGUAGE_CODES.map((code, index) => {
              const selected = code === language;
              return (
                <View key={code}>
                  {index > 0 ? <View style={styles.divider} /> : null}
                  <Pressable
                    onPress={() => choose(code)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    style={({ pressed }) => [
                      styles.option,
                      pressed && { backgroundColor: colors.surface.glassStrong },
                    ]}
                  >
                    <Text style={styles.optionFlag}>{LANGUAGES[code].flag}</Text>
                    <Text style={styles.optionText}>{LANGUAGES[code].label}</Text>
                    {selected ? (
                      <Ionicons name="checkmark" size={20} color={colors.accent.lime} />
                    ) : null}
                  </Pressable>
                </View>
              );
            })}
          </Pressable>
        </Pressable>
      </Modal>
    </>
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
    triggerText: {
      fontSize: 14,
      fontFamily: font.medium,
      color: colors.text.secondary,
    },
    backdrop: {
      flex: 1,
      justifyContent: 'flex-end',
      backgroundColor: 'rgba(0,0,0,0.5)',
      paddingHorizontal: spacing.screen,
    },
    sheet: {
      width: '100%',
      maxWidth: 420,
      alignSelf: 'center',
      backgroundColor: colors.bg.base,
      borderRadius: radius.lg,
      borderWidth: layout.hairline,
      borderColor: colors.surface.border,
      paddingVertical: 8,
      overflow: 'hidden',
    },
    sheetTitle: {
      fontSize: 13,
      fontFamily: font.semibold,
      color: colors.text.tertiary,
      paddingHorizontal: 20,
      paddingTop: 10,
      paddingBottom: 6,
    },
    option: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      paddingHorizontal: 20,
      minHeight: 56,
    },
    optionFlag: { fontSize: 24 },
    optionText: {
      flex: 1,
      fontSize: 16,
      fontFamily: font.medium,
      color: colors.text.primary,
    },
    divider: {
      height: layout.hairline,
      backgroundColor: colors.surface.border,
      marginLeft: 58,
    },
  });
