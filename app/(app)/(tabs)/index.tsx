import { useMemo, useRef, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type ScrollViewInstance,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  EmptyText,
  IconButton,
  LoadingView,
  PageHeader,
  SearchInput,
  SectionHeader,
} from '../../../src/components/ui';
import { LoadMoreFooter, TransactionList } from '../../../src/features/components';
import { useCashSummary, useCashTransactions } from '../../../src/features/queries';
import { useAuthStore } from '../../../src/auth/store';
import { useIsTablet } from '../../../src/hooks/useIsTablet';
import { font, layout, radius, spacing } from '../../../src/theme/tokens';
import { usePullToRefresh } from '../../../src/features/refresh';
import { useLoadMoreOnScroll } from '../../../src/features/loadMore';
import { firstName, formatAmount } from '../../../src/utils/format';
import { useTheme } from '../../../src/theme/theme';
import type { Palette } from '../../../src/theme/palettes';
import { LANGUAGES, useI18n } from '../../../src/i18n';
import { KassaAddChoices } from '../../../src/features/kassaAddChoices';
import { ScrollGradient } from '../../../src/components/scrollGradient';
import { useDebouncedValue } from '../../../src/hooks/useDebouncedValue';
import { expandSearchQuery } from '../../../src/utils/search';
import { DraftSection, PendingDelta } from '../../../src/offline/components';
import { draftCashDelta } from '../../../src/offline/effects';
import { useKassaDrafts } from '../../../src/offline/hooks';

const SEARCH_DEBOUNCE_MS = 300;
const MONTH_NAME_LISTS = Object.values(LANGUAGES).flatMap(({ translations }) => [
  translations.dates.months,
  translations.dates.monthsShort,
]);

export default function KassaScreen() {
  const isTablet = useIsTablet();
  return isTablet ? <KassaTablet /> : <KassaPhone />;
}

function useKassaSearch() {
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);
  const search = useMemo(
    () => (debounced ? expandSearchQuery(debounced, MONTH_NAME_LISTS) : ''),
    [debounced],
  );
  return { query, setQuery, search, searching: debounced };
}

function useKassaData(search: string) {
  const cash = useCashSummary();
  const transactions = useCashTransactions(search);
  const user = useAuthStore((state) => state.user);
  return {
    cash,
    transactions,
    items: transactions.items,
    greetingName: user ? firstName(user.fullName) : '',
  };
}

function DraftsButton({ count }: { count: number }) {
  const { t } = useI18n();
  const router = useRouter();
  if (count === 0) return null;
  return (
    <IconButton
      icon="cloud-outline"
      mark="!"
      accessibilityLabel={t.drafts.open}
      onPress={() => router.push('/drafts')}
    />
  );
}

