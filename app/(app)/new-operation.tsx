import DateTimePicker from '@react-native-community/datetimepicker';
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
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ApiError } from '../../src/api/http';
import type { Transaction } from '../../src/api/types';
import {
  BackButton,
  Card,
  Checkbox,
  Hairline,
  PrimaryButton,
  Segmented,
} from '../../src/components/ui';
import {
  useCreateContact,
  useCreateTransaction,
  useDeleteTransaction,
  useTransaction,
  useUpdateTransaction,
} from '../../src/features/queries';
import { font, layout, radius } from '../../src/theme/tokens';
import { ScreenBackground } from '../../src/components/screen';
import { PressScale } from '../../src/components/press';
import { useKeyboardHeight } from '../../src/hooks/useKeyboardHeight';
import { ContactSuggestions } from '../../src/features/components';
import { confirmAction } from '../../src/utils/confirm';
import { formatDayTitle, formatFullDate, parseIsoDate, toIsoDate, todayIso } from '../../src/utils/date';
import { CURRENCY_SYMBOL, MINUS, formatAmount } from '../../src/utils/format';
import { parseAmount } from '../../src/utils/number';
import { useTheme } from '../../src/theme/theme';
import type { Palette } from '../../src/theme/palettes';
import { useI18n } from '../../src/i18n';
import type { CreateTransactionBody } from '../../src/api/endpoints';
import { isOnlineNow, requireOnline } from '../../src/offline/network';
import { draftOfKind, isNetworkFailure, saveDraft } from '../../src/offline/save';
import { newClientId } from '../../src/utils/id';
import { useSheetTopInset } from '../../src/hooks/useSheetTopInset';

type Direction = 'income' | 'expense';

export default function NewOperationScreen() {
  const params = useLocalSearchParams<{
    id?: string;
    date?: string;
    contactName?: string;
    draftId?: string;
  }>();
  const id = typeof params.id === 'string' ? params.id : null;
  const existing = useTransaction(id);
  const [draft] = useState(() => draftOfKind(params.draftId, 'transaction'));

  if (id && !existing.data) return <OperationFormSkeleton />;

  return (
    <OperationForm
      key={id ?? draft?.id ?? 'new'}
      transaction={existing.data ?? null}
      draftId={draft?.id ?? null}
      draftBody={draft?.body ?? null}
      initialDate={typeof params.date === 'string' ? params.date : undefined}
      initialContactName={
        typeof params.contactName === 'string' ? params.contactName : undefined
      }
    />
  );
}

const FOOTER_GAP = 10;

function OperationFormSkeleton() {
  const { colors } = useTheme();
  const sheetTop = useSheetTopInset();
  return (
    <ScreenBackground>
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg.base,
        padding: layout.screenPadding,
        paddingTop: sheetTop,
      }}
    >
      <BackButton />
    </View>
    </ScreenBackground>
  );
}

