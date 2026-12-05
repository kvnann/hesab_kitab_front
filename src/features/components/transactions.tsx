import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SwipeableRow } from '../../components/swipeableRow';
import type { Transaction } from '../../api/types';
import { AmountText, Avatar } from '../../components/ui';
import { WAGON_AVATAR_ICON, type AvatarIcon } from '../../theme/icons';
import { formatGroupDate, formatTime, groupByDate } from '../../utils/date';
import { formatAmount } from '../../utils/format';
import { confirmAction } from '../../utils/confirm';
import { transactionSignedAmount, type AmountMode } from '../amount';
import { useDeleteTransaction, useSetAffectsCash } from '../queries';
import { useTheme } from '../../theme/theme';
import type { Palette } from '../../theme/palettes';
import { useI18n, type Translations } from '../../i18n';
import { requireOnline } from '../../offline/network';
import { createSharedStyles } from './sharedStyles';
import { GroupList, GroupSection, GroupCard, useGroupRowInset, useGroupRowPadding } from './groups';

export function transactionTitle(transaction: Transaction, t: Translations): string {
  if (transaction.source === 'wagon') {
    if (transaction.wagon && transaction.wagonSide) {
      return t.transaction.wagonSide[transaction.wagonSide](transaction.wagon.name);
    }
    return transaction.description ?? t.transaction.wagon;
  }
  return transaction.contact?.name ?? transaction.description ?? t.transaction.operation;
}

function transactionSubtitle(transaction: Transaction, t: Translations): string | null {
  const parts: string[] = [];
  if (transaction.contact && transaction.description) parts.push(transaction.description);
  if (transaction.wagon) parts.push(t.transaction.wagonNumber(transaction.wagon.name));
  return parts.length ? parts.join(' · ') : null;
}


function transactionIcon(
  transaction: Transaction,
  signed: number,
  amountMode: AmountMode,
  directionIcons: boolean,
): AvatarIcon | undefined {
  if (transaction.wagonSide === 'customs') return 'account-tie-hat';
  if (transaction.source === 'wagon' || transaction.wagon) return WAGON_AVATAR_ICON;
  if (!directionIcons || signed === 0) return directionIcons ? 'swap-horizontal' : undefined;
  const outgoing = amountMode === 'ledger' ? signed > 0 : signed < 0;
  return outgoing ? 'arrow-top-right' : 'arrow-bottom-left';
}