function KassaHero({
  net,
  loading,
  onPress,
  onAdd,
}: {
  net: number;
  loading: boolean;
  onPress: () => void;
  onAdd?: () => void;
}) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { pending } = useKassaDrafts();
  return (
    <View style={styles.hero}>
      <Text style={styles.heroLabel}>{t.kassa.netValue}</Text>
      {loading ? (
        <LoadingView />
      ) : (
        <Text style={[type.heroAmount, styles.heroAmount]} numberOfLines={1} adjustsFontSizeToFit>
          {formatAmount(net, { forceSign: false })}
        </Text>
      )}
      {!loading && pending !== 0 ? (
        <View style={{ marginTop: 6 }}>
          <PendingDelta delta={pending} balance={net} />
        </View>
      ) : null}
      <Pressable
        onPress={onPress}
        accessibilityLabel={t.kassa.monthlyView}
        style={({ pressed }) => [styles.heroPill, pressed && { opacity: 0.75 }]}
      >
        <Text style={styles.heroPillText}>{t.kassa.monthlyView}</Text>
        <Ionicons name="chevron-forward" size={14} color={colors.text.primary} />
      </Pressable>
      {onAdd ? (
        <Pressable
          onPress={onAdd}
          accessibilityRole="button"
          accessibilityLabel={t.operation.newTitle}
          style={({ pressed }) => [styles.addButton, pressed && { opacity: 0.8 }]}
        >
          <Ionicons name="add" size={18} color={colors.control.onPrimary} />
          <Text style={styles.addButtonText}>{t.operation.newTitle}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

function CashOperations({
  items,
  total,
  loading,
  loadingMore,
  hasMore,
  searching,
  error,
}: {
  items: ReturnType<typeof useKassaData>['items'];
  total: number;
  loading: boolean;
  loadingMore: boolean;
  hasMore: boolean;
  searching: string;
  error: string | null;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { drafts } = useKassaDrafts();
  return (
    <>
      <SectionHeader title={t.kassa.operations} trailing={t.common.operationCount(total)} />

      {searching ? null : <DraftSection drafts={drafts} amountOf={draftCashDelta} />}

      {loading ? (
        <LoadingView />
      ) : items.length === 0 ? (
        <EmptyText
          text={error ?? (searching ? t.kassa.noResults(searching) : t.kassa.empty)}
        />
      ) : (
        <>
          <TransactionList
            transactions={items}
            deleteLabel={t.kassa.deleteEverywhere}
            groupByDay
            directionIcons
          />
          <LoadMoreFooter loading={loadingMore} hasMore={hasMore} />
          <Text style={styles.hint}>
            {t.kassa.swipeHint}
          </Text>
        </>
      )}
    </>
  );
}

function KassaPhone() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { query, setQuery, search, searching } = useKassaSearch();
  const { cash, transactions, items, greetingName } = useKassaData(search);
  const { count: draftCount } = useKassaDrafts();
  const refresh = usePullToRefresh();
  const loadMore = useLoadMoreOnScroll(transactions);
  const scrollRef = useRef<ScrollViewInstance>(null);
  const [searchHeight, setSearchHeight] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [gradientEnd, setGradientEnd] = useState(0);
  const [scrollY] = useState(() => new Animated.Value(0));
  const onScroll = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
    useNativeDriver: true,
    listener: loadMore.onScroll,
  });

  function onSearchLayout(event: LayoutChangeEvent) {
    const height = Math.round(event.nativeEvent.layout.height) + CONTENT_GAP;
    if (height === searchHeight) return;
    const firstLayout = searchHeight === 0;
    setSearchHeight(height);
    if (firstLayout) {
      requestAnimationFrame(() => scrollRef.current?.scrollTo({ y: height, animated: false }));
    }
  }

  function settle(y: number) {
    if (query || searchHeight === 0 || y <= 0 || y >= searchHeight) return;
    scrollRef.current?.scrollTo({ y: y < searchHeight / 2 ? 0 : searchHeight, animated: true });
  }

  function onScrollEndDrag(event: NativeSyntheticEvent<NativeScrollEvent>) {
    const velocity = event.nativeEvent.velocity?.y ?? 0;
    if (Math.abs(velocity) < 0.2) settle(event.nativeEvent.contentOffset.y);
  }

  return (
    <View style={{ flex: 1 }}>
      <ScrollGradient scrollY={scrollY} height={gradientEnd > 0 ? insets.top + gradientEnd : 0} />
      <View style={{ flex: 1, paddingTop: insets.top }}>
        <Animated.ScrollView
          ref={scrollRef}
          style={{ flex: 1 }}
          {...refresh}
          {...loadMore}
          onScroll={onScroll}
          onLayout={(event) => setViewportHeight(event.nativeEvent.layout.height)}
          onScrollEndDrag={onScrollEndDrag}
          onMomentumScrollEnd={(event) => settle(event.nativeEvent.contentOffset.y)}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            viewportHeight > 0 && { minHeight: viewportHeight + searchHeight },
          ]}
        >
          <View onLayout={onSearchLayout}>
            <SearchInput
              value={query}
              onChangeText={setQuery}
              placeholder={t.kassa.searchPlaceholder}
            />
          </View>

          <View
            style={{ gap: CONTENT_GAP }}
            onLayout={(event) => {
              const { y, height } = event.nativeEvent.layout;
              setGradientEnd(Math.round(y + height + CONTENT_GAP / 2));
            }}
          >
            <PageHeader
              title={t.nav.kassa}
              titleColor={colors.onHero.title}
              subtitle={t.kassa.greeting(greetingName)}
              right={
                <View style={{ flexDirection: 'row', gap: 10 }}>
                  <DraftsButton count={draftCount} />
                  <IconButton
                    icon="options-outline"
                    accessibilityLabel={t.settings.title}
                    onPress={() => router.push('/settings')}
                  />
                </View>
              }
            />

            {searching ? null : (
              <KassaHero
                net={cash.data?.net ?? 0}
                loading={cash.isLoading}
                onPress={() => router.push('/history')}
                onAdd={() => router.push('/kassa-add')}
              />
            )}
          </View>

          <CashOperations
            items={items}
            total={transactions.total}
            loading={transactions.isLoading}
            loadingMore={transactions.isFetchingNextPage}
            hasMore={transactions.hasNextPage}
            searching={searching}
            error={transactions.error?.message ?? null}
          />
        </Animated.ScrollView>
      </View>
    </View>
  );
}

