import { useMemo, useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import {
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ElasticScrollView } from '../../../src/components/elasticScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  EmptyText,
  IconButton,
  LoadingView,
  PageHeader,
  SearchInput,
  SectionHeader,
} from '../../../src/components/ui';
import { PressScale } from '../../../src/components/press';
import { LoadMoreFooter, TransactionList } from '../../../src/features/components';
import { useCashSummary, useCashTransactions } from '../../../src/features/queries';
import { useAuthStore } from '../../../src/auth/store';
import { useIsTablet } from '../../../src/hooks/useIsTablet';
import { font, layout, spacing } from '../../../src/theme/tokens';
import { usePullToRefresh } from '../../../src/features/refresh';
import { useLoadMoreOnScroll } from '../../../src/features/loadMore';
import { firstName, formatAmount } from '../../../src/utils/format';
import { useTheme } from '../../../src/theme/theme';
import type { Palette } from '../../../src/theme/palettes';
import { LANGUAGES, useI18n } from '../../../src/i18n';
import { KassaAddChoices } from '../../../src/features/kassaAddChoices';
import { useUnderStatusBarScroll } from '../../../src/hooks/useUnderStatusBarScroll';
import { PhoneTopBar } from '../../../src/components/phoneTopBar';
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

const HERO_ACTION_SIZE = 52;
const HERO_GRADIENT_TAIL = 48;
const HERO_GRADIENT_FADE = 160;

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
      <View style={styles.heroActions}>
        {onAdd ? (
          <PressScale
            onPress={onAdd}
            haptic
            accessibilityLabel={t.operation.newTitle}
            style={styles.heroAction}
          >
            <Ionicons name="add" size={28} color={colors.text.primary} />
          </PressScale>
        ) : null}
        <PressScale
          onPress={onPress}
          haptic
          accessibilityLabel={t.kassa.monthlyView}
          style={styles.heroAction}
        >
          <Ionicons name="calendar-outline" size={22} color={colors.text.primary} />
        </PressScale>
      </View>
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
  const refresh = usePullToRefresh(insets.top);
  const loadMore = useLoadMoreOnScroll(transactions);
  const [gradientEnd, setGradientEnd] = useState(0);
  const [heroTop, setHeroTop] = useState(0);
  const [headerHeight, setHeaderHeight] = useState(0);
  const { scrollRef, scrollY, contentTop, layoutTop, scrollProps } = useUnderStatusBarScroll();

  return (
    <View style={{ flex: 1 }}>
      <ScrollGradient
        scrollY={scrollY}
        height={gradientEnd > 0 ? gradientEnd : 0}
        fade={HERO_GRADIENT_FADE}
      />
      <View style={{ flex: 1 }}>
        <ElasticScrollView
          scrollRef={scrollRef}
          {...scrollProps}
          style={{ flex: 1 }}
          {...refresh}
          {...loadMore}
          keyboardDismissMode="on-drag"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.content,
            { paddingTop: contentTop + 12 },
          ]}
        >
          <SearchInput
            value={query}
            onChangeText={setQuery}
            placeholder={t.kassa.searchPlaceholder}
          />

          <View
            style={{ gap: CONTENT_GAP }}
            onLayout={(event) => {
              const { y, height } = event.nativeEvent.layout;
              setHeroTop(Math.round(layoutTop + y));
              setGradientEnd(Math.round(layoutTop + y + height + HERO_GRADIENT_TAIL));
            }}
          >
            <View onLayout={(event) => setHeaderHeight(Math.round(event.nativeEvent.layout.height))}>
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
            </View>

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
        </ElasticScrollView>
      </View>
      <PhoneTopBar
        scrollY={scrollY}
        gradient={{ height: gradientEnd > 0 ? gradientEnd : 0, fade: HERO_GRADIENT_FADE }}
        passed={headerHeight > 0 ? heroTop + headerHeight : 0}
      >
        {(bar) => (
          <>
            <View style={{ flex: 1 }}>
              <SearchInput
                value={query}
                onChangeText={setQuery}
                placeholder={t.kassa.searchPlaceholder}
                onFocus={bar.onFocus}
                onBlur={bar.onBlur}
              />
            </View>
            <IconButton
              icon="options-outline"
              accessibilityLabel={t.settings.title}
              onPress={() => router.push('/settings')}
            />
          </>
        )}
      </PhoneTopBar>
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
  const gradientEnd = rowTop > 0 && summaryHeight > 0 ? rowTop + summaryHeight : 0;

  return (
    <View style={{ flex: 1 }}>
      <ScrollGradient height={gradientEnd} />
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
          <ElasticScrollView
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
          </ElasticScrollView>

          <ElasticScrollView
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
          </ElasticScrollView>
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
    paddingTop: 32,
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
  heroActions: {
    marginTop: 32,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 16,
  },
  heroAction: {
    width: HERO_ACTION_SIZE,
    height: HERO_ACTION_SIZE,
    borderRadius: HERO_ACTION_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.onHero.action,
  },
  hint: {
    fontSize: 12,
    fontFamily: font.regular,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
});
