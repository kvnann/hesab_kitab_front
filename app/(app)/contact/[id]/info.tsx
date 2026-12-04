import { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Avatar,
  AmountText,
  BackButton,
  Card,
  LoadingView,
  PrimaryButton,
} from '../../../../src/components/ui';
import { owingLabel } from '../../../../src/features/components';
import { useContact, useUpdateContact } from '../../../../src/features/queries';
import { font, layout } from '../../../../src/theme/tokens';
import { ScreenBackground } from '../../../../src/components/screen';
import { formatAmount } from '../../../../src/utils/format';
import { useTheme } from '../../../../src/theme/theme';
import { useI18n } from '../../../../src/i18n';
import { requireOnline } from '../../../../src/offline/network';

export default function ContactInfoScreen() {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ id?: string }>();
  const id = typeof params.id === 'string' ? params.id : null;
  const contact = useContact(id);
  const updateContact = useUpdateContact();

  const [notes, setNotes] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const data = contact.data;
  const value = notes ?? data?.description ?? '';

  function save() {
    if (!data || !requireOnline()) return;
    setError(null);
    updateContact.mutate(
      { id: data.id, body: { description: value.trim() || null } },
      {
        onSuccess: () => {
          setSaved(true);
          router.back();
        },
        onError: (e) =>
          setError(e instanceof Error ? e.message : t.common.saveFailed),
      },
    );
  }

  return (
    <ScreenBackground>
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={{
          padding: layout.screenPadding,
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 32,
          gap: 16,
          maxWidth: 560,
          width: '100%',
          alignSelf: 'center',
        }}
        keyboardShouldPersistTaps="handled"
      >
        <BackButton />
        {!data ? (
          <LoadingView />
        ) : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <Avatar name={data.name} size={56} />
              <View style={{ flex: 1 }}>
                <Text style={type.pageTitle}>{data.name}</Text>
                <Text style={type.secondary}>
                  {owingLabel(data, t)}
                  {data.phone ? ` · ${data.phone}` : ''}
                </Text>
              </View>
              <AmountText value={data.owesUs} text={formatAmount(data.owesUs)} size={17} />
            </View>

            <Text style={type.label}>{t.contact.notesSection}</Text>
            <Card style={{ padding: 16 }}>
              <TextInput
                value={value}
                onChangeText={(text) => {
                  setNotes(text);
                  setSaved(false);
                }}
                placeholder={t.contact.notesPlaceholder}
                placeholderTextColor={colors.text.tertiary}
                multiline
                style={{
                  minHeight: 180,
                  fontSize: 16,
                  fontFamily: font.regular,
                  color: colors.text.primary,
                  textAlignVertical: 'top',
                }}
              />
            </Card>

            {error ? (
              <Text style={[type.secondary, { color: colors.semantic.negative }]}>{error}</Text>
            ) : null}

            <PrimaryButton
              title={saved ? t.common.saved : t.common.save}
              onPress={save}
              loading={updateContact.isPending}
            />
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
    </ScreenBackground>
  );
}
