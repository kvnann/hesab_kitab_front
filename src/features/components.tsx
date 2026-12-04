import { Ionicons } from '@expo/vector-icons';
import {
  Children,
  ComponentProps,
  Fragment,
  isValidElement,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'expo-router';
import { ActivityIndicator, LayoutAnimation, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import type {
  Contact,
  ContactTotals,
  DaySummary,
  Transaction,
  Wagon,
  WagonLocation,
} from '../api/types';
import {
  AmountText,
  Avatar,
  EmptyText,
  GlassCard,
  LoadingView,
  PrimaryButton,
  SectionHeader,
  Segmented,
} from '../components/ui';
import { PressScale } from '../components/press';
import { font, layout, motion, radius, spacing } from '../theme/tokens';
import {
  formatDayTitle,
  formatGroupDate,
  formatShortDate,
  formatWeekdayFull,
  groupByDate,
} from '../utils/date';
import { CURRENCY_SYMBOL, formatAmount, formatMoney, formatNumber } from '../utils/format';
import { confirmAction } from '../utils/confirm';
import { searchByText } from '../utils/search';
import { transactionSignedAmount, type AmountMode } from './amount';
import {
  useContacts,
  useDayTransactions,
  useDeleteTransaction,
  useSetAffectsCash,
} from './queries';
import { useTheme } from '../theme/theme';
import type { Palette } from '../theme/palettes';
import { useI18n, type Translations } from '../i18n';
import { requireOnline } from '../offline/network';

export function ContactSuggestions({
  query,
  visible,
  onPick,
}: {
  query: string;
  visible: boolean;
  onPick: (name: string) => void;
}) {
  const { colors, type } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const contacts = useContacts();

  const suggestions = useMemo(() => {
    const exact = query.trim().toLocaleLowerCase('az');
    if (!exact) return [];
    return searchByText(contacts.data ?? [], query, (contact) => contact.name)
      .filter((contact) => contact.name.toLocaleLowerCase('az') !== exact)
      .slice(0, 5);
  }, [query, contacts.data]);

  if (!visible || suggestions.length === 0) return null;

  return (
    <View style={styles.suggestions}>
      {suggestions.map((contact) => (
        <Pressable
          key={contact.id}
          onPress={() => onPick(contact.name)}
          style={({ pressed }) => [
            styles.suggestionItem,
            pressed && { backgroundColor: colors.surface.glassStrong },
          ]}
        >
          <Text style={type.body}>{contact.name}</Text>
        </Pressable>
      ))}
    </View>
  );
}

export function StatCard({ label, value }: { label: string; value: number }) {
  const { colors, type } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <GlassCard style={styles.statCard}>
      <Text style={type.secondary} numberOfLines={1}>
        {label}
      </Text>
      <AmountText value={value} text={formatAmount(value)} size={24} shrink />
    </GlassCard>
  );
}

export function TwoStatCard({
  leftLabel,
  leftValue,
  rightLabel,
  rightValue,
}: {
  leftLabel: string;
  leftValue: number;
  rightLabel: string;
  rightValue: number;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.statRow}>
      <StatCard label={leftLabel} value={leftValue || 1} />
      <StatCard label={rightLabel} value={rightValue || -1} />
    </View>
  );
}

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
  const incomes = items.filter((tx) => tx.type === 'income').slice(0, 4);
  const expenses = items.filter((tx) => tx.type === 'expense').slice(0, 4);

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

type AvatarIcon = ComponentProps<typeof Avatar>['icon'];

