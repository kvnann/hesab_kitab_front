import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { AmountText, Avatar, GlassCard } from '../components/ui';
import { GroupSection, useGroupRowStyles } from '../features/components';
import { useI18n } from '../i18n';
import { useTheme } from '../theme/theme';
import { font, layout, radius, spacing } from '../theme/tokens';
import { formatAmount } from '../utils/format';
import { draftIcon, draftSummary, draftTitle } from './describe';
import type { Draft } from './drafts';
import { draftContactDelta } from './effects';
import { useContactDrafts } from './hooks';
import { showNotice } from './notice';

export function DraftBadge({ size = layout.avatar }: { size?: number }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <Pressable
      onPress={() =>
        showNotice({ icon: 'cloud-offline-outline', tone: 'warning', title: t.drafts.appliesLater })
      }
      hitSlop={6}
      accessibilityRole="button"
      accessibilityLabel={t.drafts.appliesLater}
      style={({ pressed }) => ({
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.semantic.negativeSoft,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.6 : 1,
      })}
    >
      <Ionicons name="cloud-offline" size={Math.round(size * 0.5)} color={colors.semantic.negative} />
    </Pressable>
  );
}

export function DraftRow({ draft, amount }: { draft: Draft; amount: number | null }) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const row = useGroupRowStyles();
  const failed = draft.state === 'failed';
  return (
    <Pressable
      onPress={() => router.push('/drafts')}
      accessibilityRole="button"
      accessibilityLabel={t.drafts.open}
      style={({ pressed }) => [row.row, pressed && row.pressed]}
    >
      <View style={styles.row}>
        <DraftBadge />
        <View style={{ flex: 1, marginLeft: 12 }}>
          <Text style={type.rowTitle} numberOfLines={1}>
            {draftTitle(draft, t)}
          </Text>
          <Text
            style={[type.rowSubtitle, failed && { color: colors.semantic.negative }]}
            numberOfLines={1}
          >
            {failed ? (draft.error ?? t.drafts.sectionFailed) : draftSummary(draft, t)}
          </Text>
        </View>
        {amount !== null ? (
          <AmountText value={amount} text={formatAmount(amount)} size={16} />
        ) : null}
      </View>
    </Pressable>
  );
}

export function DraftSection({
  drafts,
  amountOf,
}: {
  drafts: Draft[];
  amountOf: (draft: Draft) => number | null;
}) {
  const { t } = useI18n();
  if (drafts.length === 0) return null;
  return (
    <GroupSection title={t.drafts.sectionWaiting} trailing={String(drafts.length)}>
      {drafts.map((draft) => (
        <DraftRow key={draft.id} draft={draft} amount={amountOf(draft)} />
      ))}
    </GroupSection>
  );
}

export function PendingDelta({
  delta,
  balance,
  align = 'center',
}: {
  delta: number;
  balance: number;
  align?: 'center' | 'flex-end' | 'flex-start';
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  if (delta === 0) return null;
  return (
    <Pressable
      onPress={() =>
        showNotice({
          icon: 'cloud-offline-outline',
          tone: 'warning',
          title: t.drafts.appliesLater,
          message: t.drafts.balanceAfter(formatAmount(balance + delta, { forceSign: false })),
        })
      }
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={t.drafts.pendingChange}
      style={({ pressed }) => [
        { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: align },
        pressed && { opacity: 0.6 },
      ]}
    >
      <Text style={{ fontFamily: font.semibold, fontSize: 13, color: colors.semantic.warning }}>
        {formatAmount(delta)}
      </Text>
      <Ionicons name="information-circle-outline" size={15} color={colors.semantic.warning} />
    </Pressable>
  );
}

export function DraftWagonCard({ draft, profit }: { draft: Draft; profit: number | null }) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  return (
    <Pressable
      onPress={() => router.push('/drafts')}
      accessibilityRole="button"
      accessibilityLabel={t.drafts.open}
      style={({ pressed }) => pressed && { opacity: 0.8 }}
    >
      <GlassCard style={styles.card}>
        <View style={styles.row}>
          <DraftBadge size={34} />
          <View style={{ flex: 1, marginLeft: 12, gap: 4 }}>
            <Text style={type.rowTitle} numberOfLines={1}>
              {draftTitle(draft, t)}
            </Text>
            <Text
              style={[
                type.rowSubtitle,
                draft.state === 'failed' && { color: colors.semantic.negative },
              ]}
              numberOfLines={1}
            >
              {draft.state === 'failed'
                ? (draft.error ?? t.drafts.sectionFailed)
                : t.drafts.statusPending}
            </Text>
          </View>
          {profit !== null ? (
            <AmountText value={profit} text={formatAmount(profit)} size={17} />
          ) : null}
        </View>
      </GlassCard>
    </Pressable>
  );
}

export function DraftAvatar({ draft }: { draft: Draft }) {
  return <Avatar name={draft.id} icon={draftIcon(draft)} />;
}

const styles = StyleSheet.create({
  row: {
    minHeight: layout.listRowHeight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  card: {
    paddingHorizontal: spacing.cardWide,
    paddingVertical: spacing.cardWide - 10,
    borderRadius: radius.lg,
  },
});


export function ContactPending({
  name,
  balance,
  align = 'flex-end',
}: {
  name: string;
  balance: number;
  align?: 'center' | 'flex-end' | 'flex-start';
}) {
  const { pending } = useContactDrafts(name);
  return <PendingDelta delta={pending} balance={balance} align={align} />;
}

export function ContactDraftSection({ name }: { name: string }) {
  const { drafts } = useContactDrafts(name);
  return <DraftSection drafts={drafts} amountOf={(draft) => draftContactDelta(draft, name)} />;
}