function OperationForm({
  transaction,
  draftId,
  draftBody,
  initialDate,
  initialContactName,
}: {
  transaction: Transaction | null;
  draftId: string | null;
  draftBody: CreateTransactionBody | null;
  initialDate?: string;
  initialContactName?: string;
}) {
  const { colors, type } = useTheme();
  const { t, locale } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const sheetTop = useSheetTopInset();
  const keyboardHeight = useKeyboardHeight();
  const createContact = useCreateContact();
  const createTransaction = useCreateTransaction();
  const updateTransaction = useUpdateTransaction();
  const deleteTransaction = useDeleteTransaction();

  const isEdit = transaction !== null;
  const [clientId] = useState(() => draftBody?.id ?? newClientId());

  const [direction, setDirection] = useState<Direction>(
    (transaction?.type ?? draftBody?.type) === 'expense' ? 'expense' : 'income',
  );
  const [amountText, setAmountText] = useState(() => {
    const initial = transaction?.amount ?? draftBody?.amount;
    return initial === undefined ? '' : String(initial).replace('.', ',');
  });
  const [date, setDate] = useState(
    transaction?.date ?? draftBody?.date ?? initialDate ?? todayIso(),
  );
  const [contactName, setContactName] = useState(
    transaction?.contact?.name ?? draftBody?.contactName ?? initialContactName ?? '',
  );
  const [contactFocused, setContactFocused] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [affectsCash, setAffectsCash] = useState(
    transaction?.affectsCash ?? draftBody?.affectsCash ?? true,
  );
  const [description, setDescription] = useState(
    transaction?.description ?? draftBody?.description ?? '',
  );
  const [error, setError] = useState<string | null>(null);

  const parsed = parseAmount(amountText, 2);
  const amount = parsed ?? 0;
  const amountValid = amountText.trim() === '' || parsed !== null;
  const isContactOnly = !isEdit && amountValid && amount === 0;

  const tone = isContactOnly
    ? colors.text.primary
    : direction === 'income'
      ? colors.semantic.positive
      : colors.semantic.negative;
  const sign = direction === 'income' ? '+' : MINUS;
  const saving =
    createContact.isPending || createTransaction.isPending || updateTransaction.isPending;

  function reportError(e: unknown) {
    setError(e instanceof Error ? e.message : t.common.saveFailed);
  }

  function save() {
    setError(null);
    if (!amountValid) {
      setError(t.common.invalidAmount);
      return;
    }
    if (!contactName.trim()) {
      setError(t.operation.contactRequired);
      return;
    }

    const trimmedContact = contactName.trim();
    const trimmedDescription = description.trim();

    if (amount === 0) {
      if (isEdit || draftId) {
        setError(t.operation.amountPositive);
        return;
      }
      if (!requireOnline()) return;
      createContact.mutate(trimmedContact, {
        onSuccess: () => router.back(),
        onError: (e) =>
          setError(
            e instanceof ApiError && e.status === 409
              ? t.operation.contactExists
              : e instanceof Error
                ? e.message
                : t.common.saveFailed,
          ),
      });
      return;
    }

    if (transaction) {
      if (!requireOnline()) return;
      updateTransaction.mutate(
        {
          id: transaction.id,
          body: {
            type: direction,
            amount,
            date,
            contactName: trimmedContact,
            description: trimmedDescription || null,
            affectsBalance: true,
            affectsCash,
          },
        },
        { onSuccess: () => router.back(), onError: reportError },
      );
      return;
    }

    const body: CreateTransactionBody = {
      id: clientId,
      type: direction,
      amount,
      date,
      contactName: trimmedContact,
      description: trimmedDescription || undefined,
      affectsBalance: true,
      affectsCash,
    };

    if (draftId || !isOnlineNow()) {
      saveDraft({ kind: 'transaction', body }, draftId);
      router.back();
      return;
    }

    createTransaction.mutate(body, {
      onSuccess: () => router.back(),
      onError: (e) => {
        if (!isNetworkFailure(e)) return reportError(e);
        saveDraft({ kind: 'transaction', body }, null);
        router.back();
      },
    });
  }

  function remove() {
    if (!transaction || !requireOnline()) return;
    const signed = direction === 'expense' ? -transaction.amount : transaction.amount;
    confirmAction({
      title: t.operation.deleteTitle,
      message: t.operation.deleteMessage(formatAmount(signed)),
      confirmLabel: t.common.delete,
      cancelLabel: t.common.cancel,
      onConfirm: () =>
        deleteTransaction.mutate(transaction.id, {
          onSuccess: () => router.back(),
          onError: reportError,
        }),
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
          <Text style={type.screenTitle}>
            {isEdit ? t.operation.editTitle : t.operation.newTitle}
          </Text>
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
            {isContactOnly ? null : (
              <Text style={[styles.amountText, { color: tone }]}>{sign}</Text>
            )}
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
          <DetailRow
            label={t.common.date}
            value={formatFullDate(date, t.dates)}
            onPress={() => setDatePickerOpen((open) => !open)}
          />
          {datePickerOpen ? (
            Platform.OS === 'web' ? (
              <TextInput
                value={date}
                onChangeText={(text) => {
                  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) setDate(text);
                }}
                defaultValue={date}
                placeholder="YYYY-MM-DD"
                style={[styles.webDateInput]}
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
          <Hairline />

          <View style={styles.detailRow}>
            <Text style={[type.body, { color: colors.text.secondary }]}>{t.operation.contact}</Text>
            <TextInput
              value={contactName}
              onChangeText={setContactName}
              onFocus={() => setContactFocused(true)}
              onBlur={() => setTimeout(() => setContactFocused(false), 150)}
              placeholder={t.operation.contactPlaceholder}
              placeholderTextColor={colors.text.tertiary}
              style={styles.inlineInput}
            />
          </View>
          <ContactSuggestions
            query={contactName}
            visible={contactFocused}
            onPick={(name) => {
              setContactName(name);
              setContactFocused(false);
            }}
          />
        </Card>

        <Card style={{ padding: 16 }}>
          <Checkbox
            label={t.common.throughCash}
            hint={
              affectsCash
                ? direction === 'income'
                  ? t.operation.cashAddHint
                  : t.operation.cashRemoveHint
                : t.operation.cashUnchangedHint
            }
            value={affectsCash}
            onChange={setAffectsCash}
          />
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

        {isContactOnly ? (
          <Text style={[type.secondary, { color: colors.text.tertiary, lineHeight: 18 }]}>
            {t.operation.contactOnlyHint}
          </Text>
        ) : null}

        {isEdit ? (
          <Pressable
            onPress={remove}
            disabled={deleteTransaction.isPending}
            style={({ pressed }) => [
              styles.deleteButton,
              (pressed || deleteTransaction.isPending) && { opacity: 0.6 },
            ]}
          >
            <Text style={styles.deleteButtonText}>{t.operation.deleteTitle}</Text>
          </Pressable>
        ) : null}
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
            title={isContactOnly ? t.operation.createContact : t.common.save}
            onPress={save}
            loading={saving}
          />
        </View>
      </View>
    </View>
    </ScreenBackground>
  );
}

function DetailRow({
  label,
  value,
  onPress,
}: {
  label: string;
  value: string;
  onPress: () => void;
}) {
  const { colors, type } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <Pressable onPress={onPress}>
      {({ pressed }) => (
        <View style={[styles.detailRow, pressed && { opacity: 0.6 }]}>
          <Text style={[type.body, { color: colors.text.secondary }]}>{label}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Text style={[type.body, { fontSize: 16 }]}>{value}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.text.tertiary} />
          </View>
        </View>
      )}
    </Pressable>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  amountText: {
    fontSize: 34,
    fontFamily: font.bold,
  },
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
  inlineInput: {
    flex: 1,
    textAlign: 'right',
    fontSize: 16,
    fontFamily: font.regular,
    color: colors.text.primary,
    paddingLeft: 16,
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
  deleteButton: {
    height: 56,
    borderRadius: radius.pill,
    borderWidth: layout.hairline,
    borderColor: colors.semantic.negative,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    color: colors.semantic.negative,
    fontSize: 17,
    fontFamily: font.bold,
  },
});