function transactionIcon(
  transaction: Transaction,
  signed: number,
  amountMode: AmountMode,
  directionIcons: boolean,
): AvatarIcon {
  if (transaction.wagonSide === 'customs') return 'account-tie-hat';
  if (transaction.source === 'wagon' || transaction.wagon) return 'train-car-box';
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
  const shownSubtitle = subtitle === undefined ? transactionSubtitle(transaction, t) : subtitle;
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
      <Swipeable
        key={transaction.id}
        overshootFriction={8}
        renderRightActions={() => actions}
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
      </Swipeable>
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

export function GroupList({ children }: { children: ReactNode }) {
  return <View style={{ gap: spacing.cardGap + 10 }}>{children}</View>;
}

export function GroupSection({
  title,
  trailing,
  index = 0,
  inset,
  leading,
  children,
}: {
  title: string;
  trailing?: string;
  index?: number;
  inset?: number;
  leading?: number;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={{ gap: 8 }}>
      <View style={styles.groupHeader}>
        <Text style={styles.dateHeader} accessibilityRole="header" numberOfLines={1}>
          {title}
        </Text>
        {trailing ? <Text style={styles.groupTotal}>{trailing}</Text> : null}
      </View>
      <GroupCard index={index} inset={inset} leading={leading}>
        {children}
      </GroupCard>
    </View>
  );
}

export function GroupCard({
  children,
  index = 0,
  inset: insetProp,
  leading = layout.avatar,
}: {
  children: ReactNode;
  index?: number;
  inset?: number;
  leading?: number;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const defaultInset = useGroupRowInset();
  const inset = insetProp ?? defaultInset;
  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 6) * motion.stagger).duration(260)}
      style={styles.groupCard}
    >
      {Children.toArray(children).map((child, position) => (
        <Fragment key={isValidElement(child) && child.key !== null ? child.key : position}>
          {position > 0 ? (
            <View
              style={[
                styles.groupDivider,
                { marginLeft: inset + leading + 12, marginRight: inset },
              ]}
            />
          ) : null}
          {child}
        </Fragment>
      ))}
    </Animated.View>
  );
}

export function useGroupRowInset() {
  const { isTablet } = useTheme();
  return isTablet ? spacing.card : GROUP_ROW_INSET;
}

function useGroupRowPadding() {
  const { isTablet } = useTheme();
  return useMemo(
    () => ({
      paddingHorizontal: isTablet ? spacing.card : GROUP_ROW_INSET,
      paddingVertical: isTablet ? GROUP_ROW_TABLET_EXTRA_VERTICAL : 0,
    }),
    [isTablet],
  );
}

