import { useMemo, type ReactNode } from 'react';
import {
  Image,
  type ImageSourcePropType,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { resolvePublicUrl } from '../api/config';
import { useI18n } from '../i18n';
import type { Palette } from '../theme/palettes';
import { useTheme } from '../theme/theme';
import { font, layout } from '../theme/tokens';
import { LanguagePicker } from './LanguagePicker';
import { ScreenBackground } from './screen';
import { BackButton } from './ui';

const LOGO = require('../../assets/logo.png') as ImageSourcePropType;

const HEADER_SIDE = 44;

export function AuthLayout({
  title,
  subtitle,
  back = false,
  children,
}: {
  title: string;
  subtitle: string;
  back?: boolean;
  children: ReactNode;
}) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <ScreenBackground>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 16 },
          ]}
          keyboardShouldPersistTaps="handled"
          bounces={false}
          alwaysBounceVertical={false}
          overScrollMode="never"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.column}>
            <View style={styles.header}>
              <View style={styles.headerSide}>{back ? <BackButton /> : null}</View>
              <Image
                source={LOGO}
                style={[styles.logo, { tintColor: colors.text.primary }]}
                resizeMode="contain"
                accessibilityRole="image"
                accessibilityLabel="Hesab Kitab"
              />
              <View style={styles.headerSide} />
            </View>

            <View style={styles.body}>
              <Text style={type.screenTitle}>{title}</Text>
              <Text style={[type.body, styles.subtitle]}>{subtitle}</Text>
              {children}
            </View>

            <View style={styles.footer}>
              <LanguagePicker />
              <Pressable
                onPress={() => void Linking.openURL(resolvePublicUrl('/privacy'))}
                accessibilityRole="link"
                hitSlop={8}
                style={({ pressed }) => pressed && { opacity: 0.6 }}
              >
                <Text style={styles.privacy}>{t.auth.privacyPolicy}</Text>
              </Pressable>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    scroll: {
      flexGrow: 1,
      paddingHorizontal: layout.screenPadding,
    },
    column: {
      flex: 1,
      width: '100%',
      maxWidth: 420,
      alignSelf: 'center',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      minHeight: HEADER_SIDE + 8,
    },
    headerSide: { width: HEADER_SIDE },
    logo: { width: 52, height: 42 },
    body: {
      flex: 1,
      justifyContent: 'center',
      gap: 14,
      paddingVertical: 32,
    },
    subtitle: {
      color: colors.text.secondary,
      marginBottom: 10,
    },
    footer: {
      alignItems: 'center',
      gap: 10,
    },
    privacy: {
      fontSize: 14,
      fontFamily: font.medium,
      color: colors.text.secondary,
    },
  });
