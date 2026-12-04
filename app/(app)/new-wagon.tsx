import { useState, useMemo } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Wagon } from '../../src/api/types';
import {
  BackButton,
  Card,
  Checkbox,
  FormField,
  PrimaryButton,
} from '../../src/components/ui';
import { ContactSuggestions } from '../../src/features/components';
import {
  useCreateWagon,
  useDeleteWagon,
  useUpdateWagon,
  useWagon,
} from '../../src/features/queries';
import { font, layout, radius } from '../../src/theme/tokens';
import { ScreenBackground } from '../../src/components/screen';
import { confirmAction } from '../../src/utils/confirm';
import {
  CURRENCY_SYMBOL,
  MINUS,
  WAGON_NUMBER_MAX_INPUT,
  formatMoney,
  formatNumber,
  formatWagonNumber,
} from '../../src/utils/format';
import {
  buyTotal as computeBuyTotal,
  parsePositiveAmount,
  sellTotal as computeSellTotal,
} from '../../src/utils/number';
import { useTheme } from '../../src/theme/theme';
import type { Palette } from '../../src/theme/palettes';
import { useI18n } from '../../src/i18n';
import type { CreateWagonBody } from '../../src/api/endpoints';
import { isOnlineNow, requireOnline } from '../../src/offline/network';
import { draftOfKind, isNetworkFailure, saveDraft } from '../../src/offline/save';
import { newClientId } from '../../src/utils/id';

const VOLUME_DECIMALS = 3;
const MONEY_DECIMALS = 2;

function numberToText(value: number | null): string {
  return value === null ? '' : String(value).replace('.', ',');
}

export default function NewWagonScreen() {
  const params = useLocalSearchParams<{ id?: string; draftId?: string }>();
  const id = typeof params.id === 'string' ? params.id : null;
  const existing = useWagon(id);
  const [draft] = useState(() => draftOfKind(params.draftId, 'wagon'));

  if (id && !existing.data) return <WagonFormSkeleton />;

  return (
    <WagonForm
      key={id ?? draft?.id ?? 'new'}
      wagon={existing.data ?? null}
      draftId={draft?.id ?? null}
      draftBody={draft?.body ?? null}
    />
  );
}

function WagonFormSkeleton() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <ScreenBackground>
    <View
      style={{
        flex: 1,
        backgroundColor: colors.bg.base,
        padding: layout.screenPadding,
        paddingTop: insets.top + 8,
      }}
    >
      <BackButton />
    </View>
    </ScreenBackground>
  );
}

