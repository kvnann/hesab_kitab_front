import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { DaySummary, Transaction } from '../../api/types';
import { AmountText, EmptyText, GlassCard, LoadingView, Segmented } from '../../components/ui';
import { PressScale } from '../../components/press';
import { layout, radius, spacing } from '../../theme/tokens';
import { formatDayTitle, formatWeekdayFull } from '../../utils/date';
import { formatAmount } from '../../utils/format';
import { transactionSignedAmount } from '../amount';
import { useDayTransactions } from '../queries';
import { useTheme } from '../../theme/theme';
import type { Palette } from '../../theme/palettes';
import { useI18n, type Translations } from '../../i18n';
import { createSharedStyles } from './sharedStyles';
import { transactionTitle, TransactionList } from './transactions';

export function DayRow({ day, onPress }: { day: DaySummary; onPress: () => void }) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <PressScale onPress={onPress}>
      <GlassCard style={styles.dayRow}>
        <Text style={type.rowTitle}>{formatDayTitle(day.date, t.dates)}</Text>
        <AmountText value={day.net} text={formatAmount(day.net)} size={16} />
      </GlassCard>
    </PressScale>
  );
}

export function ExpandedDayCard({ day, onPress }: { day: DaySummary; onPress: () => void }) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const transactions = useDayTransactions(day.date);
  const items = transactions.data?.items ?? [];
  const incomes = items.filter((tx) => cashOf(tx) > 0).slice(0, 4);
  const expenses = items.filter((tx) => cashOf(tx) < 0).slice(0, 4);

  return (
    <PressScale onPress={onPress}>
      <GlassCard style={{ padding: spacing.cardWide, borderRadius: radius.lg }}>
        <View style={styles.rowBetween}>
          <Text style={type.rowTitle}>{formatDayTitle(day.date, t.dates)}</Text>
          <AmountText value={day.net} text={formatAmount(day.net)} size={16} />
        </View>
        {items.length > 0 ? (
          <View style={{ flexDirection: 'row', marginTop: 16, gap: 12 }}>
            <View style={{ flex: 1 }}>
              {incomes.map((tx) => (
                <MiniTxRow key={tx.id} transaction={tx} />
              ))}
            </View>
            <View style={{ flex: 1 }}>
              {expenses.map((tx) => (
                <MiniTxRow key={tx.id} transaction={tx} />
              ))}
            </View>
          </View>
        ) : null}
      </GlassCard>
    </PressScale>
  );
}

function MiniTxRow({ transaction }: { transaction: Transaction }) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const signed = transactionSignedAmount(transaction);
  return (
    <View style={[styles.rowBetween, { paddingVertical: 6, gap: 8 }]}>
      <Text style={[type.rowSubtitle, { flex: 1 }]} numberOfLines={1}>
        {transactionTitle(transaction, t)}
      </Text>
      <AmountText value={signed} text={formatAmount(signed)} size={13} />
    </View>
  );
}

function cashOf(tx: Transaction): number {
  return tx.cashAppliedAmount ?? 0;
}

function sumCash(items: Transaction[]): number {
  return Math.round(items.reduce((sum, tx) => sum + cashOf(tx) * 100, 0)) / 100;
}

export function DayDetailView({
  date,
  footer,
}: {
  date: string;
  footer?: React.ReactNode;
}) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [filter, setFilter] = useState<'income' | 'expense' | null>(null);
  const all = useDayTransactions(date);
  const items = all.data?.items ?? [];
  const filtered =
    filter === 'income'
      ? items.filter((tx) => cashOf(tx) > 0)
      : filter === 'expense'
        ? items.filter((tx) => cashOf(tx) < 0)
        : items;

  const income = sumCash(items.filter((tx) => cashOf(tx) > 0));
  const expense = -sumCash(items.filter((tx) => cashOf(tx) < 0));
  const net = income - expense;
  const filteredTotal = sumCash(filtered);

  return (
    <View style={{ gap: 16 }}>
      <GlassCard style={styles.dayStatCard}>
        <View>
          <Text style={type.secondary}>{t.day.net}</Text>
          <AmountText value={net} text={formatAmount(net)} size={30} shrink />
        </View>
        <View style={{ alignItems: 'flex-end', justifyContent: 'center' }}>
          <Text style={type.caption}>{t.common.received}</Text>
          <AmountText value={income || 1} text={formatAmount(income)} size={15} />
          <Text style={[type.caption, { marginTop: 4 }]}>{t.common.gave}</Text>
          <AmountText value={-expense || -1} text={formatAmount(-expense)} size={15} />
        </View>
      </GlassCard>

      <Segmented
        options={[
          { value: 'income' as const, label: t.common.received },
          { value: 'expense' as const, label: t.common.gave },
        ]}
        value={filter}
        onChange={(next) => setFilter((prev) => (prev === next ? null : next))}
      />

      <View style={styles.rowBetween}>
        <Text style={type.secondary}>
          {filter === 'income'
            ? t.day.incomeCount(filtered.length)
            : filter === 'expense'
              ? t.day.expenseCount(filtered.length)
              : t.common.operationCount(filtered.length)}
        </Text>
        <Text style={type.secondary}>{t.day.total(formatAmount(filteredTotal))}</Text>
      </View>

      {all.isLoading ? (
        <LoadingView />
      ) : filtered.length === 0 ? (
        <EmptyText text={t.day.empty} />
      ) : (
        <TransactionList transactions={filtered} />
      )}
      {filtered.length > 0 ? (
        <Text style={styles.hint}>{t.common.editDeleteHint}</Text>
      ) : null}
      {footer}
    </View>
  );
}

export function daySubtitle(date: string, count: number, t: Translations): string {
  return `${formatWeekdayFull(date, t.dates)} · ${t.common.operationCount(count)}`;
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  ...createSharedStyles(colors),
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayRow: {
    height: layout.dayRowHeight,
    paddingHorizontal: spacing.cardWide,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayStatCard: {
    padding: spacing.cardWide,
    borderRadius: radius.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
});
