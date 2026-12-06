import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ElasticScrollView } from '../../../src/components/elasticScrollView';
import { useUnderStatusBarScroll } from '../../../src/hooks/useUnderStatusBarScroll';
import { PhoneTopBar } from '../../../src/components/phoneTopBar';
import { ScrollGradient } from '../../../src/components/scrollGradient';
import {
  DetailPlaceholder,
  EmptyText,
  HeaderPill,
  IconButton,
  LoadingView,
  PageHeader,
  SearchInput,
} from '../../../src/components/ui';
import { WagonDetailPanel } from '../../../src/features/components';
import { usePullToRefresh } from '../../../src/features/refresh';
import { SwipeableWagon, useWagonsData } from '../../../src/features/wagonList';
import { useIsTablet } from '../../../src/hooks/useIsTablet';
import { useI18n } from '../../../src/i18n';
import { DraftBadge, DraftWagonCard } from '../../../src/offline/components';
import { wagonDraftProfit } from '../../../src/offline/effects';
import { WAGON_ICON } from '../../../src/theme/icons';
import type { Palette } from '../../../src/theme/palettes';
import { useTheme } from '../../../src/theme/theme';
import { font, layout, spacing } from '../../../src/theme/tokens';

export default function WagonsScreen() {
  const isTablet = useIsTablet();
  return isTablet ? <WagonsTablet /> : <WagonsPhone />;
}

function WagonsHeader({ subtitle, labeled = false }: { subtitle: string; labeled?: boolean }) {
  const { t } = useI18n();
  const router = useRouter();
  if (labeled) {
    return (
      <PageHeader
        title={t.nav.wagons}
        subtitle={subtitle}
        right={
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <HeaderPill
              icon="add"
              label={t.wagons.newWagon}
              onPress={() => router.push('/new-wagon')}
            />
            <HeaderPill
              icon="archive-outline"
              label={t.wagons.archiveTitle}
              tone="danger"
              iconOnly
              onPress={() => router.push('/wagon-archive')}
            />
          </View>
        }
      />
    );
  }
  return (
    <PageHeader
      title={t.nav.wagons}
      subtitle={subtitle}
      right={
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <IconButton
            icon="add"
            accessibilityLabel={t.wagons.newWagon}
            onPress={() => router.push('/new-wagon')}
          />
          <IconButton
            icon="archive-outline"
            accessibilityLabel={t.wagons.archiveTitle}
            tone="danger"
            onPress={() => router.push('/wagon-archive')}
          />
        </View>
      }
    />
  );
}

function WagonsTablet() {
  const { colors } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const refresh = usePullToRefresh();
  const {
    wagons,
    all,
    list,
    createdDrafts,
    changed,
    query,
    setQuery,
    editWagon,
    moveWagon,
    toggleArchive,
  } = useWagonsData('open');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = list.find((wagon) => wagon.id === selectedId)  ?? null;
  const [gradientEnd, setGradientEnd] = useState(0);

  return (
    <View style={{ flex: 1 }}>
      <ScrollGradient height={gradientEnd} />
      <View
        style={{
          flex: 1,
          paddingTop: insets.top + layout.tabletScreenPadding,
          paddingHorizontal: layout.tabletScreenPadding,
          gap: spacing.cardGap + 6,
        }}
      >
        <SearchInput
          value={query}
          onChangeText={setQuery}
          placeholder={t.wagons.searchPlaceholder}
        />

        <WagonsHeader
          subtitle={
            query.trim()
              ? t.common.resultCount(list.length)
              : t.wagons.activeCount(all.length)
          }
          labeled
        />

        <View
          style={{ flex: 1, flexDirection: 'row', gap: 24, paddingBottom: 20 }}
          onLayout={(event) => setGradientEnd(Math.round(event.nativeEvent.layout.y))}
        >
          <View style={{ flex: 5, gap: spacing.cardGap }}>
            <ElasticScrollView
              showsVerticalScrollIndicator={false}
              {...refresh}
              contentContainerStyle={{ gap: spacing.cardGap, paddingBottom: 24, flexGrow: 1 }}
            >
              {createdDrafts.map((draft) => (
                <DraftWagonCard
                  key={draft.id}
                  draft={draft}
                  profit={draft.kind === 'wagon' ? wagonDraftProfit(draft.body) : null}
                />
              ))}
              {wagons.isLoading ? (
                <LoadingView />
              ) : list.length === 0 && createdDrafts.length > 0 ? null : list.length === 0 ? (
                <EmptyText
                  text={
                    query.trim()
                      ? t.wagons.noResults
                      : t.wagons.activeEmpty
                  }
                />
              ) : (
                <>
                  {list.map((wagon) => (
                    <SwipeableWagon
                      key={wagon.id}
                      wagon={wagon}
                      archived={false}
                      selected={wagon.id === selected?.id}
                      pending={changed.has(wagon.id)}
                      onSelect={() => setSelectedId(wagon.id)}
                      onToggle={toggleArchive}
                      onEdit={editWagon}
                      onMove={moveWagon}
                    />
                  ))}
                  <Text style={styles.hint}>
                    {t.wagons.tabletActiveHint}
                  </Text>
                </>
              )}
            </ElasticScrollView>
          </View>

          <View style={{ flex: 7 }}>
            <ElasticScrollView
              showsVerticalScrollIndicator={false}
              {...refresh}
              contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
            >
              {selected ? (
                <WagonDetailPanel
                  wagon={selected}
                  badge={changed.has(selected.id) ? <DraftBadge size={26} /> : undefined}
                  onEdit={() => editWagon(selected)}
                  onChangeLocation={(location) => moveWagon(selected, location)}
                />
              ) : wagons.isLoading ? null : (
                <DetailPlaceholder icon={WAGON_ICON.inactive} text={t.wagons.selectWagon} />
              )}
            </ElasticScrollView>
          </View>
        </View>
      </View>
    </View>
  );
}