function WagonForm({
  wagon,
  draftId,
  draftBody,
}: {
  wagon: Wagon | null;
  draftId: string | null;
  draftBody: CreateWagonBody | null;
}) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const createWagon = useCreateWagon();
  const updateWagon = useUpdateWagon();
  const deleteWagon = useDeleteWagon();

  const isEdit = wagon !== null;

  const [clientId] = useState(() => draftBody?.id ?? newClientId());
  const [name, setName] = useState(formatWagonNumber(wagon?.name ?? draftBody?.name ?? ''));
  const [buyPrice, setBuyPrice] = useState(
    numberToText(wagon?.buyPrice ?? draftBody?.buyPrice ?? null),
  );
  const [buyVolume, setBuyVolume] = useState(
    numberToText(wagon?.buyVolume ?? draftBody?.buyVolume ?? null),
  );
  const [boughtFrom, setBoughtFrom] = useState(
    wagon?.boughtFrom?.name ?? draftBody?.boughtFrom ?? '',
  );
  const [boughtFromFocused, setBoughtFromFocused] = useState(false);
  const [sellVolume, setSellVolume] = useState(
    numberToText(wagon?.sellVolume ?? draftBody?.sellVolume ?? null),
  );
  const [sellPrice, setSellPrice] = useState(
    numberToText(wagon?.sellPrice ?? draftBody?.sellPrice ?? null),
  );
  const [soldTo, setSoldTo] = useState(wagon?.soldTo?.name ?? draftBody?.soldTo ?? '');
  const [soldToFocused, setSoldToFocused] = useState(false);
  const [customs, setCustoms] = useState(
    numberToText(wagon?.customsExpense ?? draftBody?.customsExpense ?? null),
  );
  const [customsThroughCash, setCustomsThroughCash] = useState(
    wagon?.customsThroughCash ?? draftBody?.customsThroughCash ?? true,
  );
  const [description, setDescription] = useState(
    wagon?.description ?? draftBody?.description ?? '',
  );
  const [error, setError] = useState<string | null>(null);

  const buyVolumeNum = parsePositiveAmount(buyVolume, VOLUME_DECIMALS);
  const buyPriceNum = parsePositiveAmount(buyPrice, MONEY_DECIMALS);
  const sellVolumeNum = parsePositiveAmount(sellVolume, VOLUME_DECIMALS);
  const sellPriceNum = parsePositiveAmount(sellPrice, MONEY_DECIMALS);
  const buyTotal =
    buyVolumeNum !== null && buyPriceNum !== null
      ? computeBuyTotal(buyVolumeNum, VOLUME_DECIMALS, buyPriceNum, MONEY_DECIMALS)
      : null;
  const sellTotal =
    sellVolumeNum !== null && sellPriceNum !== null
      ? computeSellTotal(sellVolumeNum, VOLUME_DECIMALS, sellPriceNum, MONEY_DECIMALS)
      : null;

  const hasBuySide = buyTotal !== null;
  const hasSellSide = sellTotal !== null;
  const customsNum = parsePositiveAmount(customs, MONEY_DECIMALS);
  const hasCustoms = customsNum !== null;

  const difference =
    buyTotal !== null && sellTotal !== null
      ? sellTotal - buyTotal - (customsNum ?? 0)
      : null;
  const saving = createWagon.isPending || updateWagon.isPending;

  function reportError(e: unknown) {
    setError(e instanceof Error ? e.message : t.common.saveFailed);
  }

  function save() {
    setError(null);
    if (!name.trim()) {
      setError(t.wagonForm.numberRequired);
      return;
    }
    if (!hasBuySide && !hasSellSide) {
      setError(t.wagonForm.sideRequired);
      return;
    }
    if (boughtFrom.trim() && !hasBuySide) {
      setError(t.wagonForm.buyIncomplete);
      return;
    }
    if (soldTo.trim() && !hasSellSide) {
      setError(t.wagonForm.sellIncomplete);
      return;
    }

    if (wagon) {
      if (!requireOnline()) return;
      updateWagon.mutate(
        {
          id: wagon.id,
          body: {
            name: name.trim(),
            buyVolume: hasBuySide ? buyVolumeNum : null,
            buyPrice: hasBuySide ? buyPriceNum : null,
            boughtFrom: hasBuySide && boughtFrom.trim() ? boughtFrom.trim() : null,
            sellVolume: hasSellSide ? sellVolumeNum : null,
            sellPrice: hasSellSide ? sellPriceNum : null,
            soldTo: hasSellSide && soldTo.trim() ? soldTo.trim() : null,
            description: description.trim() || null,
            applyBuyToBalance: hasBuySide && boughtFrom.trim().length > 0,
            applySellToBalance: hasSellSide && soldTo.trim().length > 0,
            customsExpense: customsNum,
            customsThroughCash,
          },
        },
        { onSuccess: () => router.back(), onError: reportError },
      );
      return;
    }

    const body: CreateWagonBody = {
      id: clientId,
      name: name.trim(),
      buyVolume: buyVolumeNum ?? undefined,
      buyPrice: hasBuySide ? (buyPriceNum ?? undefined) : undefined,
      boughtFrom: hasBuySide && boughtFrom.trim() ? boughtFrom.trim() : undefined,
      sellVolume: sellVolumeNum ?? undefined,
      sellPrice: hasSellSide ? (sellPriceNum ?? undefined) : undefined,
      soldTo: hasSellSide && soldTo.trim() ? soldTo.trim() : undefined,
      customsExpense: customsNum ?? undefined,
      customsThroughCash,
      description: description.trim() || undefined,
    };
    if (draftId || !isOnlineNow()) {
      saveDraft({ kind: 'wagon', body }, draftId);
      router.back();
      return;
    }
    createWagon.mutate(body, {
      onSuccess: () => router.back(),
      onError: (e) => {
        if (!isNetworkFailure(e)) return reportError(e);
        saveDraft({ kind: 'wagon', body }, null);
        router.back();
      },
    });
  }

  function remove() {
    if (!wagon || !requireOnline()) return;
    confirmAction({
      title: t.wagonForm.deleteTitle,
      message: t.wagonForm.deleteMessage(wagon.name),
      confirmLabel: t.common.delete,
      cancelLabel: t.common.cancel,
      onConfirm: () =>
        deleteWagon.mutate(wagon.id, {
          onSuccess: () => router.back(),
          onError: reportError,
        }),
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
          gap: 14,
          maxWidth: 640,
          width: '100%',
          alignSelf: 'center',
        }}
        keyboardShouldPersistTaps="handled"
      >
        <BackButton />
        <View>
          <Text style={type.screenTitle}>{isEdit ? t.wagonForm.editTitle : t.wagons.newWagon}</Text>
          <Text style={[type.body, { color: colors.text.secondary, marginTop: 4 }]}>
            {t.wagonForm.subtitle}
          </Text>
        </View>

        <FormField
          label={t.wagonForm.number}
          value={name}
          onChangeText={(text) => setName(formatWagonNumber(text))}
          placeholder={t.wagonForm.numberPlaceholder}
          keyboardType="number-pad"
          maxLength={WAGON_NUMBER_MAX_INPUT}
        />

        <View style={styles.grid}>
          <FormField
            label={t.wagonForm.buyPrice(CURRENCY_SYMBOL)}
            value={buyPrice}
            onChangeText={setBuyPrice}
            keyboardType="decimal-pad"
            placeholder={t.wagonForm.pricePlaceholder}
          />
          <FormField
            label={t.wagonForm.buyVolume}
            value={buyVolume}
            onChangeText={setBuyVolume}
            keyboardType="decimal-pad"
            placeholder={t.wagonForm.volumePlaceholder}
          />
        </View>

        <View style={styles.grid}>
          <FormField
            label={t.wagonForm.boughtFrom}
            value={boughtFrom}
            onChangeText={setBoughtFrom}
            onFocus={() => setBoughtFromFocused(true)}
            onBlur={() => setTimeout(() => setBoughtFromFocused(false), 150)}
            placeholder="Ad daxil edin"
          />
          <DisabledTotal label={t.wagonForm.buyTotal} value={buyTotal} />
        </View>
        <ContactSuggestions
          query={boughtFrom}
          visible={boughtFromFocused}
          onPick={(name) => {
            setBoughtFrom(name);
            setBoughtFromFocused(false);
          }}
        />

        <View style={styles.grid}>
          <FormField
            label={t.wagonForm.sellPrice(CURRENCY_SYMBOL)}
            value={sellPrice}
            onChangeText={setSellPrice}
            keyboardType="decimal-pad"
            placeholder={t.wagonForm.pricePlaceholder}
          />
          <FormField
            label={t.wagonForm.sellVolume}
            value={sellVolume}
            onChangeText={setSellVolume}
            keyboardType="decimal-pad"
            placeholder={t.wagonForm.volumePlaceholder}
          />
        </View>

        <View style={styles.grid}>
          <FormField
            label={t.wagonForm.soldTo}
            value={soldTo}
            onChangeText={setSoldTo}
            onFocus={() => setSoldToFocused(true)}
            onBlur={() => setTimeout(() => setSoldToFocused(false), 150)}
            placeholder="Ad daxil edin"
          />
          <DisabledTotal label={t.wagonForm.sellTotal} value={sellTotal} />
        </View>
        <ContactSuggestions
          query={soldTo}
          visible={soldToFocused}
          onPick={(name) => {
            setSoldTo(name);
            setSoldToFocused(false);
          }}
        />

        <View style={styles.grid}>
          <FormField
            label={t.wagonForm.customsLabel(CURRENCY_SYMBOL)}
            value={customs}
            onChangeText={setCustoms}
            keyboardType="decimal-pad"
            placeholder="0"
          />
        </View>
        {hasCustoms ? (
          <Card style={{ padding: 16 }}>
            <Checkbox
              label={t.wagonForm.customsThroughCash}
              hint={
                customsThroughCash
                  ? t.wagonForm.customsCashHint(formatMoney(customsNum ?? 0))
                  : t.wagonForm.customsNoCashHint
              }
              value={customsThroughCash}
              onChange={setCustomsThroughCash}
            />
          </Card>
        ) : null}

        {difference !== null ? (
          <View style={styles.summaryBox}>
            {customsNum ? (
              <View style={styles.summaryRow}>
                <Text style={type.secondary}>{t.wagonForm.customs}</Text>
                <Text style={[type.secondary, { color: colors.semantic.negative }]}>
                  {MINUS}
                  {formatMoney(customsNum)}
                </Text>
              </View>
            ) : null}
            <View style={styles.summaryRow}>
            <Text style={type.secondary}>
              {customsNum ? t.wagonForm.differenceAfterCustoms : t.wagonForm.differenceAuto}
            </Text>
            <Text
              style={{
                fontSize: 17,
                fontFamily: font.bold,
                color:
                  difference > 0
                    ? colors.semantic.positive
                    : difference < 0
                      ? colors.semantic.negative
                      : colors.text.primary,
              }}
            >
              {difference === 0
                ? formatMoney(0)
                : `${difference > 0 ? '+' : MINUS}${formatMoney(Math.abs(difference))}`}
            </Text>
            </View>
          </View>
        ) : null}

        <FormField
          label={t.wagonForm.descriptionLabel}
          value={description}
          onChangeText={setDescription}
          placeholder={t.common.notePlaceholder}
          multiline
          style={{ minHeight: 40 }}
        />
        <Text style={[type.secondary, { color: colors.text.tertiary, marginTop: -6 }]}>
          {t.wagonForm.lossHint}
        </Text>

        {error ? (
          <Text style={[type.secondary, { color: colors.semantic.negative }]}>{error}</Text>
        ) : null}

        <PrimaryButton title={t.common.save} onPress={save} loading={saving} />

        {isEdit ? (
          <Pressable
            onPress={remove}
            disabled={deleteWagon.isPending}
            style={({ pressed }) => [
              styles.deleteButton,
              (pressed || deleteWagon.isPending) && { opacity: 0.6 },
            ]}
          >
            <Text style={styles.deleteButtonText}>{t.wagonForm.deleteTitle}</Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
    </ScreenBackground>
  );
}

function DisabledTotal({ label, value }: { label: string; value: number | null }) {
  const { colors, type } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={{ flex: 1 }}>
      <Text style={[type.secondary, { marginBottom: 6 }]}>{label}</Text>
      <View style={[styles.currencyBox, { backgroundColor: colors.surface.glassStrong }]}>
        <Text style={[type.body, { fontSize: 16, color: colors.text.tertiary }]}>
          {value !== null
            ? `${formatNumber(value)} ${CURRENCY_SYMBOL}`
            : `— ${CURRENCY_SYMBOL}`}
        </Text>
      </View>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  grid: {
    flexDirection: 'row',
    gap: 14,
  },
  currencyBox: {
    height: 52,
    borderRadius: radius.md,
    borderWidth: layout.hairline,
    borderColor: colors.surface.border,
    paddingHorizontal: 14,
    justifyContent: 'center',
    backgroundColor: colors.text.primary,
  },
  summaryBox: {
    backgroundColor: colors.surface.glassStrong,
    borderRadius: radius.md,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
