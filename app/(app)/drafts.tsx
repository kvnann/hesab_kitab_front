import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { LayoutAnimation, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScreenBackground } from '../../src/components/screen';
import {
  AmountText,
  Avatar,
  BackButton,
  EmptyText,
  GlassCard,
  PrimaryButton,
  SecondaryButton,
  SectionHeader,
} from '../../src/components/ui';
import { DetailRow } from '../../src/features/components';
import { useI18n } from '../../src/i18n';
import {
  draftAmount,
  draftDetails,
  draftIcon,
  draftSummary,
  draftTitle,
  formatTime,
} from '../../src/offline/describe';
import {
  clearUploaded,
  removeDraft,
  retryDraft,
  syncDrafts,
  useDraftsStore,
  useMyDrafts,
  useMyUploaded,
  type Draft,
} from '../../src/offline/drafts';
import { isCashOnly } from '../../src/offline/effects';
import { useNetworkStore } from '../../src/offline/network';
import type { Palette } from '../../src/theme/palettes';
import { useTheme } from '../../src/theme/theme';
import { layout, radius, spacing } from '../../src/theme/tokens';
import { confirmAction } from '../../src/utils/confirm';
import { formatAmount } from '../../src/utils/format';

type CardStatus = 'pending' | 'failed' | 'uploaded';

function editRoute(draft: Draft): string | null {
  if (draft.kind === 'transaction') {
    return isCashOnly(draft.body)
      ? `/cash-entry?draftId=${draft.id}`
      : `/new-operation?draftId=${draft.id}`;
  }
  if (draft.kind === 'wagon') return `/new-wagon?draftId=${draft.id}`;
  return null;
}

function DraftCard({
  draft,
  status,
  uploadedAt,
}: {
  draft: Draft;
  status: CardStatus;
  uploadedAt?: string;
}) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [expanded, setExpanded] = useState(status === 'failed');
  const amount = draftAmount(draft);
  const route = editRoute(draft);

  function toggle() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((value) => !value);
  }

  function confirmRemove() {
    confirmAction({
      title: t.drafts.deleteTitle,
      message: t.drafts.deleteMessage,
      confirmLabel: t.common.delete,
      cancelLabel: t.common.cancel,
      onConfirm: () => removeDraft(draft.id),
    });
  }

  const statusText =
    status === 'failed'
      ? (draft.error ?? t.drafts.sectionFailed)
      : status === 'uploaded' && uploadedAt
        ? t.drafts.statusUploaded(formatTime(uploadedAt))
        : t.drafts.statusPending;

  return (
    <GlassCard style={styles.card}>
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={draftTitle(draft, t)}
        style={({ pressed }) => [styles.header, pressed && { opacity: 0.7 }]}
      >
        <Avatar name={draft.id} icon={draftIcon(draft)} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={type.rowTitle} numberOfLines={1}>
            {draftTitle(draft, t)}
          </Text>
          <Text style={type.rowSubtitle} numberOfLines={1}>
            {draftSummary(draft, t)}
          </Text>
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          {amount !== null ? (
            <AmountText value={amount} text={formatAmount(amount)} size={16} />
          ) : null}
          <Ionicons
            name={expanded ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={colors.text.tertiary}
          />
        </View>
      </Pressable>

      <View style={styles.statusRow}>
        <Ionicons
          name={
            status === 'failed'
              ? 'alert-circle'
              : status === 'uploaded'
                ? 'checkmark-circle'
                : 'cloud-offline'
          }
          size={15}
          color={
            status === 'failed'
              ? colors.semantic.negative
              : status === 'uploaded'
                ? colors.semantic.positive
                : colors.semantic.warning
          }
        />
        <Text
          style={[
            type.rowSubtitle,
            { flex: 1 },
            status === 'failed' && { color: colors.semantic.negative },
          ]}
        >
          {statusText}
        </Text>
      </View>

      {expanded ? (
        <View style={{ marginTop: 12 }}>
          {draftDetails(draft, t).map(([label, value]) => (
            <DetailRow key={label} label={label} value={value} />
          ))}
          {status !== 'uploaded' ? (
            <View style={styles.actions}>
              {route ? (
                <View style={{ flex: 1 }}>
                  <SecondaryButton title={t.drafts.edit} onPress={() => router.push(route)} />
                </View>
              ) : null}
              {status === 'failed' ? (
                <View style={{ flex: 1 }}>
                  <SecondaryButton title={t.drafts.retry} onPress={() => retryDraft(draft.id)} />
                </View>
              ) : null}
              <Pressable
                onPress={confirmRemove}
                accessibilityRole="button"
                accessibilityLabel={t.drafts.deleteTitle}
                style={({ pressed }) => [styles.deleteButton, pressed && { opacity: 0.6 }]}
              >
                <Ionicons name="trash-outline" size={18} color={colors.semantic.negative} />
              </Pressable>
            </View>
          ) : null}
        </View>
      ) : null}
    </GlassCard>
  );
}

export default function DraftsScreen() {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const mine = useMyDrafts();
  const uploaded = useMyUploaded();
  const online = useNetworkStore((state) => state.online);
  const syncing = useDraftsStore((state) => state.syncing);
  const failed = mine.filter((draft) => draft.state === 'failed');
  const pending = mine.filter((draft) => draft.state === 'pending');
  const nothing = mine.length === 0 && uploaded.length === 0;

  return (
    <ScreenBackground>
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            padding: layout.screenPadding,
            paddingTop: 8,
            paddingBottom: insets.bottom + 32,
            gap: spacing.cardGap,
            maxWidth: 640,
            width: '100%',
            alignSelf: 'center',
          }}
        >
          <BackButton />
          <View style={{ marginBottom: 4 }}>
            <Text style={type.screenTitle}>{t.drafts.title}</Text>
            <Text style={[type.body, { color: colors.text.secondary, marginTop: 4 }]}>
              {t.drafts.subtitle}
            </Text>
          </View>

          {nothing ? <EmptyText text={t.drafts.empty} /> : null}

          {failed.length > 0 ? (
            <>
              <SectionHeader title={t.drafts.sectionFailed} trailing={String(failed.length)} />
              {failed.map((draft) => (
                <DraftCard key={draft.id} draft={draft} status="failed" />
              ))}
            </>
          ) : null}

          {pending.length > 0 ? (
            <>
              <SectionHeader title={t.drafts.sectionWaiting} trailing={String(pending.length)} />
              {pending.map((draft) => (
                <DraftCard key={draft.id} draft={draft} status="pending" />
              ))}
              {online ? (
                <PrimaryButton
                  title={syncing ? t.drafts.uploading : t.drafts.uploadNow}
                  disabled={syncing}
                  onPress={() => void syncDrafts()}
                />
              ) : null}
            </>
          ) : null}

          {uploaded.length > 0 ? (
            <>
              <SectionHeader
                title={t.drafts.sectionUploaded}
                trailing={String(uploaded.length)}
              />
              {uploaded.map((draft) => (
                <DraftCard
                  key={draft.id}
                  draft={draft}
                  status="uploaded"
                  uploadedAt={draft.uploadedAt}
                />
              ))}
              <SecondaryButton title={t.drafts.clearUploaded} onPress={clearUploaded} />
            </>
          ) : null}
        </ScrollView>
      </View>
    </ScreenBackground>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    card: {
      padding: spacing.card,
      borderRadius: radius.lg,
    },
    header: { flexDirection: 'row', alignItems: 'center', gap: 12 },
    statusRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      marginTop: 10,
    },
    actions: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
    deleteButton: {
      width: 44,
      height: 44,
      borderRadius: 22,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.semantic.negativeSoft,
    },
  });
