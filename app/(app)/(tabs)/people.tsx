import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScrollGradient } from '../../../src/components/scrollGradient';
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Contact } from '../../../src/api/types';
import {
  EmptyText,
  IconButton,
  LoadingView,
  PageHeader,
  SearchInput,
  SectionHeader,
} from '../../../src/components/ui';
import {
  CONTACT_AVATAR,
  ContactDetailView,
  ContactListRow,
  GroupCard,
  GroupList,
  GroupSection,
  StatCard,
  useGroupRowStyles,
} from '../../../src/features/components';
import {
  useContactTotals,
  useContactTransactions,
  useContacts,
  useContactsSummary,
  useCreateTransaction,
  useDeleteContact,
} from '../../../src/features/queries';
import { useIsTablet } from '../../../src/hooks/useIsTablet';
import { font, layout, spacing } from '../../../src/theme/tokens';
import { useLoadMoreOnScroll } from '../../../src/features/loadMore';
import { usePullToRefresh } from '../../../src/features/refresh';
import { groupByInitial, searchByText } from '../../../src/utils/search';
import { confirmAction } from '../../../src/utils/confirm';
import { todayIso } from '../../../src/utils/date';
import { formatAmount } from '../../../src/utils/format';
import { useTheme } from '../../../src/theme/theme';
import type { Palette } from '../../../src/theme/palettes';
import { useI18n } from '../../../src/i18n';
import { ContactDraftSection, ContactPending } from '../../../src/offline/components';
import { requireOnline } from '../../../src/offline/network';

function useContactActions() {
  const { t } = useI18n();
  const createTransaction = useCreateTransaction();
  const deleteContact = useDeleteContact();

  function zero(contact: Contact) {
    if (contact.owesUs === 0 || !requireOnline()) return;
    confirmAction({
      title: t.people.resetTitle,
      message: t.people.resetMessage(contact.name, formatAmount(contact.owesUs)),
      confirmLabel: t.people.reset,
      cancelLabel: t.common.cancel,
      onConfirm: () =>
        createTransaction.mutate({
          type: contact.owesUs > 0 ? 'income' : 'expense',
          amount: Math.abs(contact.owesUs),
          date: todayIso(),
          contactId: contact.id,
          description: t.people.resetDescription,
          affectsBalance: true,
        }),
    });
  }

  function remove(contact: Contact) {
    if (!requireOnline()) return;
    confirmAction({
      title: t.people.deleteTitle,
      message: t.people.deleteMessage,
      confirmLabel: t.common.delete,
      cancelLabel: t.common.cancel,
      onConfirm: () => deleteContact.mutate(contact.id),
    });
  }

  return { zero, remove };
}