export function TransactionRow({
  transaction,
  title,
  subtitle,
  amountMode = 'cash',
  directionIcons = false,
}: {
  transaction: Transaction;
  title?: string;
  subtitle?: string | null;
  amountMode?: AmountMode;
  directionIcons?: boolean;
}) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const signed = transactionSignedAmount(transaction, amountMode);
  const shownTitle = title ?? transactionTitle(transaction, t);
  const description = subtitle === undefined ? transactionSubtitle(transaction, t) : subtitle;
  const time = formatTime(transaction.createdAt);
  const shownSubtitle = [time, description].filter(Boolean).join(' · ');
  return (
    <View style={styles.txRow}>
      <Avatar
        name={shownTitle}
        icon={transactionIcon(transaction, signed, amountMode, directionIcons)}
      />
      <View style={{ flex: 1, marginLeft: 12 }}>
        <Text style={type.rowTitle} numberOfLines={1}>
          {shownTitle}
        </Text>
        {shownSubtitle ? (
          <Text style={type.rowSubtitle} numberOfLines={1}>
            {shownSubtitle}
          </Text>
        ) : null}
      </View>
      {transaction.affectsCash ? (
        <Ionicons
          name="wallet"
          size={13}
          color={colors.text.tertiary}
          style={{ marginRight: 6 }}
        />
      ) : null}
      <View style={{ alignItems: 'flex-end' }}>
        <AmountText value={signed} text={formatAmount(signed)} size={16} />
        {amountMode === 'ledger' && signed !== 0 ? (
          <Text style={[type.caption, { fontSize: 11 }]}>
            {signed > 0 ? t.transaction.gaveShort : t.transaction.receivedShort}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function TransactionList({
  transactions,
  titleOf,
  subtitleOf,
  amountMode = 'cash',
  deleteLabel: deleteLabelProp,
  groupByDay = false,
  directionIcons = false,
}: {
  transactions: Transaction[];
  titleOf?: (transaction: Transaction) => string;
  subtitleOf?: (transaction: Transaction) => string | null;
  amountMode?: AmountMode;
  deleteLabel?: string;
  groupByDay?: boolean;
  directionIcons?: boolean;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const deleteLabel = deleteLabelProp ?? t.common.delete;
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const deleteTransaction = useDeleteTransaction();
  const setAffectsCash = useSetAffectsCash();

  function confirmDelete(transaction: Transaction) {
    if (!requireOnline()) return;
    const signed = transactionSignedAmount(transaction, amountMode);
    confirmAction({
      title: deleteLabel,
      message: t.transaction.deleteMessage(transactionTitle(transaction, t), formatAmount(signed)),
      confirmLabel: t.common.delete,
      cancelLabel: t.common.cancel,
      onConfirm: () => deleteTransaction.mutate(transaction.id),
    });
  }

  function toggleCash(transaction: Transaction) {
    if (!requireOnline()) return;
    if (!transaction.affectsCash) {
      setAffectsCash.mutate({ id: transaction.id, affectsCash: true });
      return;
    }
    confirmAction({
      title: t.transaction.excludeFromCash,
      message: t.transaction.excludeFromCashMessage(transactionTitle(transaction, t)),
      confirmLabel: t.transaction.exclude,
      cancelLabel: t.common.cancel,
      onConfirm: () => setAffectsCash.mutate({ id: transaction.id, affectsCash: false }),
    });
  }

  const rowInset = useGroupRowInset();
  const rowPadding = useGroupRowPadding();

  function openTransaction(transaction: Transaction) {
    if (transaction.source !== 'wagon') {
      router.push(`/new-operation?id=${transaction.id}`);
    } else if (transaction.wagon) {
      router.push(`/new-wagon?id=${transaction.wagon.id}`);
    }
  }

  function renderRow(transaction: Transaction) {
    const isWagonRow = transaction.source === 'wagon';
    const canToggleCash = !isWagonRow || transaction.wagonSide !== 'customs';
    const canDelete = !isWagonRow;

    const actions = (
      <View style={styles.swipeActions}>
        {canToggleCash ? (
          <Pressable
            style={[
              styles.swipeAction,
              {
                backgroundColor: transaction.affectsCash
                  ? colors.surface.glassStrong
                  : colors.accent.limeSoft,
              },
            ]}
            onPress={() => toggleCash(transaction)}
          >
            <Ionicons
              name={transaction.affectsCash ? 'remove-circle-outline' : 'wallet-outline'}
              size={20}
              color={transaction.affectsCash ? colors.text.primary : colors.accent.lime}
            />
            <Text
              style={[
                styles.swipeActionText,
                {
                  color: transaction.affectsCash
                    ? colors.text.primary
                    : colors.accent.lime,
                },
              ]}
            >
              {transaction.affectsCash
                ? t.transaction.excludeFromCashAction
                : transaction.type === 'expense'
                  ? t.transaction.paidFromCashAction
                  : t.transaction.receivedToCashAction}
            </Text>
          </Pressable>
        ) : null}
        {canDelete ? (
          <Pressable
            style={[styles.swipeAction, { backgroundColor: colors.semantic.negativeSoft }]}
            accessibilityLabel={deleteLabel}
            onPress={() => confirmDelete(transaction)}
          >
            <Ionicons name="trash-outline" size={20} color={colors.semantic.negative} />
            <Text style={[styles.swipeActionText, { color: colors.semantic.negative }]}>
              {deleteLabel}
            </Text>
          </Pressable>
        ) : null}
      </View>
    );

    return (
      <SwipeableRow
        key={transaction.id}
        overshootFriction={8}
        rightActions={() => actions}
      >
          <Pressable
            onPress={() => openTransaction(transaction)}
            style={({ pressed }) => [
              rowPadding,
              pressed && { backgroundColor: colors.surface.glassStrong },
            ]}
          >
            <TransactionRow
              transaction={transaction}
              title={titleOf?.(transaction)}
              subtitle={subtitleOf ? subtitleOf(transaction) : undefined}
              amountMode={amountMode}
              directionIcons={directionIcons}
            />
        </Pressable>
      </SwipeableRow>
    );
  }

  if (!groupByDay) {
    return <GroupCard inset={rowInset}>{transactions.map(renderRow)}</GroupCard>;
  }

  return (
    <GroupList>
      {groupByDate(transactions).map((group, index) => (
        <GroupSection
          key={group.date}
          title={formatGroupDate(group.date, t.dates)}
          trailing={formatAmount(dayNet(group.items, amountMode))}
          index={index}
          inset={rowInset}
        >
          {group.items.map(renderRow)}
        </GroupSection>
      ))}
    </GroupList>
  );
}

function dayNet(items: Transaction[], amountMode: AmountMode): number {
  const cents = items.reduce(
    (sum, transaction) =>
      sum + Math.round(transactionSignedAmount(transaction, amountMode) * 100),
    0,
  );
  return cents / 100;
}

export function LoadMoreFooter({
  loading,
  hasMore,
}: {
  loading: boolean;
  hasMore: boolean;
}) {
  const { colors } = useTheme();
  if (loading) {
    return (
      <View style={{ paddingVertical: 16 }}>
        <ActivityIndicator color={colors.accent.lime} />
      </View>
    );
  }
  return hasMore ? <View style={{ height: 48 }} /> : null;
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  ...createSharedStyles(colors),
});
