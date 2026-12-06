import DateTimePicker from '@react-native-community/datetimepicker';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState, useMemo } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CaretEndInput } from '../../src/components/caretEndInput';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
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
import { useSheetTopInset } from '../../src/hooks/useSheetTopInset';
import { useKeyboardHeight } from '../../src/hooks/useKeyboardHeight';
import { PressScale } from '../../src/components/press';
import { showError } from '../../src/offline/notice';

type Direction = 'income' | 'expense';

const FOOTER_GAP = 10;

export default function CashEntryScreen() {
  const { colors, type } = useTheme();
  const { t, locale } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const sheetTop = useSheetTopInset();
  const keyboardHeight = useKeyboardHeight();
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

  const parsed = parseAmount(amountText, 2);
  const amount = parsed ?? 0;
  const amountValid = parsed !== null && parsed > 0;

  const tone = direction === 'income' ? colors.semantic.positive : colors.semantic.negative;
  const sign = direction === 'income' ? '+' : MINUS;

  function save() {
    if (!amountValid) {
      showError(t.common.invalidAmount);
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
        showError(e instanceof Error ? e.message : t.common.saveFailed);
      },
    });
  }

  return (
    <ScreenBackground>
    <View style={{ flex: 1 }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: layout.screenPadding,
          paddingTop: sheetTop,
          paddingBottom: 24,
          gap: 16,
          maxWidth: 560,
          width: '100%',
          alignSelf: 'center',
        }}
        keyboardShouldPersistTaps="handled"
      >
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

        <View style={{ alignItems: 'center', paddingVertical: 8 }}>
          <Text style={type.secondary}>{t.common.amount}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', marginTop: 6 }}>
            <Text style={[styles.amountText, { color: tone }]}>{sign}</Text>
            <CaretEndInput
              value={amountText}
              onChangeText={setAmountText}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={colors.text.tertiary}
              style={[styles.amountInput, { color: tone }]}
            />
            <Text
              style={[
                styles.currency,
                { color: amountText.trim() ? colors.text.secondary : colors.text.tertiary },
              ]}
            >
              {CURRENCY_SYMBOL}
            </Text>
          </View>
        </View>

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
                onValueChange={(_event, picked) => {
                  if (Platform.OS !== 'ios') setDatePickerOpen(false);
                  setDate(toIsoDate(picked));
                }}
                onDismiss={() => setDatePickerOpen(false)}
              />
            )
          ) : null}
        </Card>

        <Card style={{ padding: 16 }}>
          <TextInput
            value={description}
            onChangeText={setDescription}
            placeholder={t.common.notePlaceholder}
            placeholderTextColor={colors.text.tertiary}
            multiline
            style={{
              paddingTop: 0,
              paddingBottom: 0,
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


      </ScrollView>

      <View
        style={[
          styles.footer,
          { paddingBottom: (keyboardHeight > 0 ? keyboardHeight : insets.bottom) + FOOTER_GAP },
        ]}
      >
        <PressScale
          onPress={() => router.back()}
          haptic
          accessibilityLabel={t.common.cancel}
          style={styles.closeButton}
        >
          <Ionicons name="close" size={24} color={colors.text.primary} />
        </PressScale>
        <View style={{ flex: 1 }}>
          <PrimaryButton
            title={t.common.save}
            onPress={save}
            loading={createTransaction.isPending}
          />
        </View>
      </View>
    </View>
    </ScreenBackground>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  footer: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: layout.screenPadding,
    paddingTop: FOOTER_GAP,
    maxWidth: 560,
    width: '100%',
    alignSelf: 'center',
  },
  closeButton: {
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.surface.glassStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  amountText: { fontSize: 44, fontFamily: font.bold },
  currency: { marginLeft: 8, fontSize: 22, fontFamily: font.semibold },
  amountInput: {
    fontSize: 44,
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