function SwipeableContactRow({
  contact,
  selected = false,
  onPress,
  onZero,
  onDelete,
}: {
  contact: Contact;
  selected?: boolean;
  onPress?: () => void;
  onZero: (contact: Contact) => void;
  onDelete: (contact: Contact) => void;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const row = useGroupRowStyles();
  const settled = contact.owesUs === 0;
  return (
    <Swipeable
      overshootFriction={8}
      renderRightActions={() => (
        <View style={row.swipeActions}>
          {settled ? (
            <Pressable
              style={[row.swipeAction, { backgroundColor: colors.semantic.negativeSoft }]}
              accessibilityLabel={t.people.deleteTitle}
              onPress={() => onDelete(contact)}
            >
              <Ionicons name="trash-outline" size={20} color={colors.semantic.negative} />
              <Text style={[row.swipeActionText, { color: colors.semantic.negative }]}>
                {t.common.delete}
              </Text>
            </Pressable>
          ) : (
            <Pressable
              style={[row.swipeAction, { backgroundColor: colors.surface.glassStrong }]}
              accessibilityLabel={t.people.resetTitle}
              onPress={() => onZero(contact)}
            >
              <Ionicons name="refresh-outline" size={20} color={colors.text.primary} />
              <Text style={[row.swipeActionText, { color: colors.text.primary }]}>
                {t.people.reset}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    >
      <Pressable
        onPress={onPress}
        accessibilityState={{ selected }}
        style={({ pressed }) => [
          row.row,
          selected && { backgroundColor: colors.accent.limeSoft },
          pressed && row.pressed,
        ]}
      >
        <ContactListRow
          contact={contact}
          pending={<ContactPending name={contact.name} balance={contact.owesUs} />}
        />
      </Pressable>
    </Swipeable>
  );
}

function ContactGroups({
  contacts,
  searching,
  selectedId = null,
  onPress,
  onZero,
  onDelete,
}: {
  contacts: Contact[];
  searching: boolean;
  selectedId?: string | null;
  onPress: (contact: Contact) => void;
  onZero: (contact: Contact) => void;
  onDelete: (contact: Contact) => void;
}) {
  function renderRow(contact: Contact) {
    return (
      <SwipeableContactRow
        key={contact.id}
        contact={contact}
        selected={contact.id === selectedId}
        onPress={() => onPress(contact)}
        onZero={onZero}
        onDelete={onDelete}
      />
    );
  }

  if (searching) return <GroupCard leading={CONTACT_AVATAR}>{contacts.map(renderRow)}</GroupCard>;

  return (
    <GroupList>
      {groupByInitial(contacts, (contact) => contact.name).map((group, index) => (
        <GroupSection
          key={group.letter}
          title={group.letter}
          index={index}
          leading={CONTACT_AVATAR}
        >
          {group.items.map(renderRow)}
        </GroupSection>
      ))}
    </GroupList>
  );
}

export default function PeopleScreen() {
  const isTablet = useIsTablet();
  return isTablet ? <PeopleTablet /> : <PeoplePhone />;
}

function usePeopleData() {
  const contacts = useContacts();
  const summary = useContactsSummary();
  const [query, setQuery] = useState('');

  const sorted = useMemo(
    () =>
      [...(contacts.data ?? [])].sort((a, b) =>
        a.name.localeCompare(b.name, 'az', { sensitivity: 'base' }),
      ),
    [contacts.data],
  );

  const list = searchByText(sorted, query, (contact) => contact.name);

  return { contacts, summary, list, total: sorted.length, query, setQuery };
}

function PeoplePhone() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { contacts, summary, list, total, query, setQuery } = usePeopleData();
  const actions = useContactActions();
  const refresh = usePullToRefresh();
  const [gradientEnd, setGradientEnd] = useState(0);
  const [scrollY] = useState(() => new Animated.Value(0));
  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
    useNativeDriver: true,
  });

  return (
    <View style={{ flex: 1 }}>
      <ScrollGradient scrollY={scrollY} height={gradientEnd > 0 ? insets.top + gradientEnd : 0} />
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <Animated.ScrollView
          style={{ flex: 1 }}
          {...refresh}
          onScroll={onScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <PageHeader
            title={t.nav.people}
            subtitle={t.people.subtitle(formatAmount(summary.data?.net ?? 0))}
            right={
              <IconButton
                icon="add"
                accessibilityLabel={t.operation.newTitle}
                onPress={() => router.push('/new-operation')}
              />
            }
          />

          <View style={styles.statRow}>
            <StatCard label={t.people.receivable} value={summary.data?.receivable ?? 0} />
            <StatCard label={t.people.payable} value={summary.data?.payable ?? 0} />
          </View>

          <View
            onLayout={(event) => {
              const { y, height } = event.nativeEvent.layout;
              setGradientEnd(Math.round(y + height + CONTENT_GAP / 2));
            }}
          >
            <SearchInput
              value={query}
              onChangeText={setQuery}
              placeholder={t.people.searchPlaceholder}
            />
          </View>

          <SectionHeader
            title={query.trim() ? t.people.results : t.people.balances}
            trailing={
              query.trim() ? t.common.resultCount(list.length) : t.people.count(total)
            }
          />

          {contacts.isLoading ? (
            <LoadingView />
          ) : list.length === 0 ? (
            <EmptyText
              text={
                query.trim()
                  ? t.people.noResults
                  : t.people.empty
              }
            />
          ) : (
            <ContactGroups
              contacts={list}
              searching={query.trim().length > 0}
              onPress={(contact) => router.push(`/contact/${contact.id}`)}
              onZero={actions.zero}
              onDelete={actions.remove}
            />
          )}

          <Text style={styles.hint}>
            {t.people.swipeHint}
          </Text>
        </Animated.ScrollView>
      </View>
    </View>
  );
}

function PeopleTablet() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { contacts, summary, list, query, setQuery } = usePeopleData();
  const actions = useContactActions();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = list.find((c) => c.id === selectedId) ?? list[0] ?? null;
  const transactions = useContactTransactions(selected?.id ?? null);
  const totals = useContactTotals(selected?.id ?? null);
  const refresh = usePullToRefresh();
  const loadMore = useLoadMoreOnScroll(transactions);
  const [gradientEnd, setGradientEnd] = useState(0);
  const [fixedOffset] = useState(() => new Animated.Value(0));

  return (
    <View style={{ flex: 1 }}>
      <ScrollGradient scrollY={fixedOffset} height={gradientEnd} />
      <View style={{ flex: 1, paddingTop: insets.top + 20, paddingHorizontal: layout.tabletScreenPadding }}>
        <PageHeader
          title={t.nav.people}
          subtitle={t.people.subtitle(formatAmount(summary.data?.net ?? 0))}
          right={
            <IconButton
              icon="add"
              accessibilityLabel={t.operation.newTitle}
              onPress={() => router.push('/new-operation')}
            />
          }
        />

        <View
          style={{ flex: 1, flexDirection: 'row', gap: 24, paddingBottom: 20 }}
          onLayout={(event) => setGradientEnd(Math.round(event.nativeEvent.layout.y))}
        >
          <View style={{ flex: 5, gap: spacing.cardGap }}>
            <SearchInput value={query} onChangeText={setQuery} placeholder={t.people.searchPlaceholder} />
            <ScrollView
              showsVerticalScrollIndicator={false}
              {...refresh}
              contentContainerStyle={{ gap: spacing.cardGap, paddingBottom: 24, flexGrow: 1 }}
            >
              {contacts.isLoading ? (
                <LoadingView />
              ) : list.length === 0 ? (
                <EmptyText text={t.people.noResults} />
              ) : (
                <ContactGroups
                  contacts={list}
                  searching={query.trim().length > 0}
                  selectedId={selected?.id ?? null}
                  onPress={(contact) => setSelectedId(contact.id)}
                  onZero={actions.zero}
                  onDelete={actions.remove}
                />
              )}
              <View style={styles.statRow}>
                <StatCard label={t.people.receivable} value={summary.data?.receivable ?? 0} />
                <StatCard label={t.people.payable} value={summary.data?.payable ?? 0} />
              </View>
            </ScrollView>
          </View>

          <View style={{ flex: 7 }}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              {...refresh}
              {...loadMore}
              contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
            >
              {selected ? (
                <ContactDetailView
                  contact={selected}
                  transactions={transactions.items}
                  totals={totals.data}
                  loadingMore={transactions.isFetchingNextPage}
                  hasMore={transactions.hasNextPage}
                  onAddOperation={() =>
                    router.push(
                      `/new-operation?contactName=${encodeURIComponent(selected.name)}`,
                    )
                  }
                  onOpenInfo={() => router.push(`/contact/${selected.id}/info`)}
                  pending={
                    <ContactPending
                      name={selected.name}
                      balance={selected.owesUs}
                      align="flex-start"
                    />
                  }
                  drafts={<ContactDraftSection name={selected.name} />}
                />
              ) : (
                <EmptyText text={t.people.selectContact} />
              )}
            </ScrollView>
          </View>
        </View>
      </View>
    </View>
  );
}

const CONTENT_GAP = spacing.cardGap + 6;

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  content: {
    padding: layout.screenPadding,
    paddingTop: 12,
    paddingBottom: layout.scrollBottomInset,
    flexGrow: 1,
    gap: CONTENT_GAP,
  },
  statRow: { flexDirection: 'row', gap: spacing.cardGap },
  hint: {
    fontSize: 12,
    fontFamily: font.regular,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
});