export function useGroupRowStyles() {
  const { colors } = useTheme();
  const padding = useGroupRowPadding();
  return useMemo(() => {
    const styles = createStyles(colors);
    return {
      row: padding,
      pressed: { backgroundColor: colors.surface.glassStrong },
      swipeActions: styles.swipeActions,
      swipeAction: styles.swipeAction,
      swipeActionText: styles.swipeActionText,
    };
  }, [colors, padding]);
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
  const filtered = filter ? items.filter((tx) => tx.type === filter) : items;

  const income = items
    .filter((tx) => tx.type === 'income')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const expense = items
    .filter((tx) => tx.type === 'expense')
    .reduce((sum, tx) => sum + tx.amount, 0);
  const net = income - expense;

  const filteredTotal = filtered.reduce(
    (sum, tx) => sum + (tx.type === 'expense' ? -tx.amount : tx.amount),
    0,
  );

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


const ROUTE: WagonLocation[] = ['russia', 'azerbaijan', 'iran'];

export function WagonRoute({
  wagon,
  onChange,
}: {
  wagon: Wagon;
  onChange?: (location: WagonLocation) => void;
}) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const reached = ROUTE.indexOf(wagon.location);

  function pick(point: WagonLocation) {
    if (!onChange || point === wagon.location) return;
    confirmAction({
      title: t.wagons.changeStatusTitle,
      message: t.wagons.changeStatusMessage(wagon.name, t.wagons.locations[point]),
      confirmLabel: t.wagons.change,
      cancelLabel: t.common.cancel,
      destructive: false,
      onConfirm: () => onChange(point),
    });
  }

  return (
    <View>
      <View style={styles.routeRow}>
        <View style={styles.routeTrack}>
          {ROUTE.slice(1).map((point, index) => (
            <Fragment key={point}>
              <View style={styles.routeTrackGap} />
              <View
                style={[
                  styles.routeTrackLeg,
                  {
                    backgroundColor:
                      index + 1 <= reached ? colors.text.primary : colors.surface.border,
                  },
                ]}
              />
            </Fragment>
          ))}
          <View style={styles.routeTrackGap} />
        </View>
        {ROUTE.map((point, index) => {
          const done = index <= reached;
          const here = index === reached;
          const reachedOn = wagon.locationDates?.[point];
          const align =
            index === 0 ? 'flex-start' : index === ROUTE.length - 1 ? 'flex-end' : 'center';
          const textAlign =
            index === 0 ? 'left' : index === ROUTE.length - 1 ? 'right' : 'center';
          return (
            <View key={point} style={[styles.routeCell, { alignItems: align }]}>
              <Pressable
                onPress={() => pick(point)}
                disabled={!onChange || here}
                accessibilityLabel={t.wagons.statusLabel(t.wagons.locations[point])}
                style={({ pressed }) => [
                  styles.routePoint,
                  { alignItems: align },
                  pressed && { opacity: 0.6 },
                ]}
              >
                <View style={styles.routeDotWrap}>
                  <View
                    style={[
                      styles.routeDot,
                      done && styles.routeDotDone,
                      here && styles.routeDotHere,
                    ]}
                  >
                    {done && !here ? (
                      <Ionicons name="checkmark" size={12} color={colors.bg.base} />
                    ) : null}
                  </View>
                </View>
                <Text
                  style={[
                    type.rowSubtitle,
                    { marginTop: 8, textAlign },
                    here && { color: colors.text.primary, fontFamily: font.semibold },
                  ]}
                  numberOfLines={1}
                >
                  {t.wagons.locations[point]}
                </Text>
                <Text style={[styles.routeDate, { textAlign }]} numberOfLines={1}>
                  {reachedOn ? formatShortDate(reachedOn, t.dates) : ' '}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}

function WagonSummary({
  wagon,
  large = false,
  trailing,
  badge,
}: {
  wagon: Wagon;
  large?: boolean;
  trailing?: ReactNode;
  badge?: ReactNode;
}) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const reachedOn = wagon.locationDates?.[wagon.location];
  return (
    <View style={styles.wagonHeader}>
      <View style={{ flex: 1, gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {badge}
          <Text style={[type.rowTitle, large && { fontSize: 22 }, { flexShrink: 1 }]} numberOfLines={1}>
            <Text style={{ color: colors.text.secondary }}>
              {t.transaction.wagonNumberPrefix}{' '}
            </Text>
            {wagon.name}
          </Text>
        </View>
        <View style={styles.wagonLocation}>
          <View style={styles.wagonLocationDot} />
          <Text style={type.rowSubtitle} numberOfLines={1}>
            {t.wagons.locations[wagon.location]}
            {reachedOn ? ` · ${formatShortDate(reachedOn, t.dates)}` : ''}
          </Text>
        </View>
      </View>
      <View style={{ alignItems: 'flex-end', gap: 6 }}>
        {wagon.difference === null ? (
          <Text style={type.secondary}>—</Text>
        ) : (
          <AmountText
            value={wagon.difference}
            text={formatAmount(wagon.difference)}
            size={large ? 22 : 17}
          />
        )}
        {trailing}
      </View>
    </View>
  );
}

function WagonDetails({
  wagon,
  onEdit,
  onChangeLocation,
}: {
  wagon: Wagon;
  onEdit?: () => void;
  onChangeLocation?: (location: WagonLocation) => void;
}) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [side, setSide] = useState<'buy' | 'sell'>('buy');

  const isBuy = side === 'buy';
  const hasSide = isBuy
    ? wagon.buyVolume !== null && wagon.buyPrice !== null
    : wagon.sellVolume !== null && wagon.sellPrice !== null;
  const contact = isBuy ? wagon.boughtFrom?.name : wagon.soldTo?.name;
  const volume = isBuy ? wagon.buyVolume : wagon.sellVolume;
  const price = isBuy ? wagon.buyPrice : wagon.sellPrice;
  const total = isBuy ? wagon.buyTotal : wagon.sellTotal;
  const customs = wagon.customsExpense ?? 0;

  const details = (
    <View>
      {hasSide ? (
        <>
          <DetailRow label={t.wagons.contact} value={contact ?? t.wagons.unknown} />
          <DetailRow label={t.wagons.volume} value={`${formatNumber(volume ?? 0)} m³`} />
          <DetailRow
            label={t.wagons.price}
            value={`${formatNumber(price ?? 0)} ${CURRENCY_SYMBOL}/m³`}
          />
          <View style={styles.detailDivider} />
          <DetailRow
            label={t.wagons.total}
            value={total !== null ? formatMoney(total) : '—'}
            strong
          />
        </>
      ) : (
        <Text style={[type.secondary, { textAlign: 'center', paddingVertical: 12 }]}>
          {t.wagons.noSideData}
        </Text>
      )}
      <View style={styles.detailDivider} />
      <DetailRow
        label={t.wagons.customs}
        value={`${formatMoney(customs)}${customs && wagon.customsThroughCash ? ` · ${t.wagons.fromCash}` : ''}`}
      />
    </View>
  );

  return (
    <View style={{ gap: 16 }}>
      <Segmented
        variant="subtle"
        value={side}
        onChange={setSide}
        options={[
          { value: 'buy', label: t.wagons.buySide },
          { value: 'sell', label: t.wagons.sellSide },
        ]}
      />
      {onEdit ? (
        <PressScale onPress={onEdit} accessibilityLabel={t.wagons.editLabel(wagon.name)}>
          {details}
        </PressScale>
      ) : (
        details
      )}
      <WagonRoute wagon={wagon} onChange={onChangeLocation} />
    </View>
  );
}

export function WagonCard({
  wagon,
  onPress,
  onChangeLocation,
  onSelect,
  selected = false,
  badge,
}: {
  wagon: Wagon;
  onPress?: () => void;
  onChangeLocation?: (location: WagonLocation) => void;
  onSelect?: () => void;
  selected?: boolean;
  badge?: ReactNode;
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [expanded, setExpanded] = useState(false);

  if (onSelect) {
    return (
      <Pressable
        onPress={onSelect}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        accessibilityLabel={wagon.name}
      >
        {({ pressed }) => (
          <GlassCard
            style={[
              styles.wagonCard,
              selected && { backgroundColor: colors.accent.limeSoft },
              pressed && { opacity: 0.8 },
            ]}
          >
            <WagonSummary wagon={wagon} badge={badge} />
          </GlassCard>
        )}
      </Pressable>
    );
  }

  function toggle() {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpanded((value) => !value);
  }

  return (
    <GlassCard style={styles.wagonCard}>
      <Pressable
        onPress={toggle}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={wagon.name}
        style={({ pressed }) => pressed && { opacity: 0.7 }}
      >
        <WagonSummary
          wagon={wagon}
          badge={badge}
          trailing={
            <Ionicons
              name={expanded ? 'chevron-up' : 'chevron-down'}
              size={16}
              color={colors.text.tertiary}
            />
          }
        />
      </Pressable>

      {expanded ? (
        <View style={{ paddingTop: 20 }}>
          <WagonDetails wagon={wagon} onEdit={onPress} onChangeLocation={onChangeLocation} />
        </View>
      ) : null}
    </GlassCard>
  );
}

export function WagonDetailPanel({
  wagon,
  onEdit,
  onChangeLocation,
  badge,
}: {
  wagon: Wagon;
  onEdit: () => void;
  onChangeLocation: (location: WagonLocation) => void;
  badge?: ReactNode;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={{ gap: spacing.cardGap }}>
      <GlassCard style={[styles.wagonCard, { gap: 24 }]}>
        <WagonSummary wagon={wagon} large badge={badge} />
        <WagonDetails
          key={wagon.id}
          wagon={wagon}
          onEdit={onEdit}
          onChangeLocation={onChangeLocation}
        />
      </GlassCard>
      <PrimaryButton title={t.wagons.editWagon} onPress={onEdit} />
      <Text style={styles.hint}>{t.wagons.detailHint}</Text>
    </View>
  );
}

export function DetailRow({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  const { colors, type } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.detailRow}>
      <Text style={type.rowSubtitle}>{label}</Text>
      <Text
        style={[strong ? type.rowAmount : type.rowTitle, styles.detailValue]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
}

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

export function daySubtitle(date: string, count: number, t: Translations): string {
  return `${formatWeekdayFull(date, t.dates)} · ${t.common.operationCount(count)}`;
}

const GROUP_ROW_INSET = 10;
const GROUP_ROW_TABLET_EXTRA_VERTICAL = 6;
export const CONTACT_AVATAR = layout.avatar;
const ROUTE_DOT = 26;

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  statRow: { flexDirection: 'row', gap: spacing.cardGap },
  statCard: {
    flex: 1,
    borderRadius: radius.lg,
    padding: spacing.card,
    gap: 6,
  },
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
  groupCard: {
    backgroundColor: colors.surface.glass,
    borderRadius: radius.md,
    borderWidth: layout.hairline,
    borderColor: colors.surface.border,
    overflow: 'hidden',
  },
  groupDivider: {
    height: layout.hairline,
    backgroundColor: colors.surface.border,
  },

  groupHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 4,
  },
  groupTotal: {
    fontSize: 13,
    fontFamily: font.semibold,
    color: colors.text.tertiary,
    fontVariant: ['tabular-nums'],
  },
  txRow: {
    minHeight: layout.listRowHeight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  swipeActions: { flexDirection: 'row' },
  swipeAction: {
    width: 88,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 4,
  },
  swipeActionText: {
    fontFamily: font.semibold,
    fontSize: 11,
    textAlign: 'center',
  },
  wagonCard: {
    padding: spacing.cardWide,
    borderRadius: radius.lg,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 8,
  },
  detailValue: { flexShrink: 1, textAlign: 'right' },
  detailDivider: {
    height: layout.hairline,
    backgroundColor: colors.surface.border,
    marginVertical: 6,
  },
  wagonHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  wagonLocation: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  wagonLocationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.semantic.positive,
  },
  routeRow: { flexDirection: 'row', alignItems: 'flex-start' },
  routeCell: { flex: 1 },
  routeTrack: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: ROUTE_DOT / 2 - 1.5,
    height: 3,
    flexDirection: 'row',
  },
  routeTrackGap: { width: ROUTE_DOT },
  routeTrackLeg: { flex: 1, height: 3 },
  routePoint: { paddingVertical: 0 },
  routeDotWrap: {
    width: ROUTE_DOT,
    height: ROUTE_DOT,
    alignItems: 'center',
    justifyContent: 'center',
  },
  routeDate: {
    fontSize: 11,
    fontFamily: font.regular,
    color: colors.text.tertiary,
    marginTop: 2,
    textAlign: 'center',
  },
  routeDot: {
    width: ROUTE_DOT,
    height: ROUTE_DOT,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.text.tertiary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  routeDotDone: {
    backgroundColor: colors.text.primary,
    borderColor: colors.text.primary,
  },
  routeDotHere: {
    backgroundColor: colors.text.primary,
    borderColor: colors.text.primary,
  },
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
  dateHeader: {
    flexShrink: 1,
    fontSize: 15,
    fontFamily: font.semibold,
    color: colors.text.primary,
  },
  hint: {
    fontSize: 12,
    fontFamily: font.regular,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
  suggestions: {
    borderRadius: radius.md,
    backgroundColor: colors.surface.glassStrong,
    borderWidth: layout.hairline,
    borderColor: colors.surface.border,
    marginBottom: 10,
    overflow: 'hidden',
  },
  suggestionItem: { paddingHorizontal: 16, paddingVertical: 14 },
});
