import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Keyboard, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { CreateWagonBody } from '../../api/endpoints';
import type { Wagon } from '../../api/types';
import { PressScale } from '../../components/press';
import { GlassCard, Hairline, PrimaryButton } from '../../components/ui';
import { ScreenBackground } from '../../components/screen';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight';
import { useI18n } from '../../i18n';
import { isOnlineNow, requireOnline } from '../../offline/network';
import { isNetworkFailure, saveDraft } from '../../offline/save';
import type { Palette } from '../../theme/palettes';
import { useTheme } from '../../theme/theme';
import { layout, radius } from '../../theme/tokens';
import {
  CURRENCY_SYMBOL,
  WAGON_NUMBER_MAX_INPUT,
  formatMoney,
  formatNumber,
  formatWagonNumber,
} from '../../utils/format';
import { confirmAction } from '../../utils/confirm';
import { newClientId } from '../../utils/id';
import { ContactSuggestions } from '../components';
import { useCreateWagon, useDeleteWagon, useUpdateWagon } from '../queries';
import { DifferenceSummary, formErrorText, useWagonFields, type SetFields } from './fields';
import {
  canSkip,
  createBody,
  updateBody,
  dropOrphanContacts,
  fieldsFrom,
  nextStep,
  previousStep,
  stepsFor,
  validateStep,
  validateWagon,
  wagonFigures,
  type WagonFields,
  type WagonFigures,
  type WagonStep,
} from './model';
import { BigInput, CashPill, LabeledInput, TotalsPills } from './wizardInputs';
import { useSheetTopInset } from '../../hooks/useSheetTopInset';
import { showError } from '../../offline/notice';

const FOOTER_GAP = 10;