function KassaTablet() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { query, setQuery, search, searching } = useKassaSearch();
  const { cash, transactions, items, greetingName } = useKassaData(search);
  const { count: draftCount } = useKassaDrafts();
  const refresh = usePullToRefresh();
  const loadMore = useLoadMoreOnScroll(transactions);
  const [rowTop, setRowTop] = useState(0);
  const [summaryHeight, setSummaryHeight] = useState(0);
  const [fixedOffset] = useState(() => new Animated.Value(0));
  const gradientEnd = rowTop > 0 && summaryHeight > 0 ? rowTop + summaryHeight : 0;

  return (
    <View style={{ flex: 1 }}>
      <ScrollGradient scrollY={fixedOffset} height={gradientEnd} />
      <View
        style={{
          flex: 1,
          paddingTop: insets.top + layout.tabletScreenPadding,
          paddingHorizontal: layout.tabletScreenPadding,
          gap: CONTENT_GAP,
        }}
      >
        <SearchInput
          value={query}
          onChangeText={setQuery}
          placeholder={t.kassa.searchPlaceholder}
        />

        <PageHeader
          title={t.nav.kassa}
          titleColor={colors.onHero.title}
          subtitle={t.kassa.greeting(greetingName)}
          right={<DraftsButton count={draftCount} />}
        />

        <View
          style={{ flex: 1, flexDirection: 'row', gap: 24 }}
          onLayout={(event) => setRowTop(Math.round(event.nativeEvent.layout.y))}
        >
          <ScrollView
            style={{ flex: 5 }}
            {...refresh}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.cardGap, paddingBottom: 24 }}
          >
            <View
              onLayout={(event) => setSummaryHeight(Math.round(event.nativeEvent.layout.height))}
            >
              <KassaHero
                net={cash.data?.net ?? 0}
                loading={cash.isLoading}
                onPress={() => router.push('/history')}
              />
            </View>
            <KassaAddChoices />
          </ScrollView>

          <ScrollView
            style={{ flex: 7 }}
            {...refresh}
            {...loadMore}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: 12, paddingBottom: 24, flexGrow: 1 }}
          >
            <CashOperations
              items={items}
              total={transactions.total}
              loading={transactions.isLoading}
              loadingMore={transactions.isFetchingNextPage}
              hasMore={transactions.hasNextPage}
              searching={searching}
              error={transactions.error?.message ?? null}
            />
          </ScrollView>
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
  hero: {
    alignItems: 'center',
    paddingTop: 12,
    paddingBottom: 20,
  },
  heroLabel: {
    fontSize: 13,
    fontFamily: font.medium,
    letterSpacing: 0.4,
    color: colors.onHero.label,
  },
  heroAmount: {
    marginTop: 10,
    color: colors.onHero.amount,
    textAlign: 'center',
  },
  heroPill: {
    marginTop: 18,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.onHero.pill,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  heroPillText: {
    color: colors.text.primary,
    fontSize: 13,
    fontFamily: font.semibold,
  },
  addButton: {
    marginTop: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.control.primary,
    borderRadius: radius.pill,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  addButtonText: {
    color: colors.control.onPrimary,
    fontSize: 14,
    fontFamily: font.semibold,
  },
  hint: {
    fontSize: 12,
    fontFamily: font.regular,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
});
