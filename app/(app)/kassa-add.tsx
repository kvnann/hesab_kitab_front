import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BackButton } from '../../src/components/ui';
import { KassaAddChoices } from '../../src/features/kassaAddChoices';
import { layout } from '../../src/theme/tokens';
import { ScreenBackground } from '../../src/components/screen';
import { useTheme } from '../../src/theme/theme';
import { useI18n } from '../../src/i18n';
import { useSheetTopInset } from '../../src/hooks/useSheetTopInset';

export default function KassaAddScreen() {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const sheetTop = useSheetTopInset();

  return (
    <ScreenBackground>
    <View style={{ flex: 1, paddingTop: sheetTop - 8 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: layout.screenPadding,
          paddingTop: 8,
          paddingBottom: insets.bottom + 32,
          gap: 16,
          maxWidth: 560,
          width: '100%',
          alignSelf: 'center',
        }}
      >
        <BackButton />
        <View>
          <Text style={type.screenTitle}>{t.kassaAdd.title}</Text>
          <Text style={[type.body, { color: colors.text.secondary, marginTop: 4 }]}>
            {t.kassaAdd.subtitle}
          </Text>
        </View>

        <KassaAddChoices />
      </ScrollView>
    </View>
    </ScreenBackground>
  );
}
