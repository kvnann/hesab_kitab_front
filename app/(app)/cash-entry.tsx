import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useMemo } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BackButton,
  Card,
  PrimaryButton,
  Segmented,
} from '../../src/components/ui';
import { useCreateTransaction } from '../../src/features/queries';
import { font, layout, radius } from '../../src/theme/tokens';
import { ScreenBackground } from '../../src/components/screen';
import { formatDayTitle, formatFullDate, parseIsoDate, toIsoDate, todayIso } from '../../src/utils/date';
import { CURRENCY_SYMBOL, MINUS } from '../../src/utils/format';
import { parseAmount } from '../../src/utils/number';
import { useTheme } from '../../src/theme/theme';
import type { Palette } from '../../src/theme/palettes';
import { useI18n } from '../../src/i18n';
import type { CreateTransactionBody } from '../../src/api/endpoints';
import { isOnlineNow } from '../../src/offline/network';
import { draftOfKind, isNetworkFailure, saveDraft } from '../../src/offline/save';
import { newClientId } from '../../src/utils/id';

type Direction = 'income' | 'expense';

export default function CashEntryScreen() {
  const { colors, type } = useTheme();
  const { t, locale } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const createTransaction = useCreateTransaction();
  const params = useLocalSearchParams<{ draftId?: string }>();
  const [draft] = useState(() => draftOfKind(params.draftId, 'transaction'));
  const draftBody = draft?.body;
  const [clientId] = useState(() => draftBody?.id ?? newClientId());

  const [direction, setDirection] = useState<Direction>(
    draftBody?.type === 'expense' ? 'expense' : 'income',
  );
  const [amountText, setAmountText] = useState(
    draftBody ? String(draftBody.amount).replace('.', ',') : '',
  );
  const [date, setDate] = useState(draftBody?.date ?? todayIso());
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [description, setDescription] = useState(draftBody?.description ?? '');
  const [error, setError] = useState<string | null>(null);

  const parsed = parseAmount(amountText, 2);
  const amount = parsed ?? 0;
  const amountValid = parsed !== null && parsed > 0;

  const tone = direction === 'income' ? colors.semantic.positive : colors.semantic.negative;
  const sign = direction === 'income' ? '+' : MINUS;

  function save() {
    setError(null);
    if (!amountValid) {
      setError(t.common.invalidAmount);
      return;
    }
    const body: CreateTransactionBody = {
      id: clientId,
      type: direction,
      amount,
      date,
      description: description.trim() || undefined,
      affectsBalance: false,
      affectsCash: true,
    };
    if (draft || !isOnlineNow()) {
      saveDraft({ kind: 'transaction', body }, draft?.id ?? null);
      router.back();
      return;
    }
    createTransaction.mutate(body, {
      onSuccess: () => router.back(),
      onError: (e) => {
        if (isNetworkFailure(e)) {
          saveDraft({ kind: 'transaction', body }, null);
          router.back();
          return;
        }
        setError(e instanceof Error ? e.message : t.common.saveFailed);
      },
    });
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
        <View>
          <Text style={type.screenTitle}>{t.kassaAdd.cashOnlyTitle}</Text>
          <Text style={[type.body, { color: colors.text.secondary, marginTop: 4 }]}>
            {formatDayTitle(date, t.dates)}
          </Text>
        </View>

        <Segmented
          options={[
            { value: 'income' as const, label: t.common.received },
            { value: 'expense' as const, label: t.common.gave },
          ]}
          value={direction}
          onChange={setDirection}
        />

        <Card style={{ padding: 20, alignItems: 'center' }}>
          <Text style={type.secondary}>{t.common.amount}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
            <Text style={[styles.amountText, { color: tone }]}>{sign}</Text>
            <TextInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={colors.text.tertiary}
              style={[styles.amountInput, { color: tone }]}
            />
            <Text style={[styles.amountText, { color: tone }]}>{CURRENCY_SYMBOL}</Text>
          </View>
        </Card>

        <Text style={type.label}>{t.operation.detailsSection}</Text>
        <Card style={{ paddingHorizontal: 16 }}>
          <Pressable onPress={() => setDatePickerOpen((open) => !open)}>
            {({ pressed }) => (
              <View style={[styles.detailRow, pressed && { opacity: 0.6 }]}>
                <Text style={[type.body, { color: colors.text.secondary }]}>{t.common.date}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Text style={[type.body, { fontSize: 16 }]}>{formatFullDate(date, t.dates)}</Text>
                  <Ionicons name="chevron-forward" size={16} color={colors.text.tertiary} />
                </View>
              </View>
            )}
          </Pressable>
          {datePickerOpen ? (
            Platform.OS === 'web' ? (
              <TextInput
                value={date}
                onChangeText={(text) => {
                  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) setDate(text);
                }}
                placeholder="YYYY-MM-DD"
                style={styles.webDateInput}
              />
            ) : (
              <DateTimePicker
                value={parseIsoDate(date)}
                mode="date"
                locale={locale}
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                onChange={(_event, picked) => {
                  if (Platform.OS !== 'ios') setDatePickerOpen(false);
                  if (picked) setDate(toIsoDate(picked));
                }}
              />
            )
          ) : null}
        </Card>

        <Text style={type.label}>{t.operation.descriptionSection}</Text>
        <Card style={{ padding: 16 }}>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder={t.common.notePlaceholder}
            placeholderTextColor={colors.text.tertiary}
            multiline
            style={{
              minHeight: 96,
              fontSize: 16,
              fontFamily: font.regular,
              color: colors.text.primary,
              textAlignVertical: 'top',
            }}
          />
        </Card>

        <Text style={[type.secondary, { color: colors.text.tertiary, lineHeight: 18 }]}>
          {t.cashEntry.hint}
        </Text>

        {error ? (
          <Text style={[type.secondary, { color: colors.semantic.negative }]}>{error}</Text>
        ) : null}

        <PrimaryButton
          title={t.common.save}
          onPress={save}
          loading={createTransaction.isPending}
        />
      </ScrollView>
    </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  amountText: { fontSize: 34, fontFamily: font.bold },
  amountInput: {
    fontSize: 34,
    fontFamily: font.bold,
    minWidth: 60,
    textAlign: 'center',
    padding: 0,
  },
  detailRow: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  webDateInput: {
    height: 44,
    borderRadius: radius.sm,
    borderWidth: layout.hairline,
    borderColor: colors.surface.border,
    paddingHorizontal: 12,
    marginBottom: 10,
    fontSize: 15,
    fontFamily: font.regular,
    color: colors.text.primary,
  },
});
