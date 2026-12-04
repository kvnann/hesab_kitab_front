import { View, type ViewStyle } from 'react-native';
import { LANGUAGES, LANGUAGE_CODES, useI18n } from '../i18n';
import { Segmented } from './ui';

export function LanguageSelector({ style }: { style?: ViewStyle }) {
  const { language, setLanguage } = useI18n();
  return (
    <View style={style}>
      <Segmented
        options={LANGUAGE_CODES.map((code) => ({ value: code, label: LANGUAGES[code].label }))}
        value={language}
        onChange={setLanguage}
      />
    </View>
  );
}
