import { Ionicons } from '@expo/vector-icons';
import { Fragment } from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { lightHaptic } from '../src/components/press';
import { ScreenBackground } from '../src/components/screen';
import { BackButton, Card, Hairline } from '../src/components/ui';
import { useSheetTopInset } from '../src/hooks/useSheetTopInset';
import { LANGUAGES, LANGUAGE_CODES, useI18n, type Language } from '../src/i18n';
import { useTheme } from '../src/theme/theme';
import { layout } from '../src/theme/tokens';

export default function LanguageScreen() {
  const { colors, type } = useTheme();
  const { t, language, setLanguage } = useI18n();
  const insets = useSafeAreaInsets();
  const sheetTop = useSheetTopInset();

  function choose(code: Language) {
    if (code === language) return;
    lightHaptic();
    setLanguage(code);
  }

  return (
    <ScreenBackground>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.content,
          { paddingTop: sheetTop, paddingBottom: insets.bottom + 24 },
        ]}
      >
        <BackButton />
        <Text style={type.screenTitle} accessibilityRole="header">
          {t.settings.language}
        </Text>

        <Card style={{ paddingHorizontal: 16 }}>
          {LANGUAGE_CODES.map((code, index) => {
            const selected = code === language;
            return (
              <Fragment key={code}>
                {index > 0 ? <Hairline /> : null}
                <Pressable
                  onPress={() => choose(code)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={LANGUAGES[code].label}
                  style={({ pressed }) => [styles.row, pressed && { opacity: 0.6 }]}
                >
                  <Text style={[type.body, { flex: 1, fontSize: 16 }]}>{LANGUAGES[code].label}</Text>
                  {selected ? (
                    <Ionicons name="checkmark" size={20} color={colors.text.primary} />
                  ) : null}
                </Pressable>
              </Fragment>
            );
          })}
        </Card>
      </ScrollView>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
    content: {
      padding: layout.screenPadding,
      gap: 14,
      maxWidth: 560,
      width: '100%',
      alignSelf: 'center',
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 14,
      minHeight: 56,
    },
  });