function WagonsPhone() {
  const { colors } = useTheme();
  const router = useRouter();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const refresh = usePullToRefresh(insets.top);
  const {
    wagons,
    all,
    list,
    createdDrafts,
    changed,
    query,
    setQuery,
    editWagon,
    moveWagon,
    toggleArchive,
  } = useWagonsData('open');
  const [gradientEnd, setGradientEnd] = useState(0);
  const { scrollRef, scrollY, contentTop, layoutTop, scrollProps } = useUnderStatusBarScroll();

  return (
    <View style={{ flex: 1 }}>
      <ScrollGradient scrollY={scrollY} height={gradientEnd > 0 ? gradientEnd : 0} />
      <View style={{ flex: 1 }}>
        <ElasticScrollView
          style={{ flex: 1 }}
          {...refresh}
          scrollRef={scrollRef}
          {...scrollProps}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingTop: contentTop + 12 }]}
        >
          <WagonsHeader
          subtitle={
              query.trim()
                ? t.common.resultCount(list.length)
                : t.wagons.activeCount(all.length)
            }
          />

          <View
            onLayout={(event) => {
              const { y, height } = event.nativeEvent.layout;
              setGradientEnd(Math.round(layoutTop + y + height + CONTENT_GAP / 2));
            }}
          >
            <SearchInput
              value={query}
              onChangeText={setQuery}
              placeholder={t.wagons.searchPlaceholder}
            />
          </View>

          {createdDrafts.length > 0 ? (
            <View style={{ gap: spacing.cardGap + 2 }}>
              {createdDrafts.map((draft) => (
                <DraftWagonCard
                  key={draft.id}
                  draft={draft}
                  profit={draft.kind === 'wagon' ? wagonDraftProfit(draft.body) : null}
                />
              ))}
            </View>
          ) : null}

          {wagons.isLoading ? (
            <LoadingView />
          ) : list.length === 0 && createdDrafts.length > 0 ? null : list.length === 0 ? (
            <EmptyText
              text={
                query.trim()
                  ? t.wagons.noResults
                  : t.wagons.activeEmpty
              }
            />
          ) : (
            <View style={{ gap: spacing.cardGap + 2 }}>
              {list.map((wagon) => (
                <SwipeableWagon
                  key={wagon.id}
                  wagon={wagon}
                  archived={false}
                  pending={changed.has(wagon.id)}
                  onToggle={toggleArchive}
                  onEdit={editWagon}
                  onMove={moveWagon}
                />
              ))}
            </View>
          )}

          {list.length > 0 ? (
            <Text style={styles.hint}>
              {t.wagons.activeHint}
            </Text>
          ) : null}
        </ElasticScrollView>
      </View>
      <PhoneTopBar
        scrollY={scrollY}
        gradient={{ height: gradientEnd > 0 ? gradientEnd : 0 }}
        passed={gradientEnd > 0 ? gradientEnd - CONTENT_GAP / 2 : 0}
      >
        {(bar) => (
          <>
            <View style={{ flex: 1 }}>
              <SearchInput
                value={query}
                onChangeText={setQuery}
                placeholder={t.wagons.searchPlaceholder}
                onFocus={bar.onFocus}
                onBlur={bar.onBlur}
              />
            </View>
            <IconButton
              icon="add"
              accessibilityLabel={t.wagons.newWagon}
              onPress={() => router.push('/new-wagon')}
            />
            <IconButton
              icon="archive-outline"
              accessibilityLabel={t.wagons.archiveTitle}
              tone="danger"
              onPress={() => router.push('/wagon-archive')}
            />
          </>
        )}
      </PhoneTopBar>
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
  hint: {
    fontSize: 12,
    fontFamily: font.regular,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
});
