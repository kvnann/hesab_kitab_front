import { Ionicons } from '@expo/vector-icons';
import { useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Contact, ContactTotals, Transaction } from '../../api/types';
import {
  AmountText,
  Avatar,
  EmptyText,
  GlassCard,
  PrimaryButton,
  SectionHeader,
} from '../../components/ui';
import { PressScale } from '../../components/press';
import { layout, radius, spacing } from '../../theme/tokens';
import { formatAmount, formatMoney } from '../../utils/format';
import { useTheme } from '../../theme/theme';
import type { Palette } from '../../theme/palettes';
import { useI18n, type Translations } from '../../i18n';
import { createSharedStyles } from './sharedStyles';
import { TransactionList, LoadMoreFooter } from './transactions';

export const CONTACT_AVATAR = layout.avatar;

export function owingLabel(contact: Contact, t: Translations): string {
  if (contact.owesUs > 0) return t.contact.owesUs;
  if (contact.owesUs < 0) return t.contact.weOwe;
  return t.contact.settled;
}

export function ContactListRow({
  contact,
  pending,
}: {
  contact: Contact;
  pending?: ReactNode;
}) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.txRow}>
      <Avatar name={contact.name} size={CONTACT_AVATAR} />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={type.rowTitle} numberOfLines={1}>
          {contact.name}
        </Text>
        <Text style={type.rowSubtitle}>{owingLabel(contact, t)}</Text>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 2 }}>
        <AmountText value={contact.owesUs} text={formatAmount(contact.owesUs)} size={16} />
        {pending}
      </View>
    </View>
  );
}

export function ContactDetailView({
  contact,
  transactions,
  totals,
  loadingMore = false,
  hasMore = false,
  onAddOperation,
  onOpenInfo,
  pending,
  drafts,
}: {
  contact: Contact;
  transactions: Transaction[];
  totals: ContactTotals | undefined;
  loadingMore?: boolean;
  hasMore?: boolean;
  onAddOperation: () => void;
  onOpenInfo?: () => void;
  pending?: ReactNode;
  drafts?: ReactNode;
}) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const gave = totals?.gave ?? 0;
  const received = totals?.received ?? 0;

  return (
    <View style={{ gap: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <Avatar name={contact.name} size={56} />
        <View style={{ flex: 1 }}>
          <Text style={type.pageTitle} numberOfLines={1}>
            {contact.name}
          </Text>
          <Text style={type.subtitle} numberOfLines={1}>
            {owingLabel(contact, t)}
            {contact.phone ? ` · ${contact.phone}` : ''}
          </Text>
        </View>
        {onOpenInfo ? (
          <PressScale
            onPress={onOpenInfo}
            accessibilityLabel={t.contact.info}
            style={styles.infoButton}
          >
            <Ionicons
              name={contact.description ? 'information-circle' : 'information-circle-outline'}
              size={24}
              color={colors.text.primary}
            />
          </PressScale>
        ) : null}
      </View>

      <GlassCard style={styles.balanceBox}>
        <View style={{ flex: 1 }}>
          <Text style={type.secondary}>{t.contact.netBalance}</Text>
          <AmountText
            value={contact.owesUs}
            text={formatAmount(contact.owesUs)}
            size={26}
            shrink
          />
          {pending ? <View style={{ marginTop: 4 }}>{pending}</View> : null}
        </View>
        <View style={{ alignItems: 'flex-end', justifyContent: 'center' }}>
          <Text style={type.caption}>{t.common.gave}</Text>
          <Text style={[type.rowAmount, { fontSize: 15 }]}>{formatMoney(gave)}</Text>
          <Text style={[type.caption, { marginTop: 4 }]}>{t.common.received}</Text>
          <Text style={[type.rowAmount, { fontSize: 15 }]}>{formatMoney(received)}</Text>
        </View>
      </GlassCard>

      <SectionHeader title={t.contact.operationsSection} />
      {drafts}
      {transactions.length === 0 ? (
        <EmptyText text={t.contact.empty} />
      ) : (
        <TransactionList
          transactions={transactions}
          titleOf={(transaction) => contactRowTitle(transaction, t)}
          subtitleOf={(transaction) => contactRowSubtitle(transaction, t)}
          amountMode="ledger"
          groupByDay
          directionIcons
        />
      )}
      <LoadMoreFooter loading={loadingMore} hasMore={hasMore} />
      {transactions.length > 0 ? (
        <Text style={styles.hint}>{t.common.editDeleteHint}</Text>
      ) : null}

      <PrimaryButton title={`+ ${t.contact.addOperation}`} onPress={onAddOperation} />
    </View>
  );
}

function contactRowTitle(transaction: Transaction, t: Translations): string {
  if (transaction.source === 'wagon' && transaction.wagon && transaction.wagonSide) {
    return t.transaction.wagonSide[transaction.wagonSide](transaction.wagon.name);
  }
  if (transaction.description) return transaction.description;
  if (transaction.wagon) return t.transaction.wagonNumber(transaction.wagon.name);
  return t.transaction.operation;
}

function contactRowSubtitle(transaction: Transaction, t: Translations): string | null {
  if (transaction.source === 'wagon') return null;
  return transaction.description && transaction.wagon
    ? t.transaction.wagonNumber(transaction.wagon.name)
    : null;
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  ...createSharedStyles(colors),
  balanceBox: {
    borderRadius: radius.lg,
    padding: spacing.cardWide,
    flexDirection: 'row',
  },
  infoButton: {
    width: layout.iconButton,
    height: layout.iconButton,
    borderRadius: layout.iconButton / 2,
    backgroundColor: colors.surface.glassStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