export function WagonWizard({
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
  const sheetTop = useSheetTopInset();
  const keyboardHeight = useKeyboardHeight();
  const createWagon = useCreateWagon();
  const updateWagon = useUpdateWagon();
  const deleteWagon = useDeleteWagon();

  const isEdit = wagon !== null;
  const startsOnReview = isEdit || draftBody !== null;
  const [clientId] = useState(() => draftBody?.id ?? newClientId());
  const [fields, set] = useWagonFields(() => fieldsFrom(wagon, draftBody));
  const [step, setStep] = useState<WagonStep>(startsOnReview ? 'review' : 'number');
  const [returnToReview, setReturnToReview] = useState(startsOnReview);
  const [focusNote, setFocusNote] = useState(false);

  const figures = wagonFigures(fields);
  const steps = stepsFor(fields);
  const progress = Math.max(0, steps.indexOf(step)) / (steps.length - 1);
  const copy = t.wagonForm.steps[step];
  const previous = isEdit
    ? step === 'review'
      ? null
      : 'review'
    : previousStep(step, fields);

  function show(next: WagonStep, note = false) {
    setFocusNote(note);
    if (next === 'review') {
      Keyboard.dismiss();
      setReturnToReview(true);
    }
    setStep(next);
  }

  function goNext() {
    if (step === 'review') {
      submit();
      return;
    }
    const invalid = validateStep(step, fields);
    if (invalid) {
      showError(formErrorText(invalid, t));
      return;
    }
    const cleared = { ...fields, ...dropOrphanContacts(step, fields) };
    set(cleared);
    show(nextStep(step, cleared, returnToReview));
  }

  function goBack() {
    if (previous) show(previous);
    else router.back();
  }

  function reportError(e: unknown) {
    showError(e instanceof Error ? e.message : t.common.saveFailed);
  }

  function submit() {
    const invalid = validateWagon(fields);
    if (invalid) {
      showError(formErrorText(invalid, t));
      return;
    }
    if (wagon) {
      if (!requireOnline()) return;
      updateWagon.mutate(
        { id: wagon.id, body: updateBody(fields) },
        { onSuccess: () => router.back(), onError: reportError },
      );
      return;
    }
    const body = createBody(fields, clientId);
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

  const title = isEdit
    ? t.wagonForm.editTitle
    : step === 'review'
      ? t.wagonForm.steps.review.title
      : t.wagons.newWagon;

  const buttonTitle =
    step === 'review'
      ? isEdit
        ? t.common.save
        : t.wagonForm.create
      : canSkip(step, fields)
        ? t.wagonForm.skip
        : t.wagonForm.next;

  return (
    <ScreenBackground>
      <View style={{ flex: 1 }}>
        <View style={[styles.header, { paddingTop: sheetTop }]}>
          <View style={styles.titleRow}>
            <Text style={[type.sectionLabel, { textAlign: 'center' }]}>
              {title}
            </Text>
            {SHOW_CLOSE ? (
              <PressScale
                onPress={() => router.back()}
                haptic
                accessibilityLabel={t.common.cancel}
                style={styles.close}
              >
                <Ionicons name="close" size={20} color={colors.text.primary} />
              </PressScale>
            ) : null}
          </View>
          {isEdit ? null : (
            <View style={styles.track}>
              <View style={[styles.fill, { width: `${progress * 100}%` }]} />
            </View>
          )}
        </View>

        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <Animated.View key={step} entering={FadeIn.duration(180)} style={{ gap: 18 }}>
            {step === 'review' ? null : (
              <View style={{ gap: 4, alignItems: 'center' }}>
                <Text style={[type.pageTitle, { textAlign: 'center' }]}>{copy.title}</Text>
                <Text style={[type.secondary, { textAlign: 'center' }]}>{copy.hint}</Text>
              </View>
            )}
            <StepFields
              step={step}
              fields={fields}
              set={set}
              figures={figures}
              onSubmit={goNext}
              onEdit={show}
              focusNote={focusNote}
            />
            {isEdit && step === 'review' ? (
              <PressScale
                onPress={remove}
                disabled={deleteWagon.isPending}
                style={[styles.deleteButton, deleteWagon.isPending && { opacity: 0.6 }]}
              >
                <Text style={[type.rowTitle, { color: colors.semantic.negative }]}>
                  {t.wagonForm.deleteTitle}
                </Text>
              </PressScale>
            ) : null}
          </Animated.View>

        </ScrollView>

        <View
          style={[
            styles.footer,
            { paddingBottom: (keyboardHeight > 0 ? keyboardHeight : insets.bottom) + FOOTER_GAP },
          ]}
        >
          <PressScale
            onPress={goBack}
            haptic
            accessibilityLabel={previous ? t.common.back : t.common.cancel}
            style={styles.backButton}
          >
            <Ionicons
              name={previous ? 'chevron-back' : 'close'}
              size={24}
              color={colors.text.primary}
            />
          </PressScale>
          <View style={{ flex: 1 }}>
            <PrimaryButton
              title={buttonTitle}
              onPress={goNext}
              loading={createWagon.isPending || updateWagon.isPending}
            />
          </View>
        </View>
      </View>
    </ScreenBackground>
  );
}

function StepFields({
  step,
  fields,
  set,
  figures,
  onSubmit,
  onEdit,
  focusNote,
}: {
  step: WagonStep;
  fields: WagonFields;
  set: SetFields;
  figures: WagonFigures;
  onSubmit: () => void;
  onEdit: (step: WagonStep, note?: boolean) => void;
  focusNote: boolean;
}) {
  const { t } = useI18n();
  const [contactFocused, setContactFocused] = useState(false);
  const totals = <TotalsPills figures={figures} />;

  switch (step) {
    case 'number':
      return (
        <BigInput
          value={fields.name}
          onChangeText={(text) => set({ name: formatWagonNumber(text) })}
          placeholder={t.wagonForm.numberMask}
          keyboardType="number-pad"
          maxLength={WAGON_NUMBER_MAX_INPUT}
          accessibilityLabel={t.wagonForm.numberPlaceholder}
          onSubmit={onSubmit}
        />
      );
    case 'buyPrice':
    case 'sellPrice':
    case 'buyVolume':
    case 'sellVolume': {
      const key = AMOUNT_FIELD[step];
      const isPrice = step === 'buyPrice' || step === 'sellPrice';
      return (
        <View style={{ gap: 18 }}>
          <BigInput
            value={fields[key]}
            onChangeText={(text) => set({ [key]: text })}
            placeholder="0"
            unit={isPrice ? t.wagonForm.priceUnit(CURRENCY_SYMBOL) : t.wagonForm.volumeUnit}
            keyboardType="decimal-pad"
            accessibilityLabel={t.wagonForm.steps[step].title}
            onSubmit={onSubmit}
          />
          {totals}
        </View>
      );
    }
    case 'seller':
    case 'buyer': {
      const key = step === 'seller' ? 'boughtFrom' : 'soldTo';
      return (
        <View style={{ gap: 18 }}>
          {totals}
          <View style={{ gap: 8 }}>
            <LabeledInput
              label={
                step === 'seller'
                  ? t.wagonForm.boughtFromPlaceholder
                  : t.wagonForm.soldToPlaceholder
              }
              value={fields[key]}
              onChangeText={(text) => set({ [key]: text })}
              placeholder={t.wagonForm.namePlaceholder}
              autoFocus
              onFocus={() => setContactFocused(true)}
              onBlur={() => setTimeout(() => setContactFocused(false), 150)}
              onSubmit={onSubmit}
            />
            <ContactSuggestions
              query={fields[key]}
              visible={contactFocused}
              onPick={(name) => {
                set({ [key]: name });
                setContactFocused(false);
              }}
            />
          </View>
        </View>
      );
    }
    case 'extra':
      return (
        <View style={{ gap: 18 }}>
          <BigInput
            value={fields.customs}
            onChangeText={(text) => set({ customs: text })}
            placeholder="0"
            unit={CURRENCY_SYMBOL}
            keyboardType="decimal-pad"
            accessibilityLabel={t.wagonForm.customs}
            autoFocus={!focusNote}
            onSubmit={onSubmit}
          />
          {figures.customs !== null ? (
            <CashPill
              value={fields.customsThroughCash}
              onChange={(customsThroughCash) => set({ customsThroughCash })}
            />
          ) : null}
          {totals}
          <LabeledInput
            label={t.wagonForm.reviewNote}
            value={fields.description}
            onChangeText={(text) => set({ description: text })}
            placeholder={t.common.notePlaceholder}
            autoFocus={focusNote}
            onSubmit={onSubmit}
          />
        </View>
      );
    case 'review':
      return <Review fields={fields} figures={figures} onEdit={onEdit} />;
  }
}

const AMOUNT_FIELD = {
  buyPrice: 'buyPrice',
  buyVolume: 'buyVolume',
  sellPrice: 'sellPrice',
  sellVolume: 'sellVolume',
} as const;

function sideDetail(volume: number | null, price: number | null): string | undefined {
  if (volume === null || price === null) return undefined;
  return `${formatNumber(volume)} m³ × ${formatNumber(price)} ${CURRENCY_SYMBOL}`;
}

type ReviewItem = {
  label: string;
  value: string;
  detail?: string;
  step: WagonStep;
  note?: boolean;
};

function Review({
  fields,
  figures,
  onEdit,
}: {
  fields: WagonFields;
  figures: WagonFigures;
  onEdit: (step: WagonStep, note?: boolean) => void;
}) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const none = t.wagonForm.notEntered;
  const note = fields.description.trim();

  const groups: { key: string; items: ReviewItem[] }[] = [
    {
      key: 'buy',
      items: [
        {
          label: t.wagonForm.buySection,
          value: figures.buyTotal !== null ? formatMoney(figures.buyTotal) : none,
          detail: sideDetail(figures.buyVolume, figures.buyPrice),
          step: 'buyPrice',
        },
        ...(figures.hasBuySide
          ? [
              {
                label: t.wagonForm.reviewFrom,
                value: fields.boughtFrom.trim() || none,
                step: 'seller' as const,
              },
            ]
          : []),
      ],
    },
    {
      key: 'sell',
      items: [
        {
          label: t.wagonForm.sellSection,
          value: figures.sellTotal !== null ? formatMoney(figures.sellTotal) : none,
          detail: sideDetail(figures.sellVolume, figures.sellPrice),
          step: 'sellPrice',
        },
        ...(figures.hasSellSide
          ? [
              {
                label: t.wagonForm.reviewTo,
                value: fields.soldTo.trim() || none,
                step: 'buyer' as const,
              },
            ]
          : []),
      ],
    },
    {
      key: 'extra',
      items: [
        {
          label: t.wagonForm.customsSection,
          value: figures.customs !== null ? formatMoney(figures.customs) : none,
          detail:
            figures.customs !== null
              ? fields.customsThroughCash
                ? t.wagonForm.fromCash
                : t.wagonForm.notFromCash
              : undefined,
          step: 'extra',
        },
        { label: t.wagonForm.reviewNote, value: note || none, step: 'extra', note: true },
      ],
    },
  ];

  return (
    <View style={{ gap: 12 }}>
      <PressScale
        onPress={() => onEdit('number')}
        accessibilityLabel={`${t.wagonForm.reviewNumber} ${fields.name}`}
        style={styles.hero}
      >
        <Text style={[type.heroAmount, { textAlign: 'center' }]} numberOfLines={1}>
          {fields.name.trim()}
        </Text>
        <Text style={type.secondary}>{t.wagonForm.reviewNumber}</Text>
      </PressScale>

      {groups.map((group) => (
        <GlassCard key={group.key} style={styles.group}>
          {group.items.map((item, index) => (
            <View key={item.label}>
              {index === 0 ? null : <Hairline />}
              <ReviewRow item={item} muted={item.value === none} onPress={() => onEdit(item.step, item.note)} />
            </View>
          ))}
        </GlassCard>
      ))}

      <DifferenceSummary figures={figures} />
    </View>
  );
}

function ReviewRow({
  item,
  muted,
  onPress,
}: {
  item: ReviewItem;
  muted: boolean;
  onPress: () => void;
}) {
  const { colors, type } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <PressScale onPress={onPress} accessibilityLabel={`${item.label}: ${item.value}`}>
      <View style={styles.reviewRow}>
        <Text style={type.secondary}>{item.label}</Text>
        <View style={{ flex: 1, alignItems: 'flex-end' }}>
          <Text
            style={[type.rowTitle, { textAlign: 'right' }, muted && { color: colors.text.tertiary }]}
            numberOfLines={2}
          >
            {item.value}
          </Text>
          {item.detail ? <Text style={type.caption}>{item.detail}</Text> : null}
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.text.tertiary} />
      </View>
    </PressScale>
  );
}

const SHOW_CLOSE = Platform.OS === 'android';
const CLOSE_SIZE = 40;

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    titleRow: { minHeight: CLOSE_SIZE, justifyContent: 'center' },
    close: {
      position: 'absolute',
      right: 0,
      width: CLOSE_SIZE,
      height: CLOSE_SIZE,
      borderRadius: CLOSE_SIZE / 2,
      backgroundColor: colors.surface.glassStrong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    header: {
      paddingHorizontal: layout.screenPadding,
      gap: 14,
      paddingBottom: 8,
      maxWidth: 640,
      width: '100%',
      alignSelf: 'center',
    },
    content: {
      padding: layout.screenPadding,
      paddingTop: 16,
      gap: 18,
      maxWidth: 640,
      width: '100%',
      alignSelf: 'center',
    },
    track: {
      height: 3,
      borderRadius: radius.pill,
      backgroundColor: colors.surface.border,
      overflow: 'hidden',
    },
    fill: {
      height: '100%',
      borderRadius: radius.pill,
      backgroundColor: colors.text.primary,
    },
    footer: {
      flexDirection: 'row',
      gap: 10,
      paddingHorizontal: layout.screenPadding,
      paddingTop: FOOTER_GAP,
      maxWidth: 640,
      width: '100%',
      alignSelf: 'center',
    },
    deleteButton: {
      height: 52,
      borderRadius: radius.pill,
      borderWidth: layout.hairline,
      borderColor: colors.semantic.negative,
      alignItems: 'center',
      justifyContent: 'center',
    },
    backButton: {
      width: 56,
      height: 56,
      borderRadius: radius.pill,
      backgroundColor: colors.surface.glassStrong,
      alignItems: 'center',
      justifyContent: 'center',
    },
    hero: {
      alignItems: 'center',
      gap: 2,
      paddingVertical: 8,
    },
    group: {
      paddingVertical: 2,
    },
    reviewRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingHorizontal: 16,
      paddingVertical: 14,
    },
  });
