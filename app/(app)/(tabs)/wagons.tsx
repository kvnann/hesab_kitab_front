import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Animated, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ScrollGradient } from '../../../src/components/scrollGradient';
import { SwipeableRow } from '../../../src/components/swipeableRow';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Wagon, WagonLocation, WagonStatus } from '../../../src/api/types';
import {
  DetailPlaceholder,
  EmptyText,
  HeaderPill,
  IconButton,
  LoadingView,
  PageHeader,
  SearchInput,
} from '../../../src/components/ui';
import { WagonCard, WagonDetailPanel } from '../../../src/features/components';
import {
  useSetWagonLocation,
  useSetWagonStatus,
  useWagons,
} from '../../../src/features/queries';
import { useIsTablet } from '../../../src/hooks/useIsTablet';
import { font, layout, radius, spacing } from '../../../src/theme/tokens';
import { WAGON_ICON } from '../../../src/theme/icons';
import { wagonNumberDigits } from '../../../src/utils/format';
import { usePullToRefresh } from '../../../src/features/refresh';
import { bestRank, matchRank, rankedSearch } from '../../../src/utils/search';
import { useTheme } from '../../../src/theme/theme';
import type { Palette } from '../../../src/theme/palettes';
import { useI18n } from '../../../src/i18n';
import { addDraft } from '../../../src/offline/drafts';
import { DraftBadge, DraftWagonCard } from '../../../src/offline/components';
import { applyWagonDrafts, wagonDraftProfit } from '../../../src/offline/effects';
import { useWagonDrafts } from '../../../src/offline/hooks';
import { isOnlineNow } from '../../../src/offline/network';
import { todayIso } from '../../../src/utils/date';

function SwipeableWagon({
  wagon,
  archived,
  onToggle,
  onEdit,
  onMove,
  onSelect,
  selected = false,
  pending = false,
}: {
  wagon: Wagon;
  onSelect?: () => void;
  selected?: boolean;
  pending?: boolean;
  archived: boolean;
  onToggle: (wagon: Wagon) => void;
  onEdit: (wagon: Wagon) => void;
  onMove: (wagon: Wagon, location: WagonLocation) => void;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <SwipeableRow
      containerStyle={styles.rowClip}
      overshootFriction={8}
      rightActions={() => (
        <Pressable
          onPress={() => onToggle(wagon)}
          style={[
            styles.swipeAction,
            {
              backgroundColor: archived
                ? colors.accent.limeSoft
                : colors.surface.glassStrong,
            },
          ]}
        >
          <Ionicons
            name={archived ? 'arrow-undo-outline' : 'archive-outline'}
            size={20}
            color={archived ? colors.accent.lime : colors.text.primary}
          />
          <Text
            style={[
              styles.swipeActionText,
              { color: archived ? colors.accent.lime : colors.text.primary },
            ]}
          >
            {archived ? t.wagons.restore : t.wagons.archive}
          </Text>
        </Pressable>
      )}
    >
      <WagonCard
        wagon={wagon}
        onPress={() => onEdit(wagon)}
        onChangeLocation={(location) => onMove(wagon, location)}
        onSelect={onSelect}
        selected={selected}
        badge={pending ? <DraftBadge size={22} /> : undefined}
      />
    </SwipeableRow>
  );
}

export default function WagonsScreen() {
  const isTablet = useIsTablet();
  return isTablet ? <WagonsTablet /> : <WagonsPhone />;
}

function useWagonsData() {
  const router = useRouter();
  const [status, setStatus] = useState<WagonStatus>('open');
  const archived = status === 'closed';
  const wagons = useWagons(status);
  const setWagonStatus = useSetWagonStatus();
  const setWagonLocation = useSetWagonLocation();
  const [query, setQuery] = useState('');

  const wagonDrafts = useWagonDrafts();
  const all = useMemo(
    () => applyWagonDrafts(wagons.data ?? [], status, wagonDrafts.changes, todayIso()),
    [wagons.data, status, wagonDrafts.changes],
  );
  const createdDrafts = useMemo(
    () => (archived || query.trim() ? [] : wagonDrafts.created),
    [archived, query, wagonDrafts.created],
  );
  const list = useMemo(() => {
    const digits = wagonNumberDigits(query.trim());
    return rankedSearch(all, query, (wagon, term) => {
      const wagonDigits = wagonNumberDigits(wagon.name);
      const digitRank = !digits
        ? -1
        : wagonDigits.startsWith(digits)
          ? 0
          : wagonDigits.includes(digits)
            ? 2
            : -1;
      return bestRank([
        digitRank,
        ...[wagon.name, wagon.boughtFrom?.name, wagon.soldTo?.name].map((value) =>
          value ? matchRank(value, term) : -1,
        ),
      ]);
    });
  }, [all, query]);

  function editWagon(wagon: Wagon) {
    router.push(`/new-wagon?id=${wagon.id}`);
  }

  function serverWagon(wagon: Wagon): Wagon {
    const fromList = wagons.data?.find((item) => item.id === wagon.id);
    if (fromList) return fromList;
    const snapshot = wagonDrafts.changes.find(
      (draft) => draft.kind === 'wagonStatus' && draft.wagon.id === wagon.id,
    );
    return snapshot && snapshot.kind === 'wagonStatus' ? snapshot.wagon : wagon;
  }

  function moveWagon(wagon: Wagon, location: WagonLocation) {
    if (!isOnlineNow()) {
      addDraft({ kind: 'wagonLocation', wagon: serverWagon(wagon), location });
      return;
    }
    setWagonLocation.mutate({ id: wagon.id, location });
  }

  function toggleArchive(wagon: Wagon) {
    const next: WagonStatus = archived ? 'open' : 'closed';
    if (!isOnlineNow()) {
      addDraft({ kind: 'wagonStatus', wagon: serverWagon(wagon), status: next });
      return;
    }
    setWagonStatus.mutate({ id: wagon.id, status: next });
  }

  return {
    wagons,
    all,
    list,
    createdDrafts,
    changed: wagonDrafts.changed,
    query,
    setQuery,
    archived,
    setStatus,
    editWagon,
    moveWagon,
    toggleArchive,
  };
}

function WagonsHeader({
  archived,
  subtitle,
  onShowArchive,
  onShowActive,
  labeled = false,
}: {
  archived: boolean;
  subtitle: string;
  onShowArchive: () => void;
  onShowActive: () => void;
  labeled?: boolean;
}) {
  const { t } = useI18n();
  const router = useRouter();
  if (labeled) {
    return (
      <PageHeader
        title={archived ? t.wagons.archiveTitle : t.nav.wagons}
        subtitle={subtitle}
        right={
          archived ? (
            <HeaderPill icon="arrow-back" label={t.wagons.activeWagons} onPress={onShowActive} />
          ) : (
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <HeaderPill
                icon="add"
                label={t.wagons.newWagon}
                onPress={() => router.push('/new-wagon')}
              />
              <HeaderPill
                icon="trash"
                label={t.wagons.archiveTitle}
                tone="danger"
                iconOnly
                onPress={onShowArchive}
              />
            </View>
          )
        }
      />
    );
  }
  return (
    <PageHeader
      title={archived ? t.wagons.archiveTitle : t.nav.wagons}
      subtitle={subtitle}
      right={
        archived ? (
          <IconButton
            icon="arrow-back"
            accessibilityLabel={t.wagons.activeWagons}
            onPress={onShowActive}
          />
        ) : (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <IconButton
              icon="add"
              accessibilityLabel={t.wagons.newWagon}
              onPress={() => router.push('/new-wagon')}
            />
            <IconButton
              icon="trash"
              accessibilityLabel={t.wagons.archiveTitle}
              tone="danger"
              onPress={onShowArchive}
            />
          </View>
        )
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
    archived,
    setStatus,
    editWagon,
    moveWagon,
    toggleArchive,
  } = useWagonsData();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = list.find((wagon) => wagon.id === selectedId)  ?? null;
  const [gradientEnd, setGradientEnd] = useState(0);
  const [fixedOffset] = useState(() => new Animated.Value(0));

  return (
    <View style={{ flex: 1 }}>
      <ScrollGradient scrollY={fixedOffset} height={gradientEnd} />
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
          archived={archived}
          subtitle={
            query.trim()
              ? t.common.resultCount(list.length)
              : archived
                ? t.wagons.archivedCount(all.length)
                : t.wagons.activeCount(all.length)
          }
          onShowArchive={() => setStatus('closed')}
          onShowActive={() => setStatus('open')}
          labeled
        />

        <View
          style={{ flex: 1, flexDirection: 'row', gap: 24, paddingBottom: 20 }}
          onLayout={(event) => setGradientEnd(Math.round(event.nativeEvent.layout.y))}
        >
          <View style={{ flex: 5, gap: spacing.cardGap }}>
            <ScrollView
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
                      : archived
                        ? t.wagons.archiveEmpty
                        : t.wagons.activeEmpty
                  }
                />
              ) : (
                <>
                  {list.map((wagon) => (
                    <SwipeableWagon
                      key={wagon.id}
                      wagon={wagon}
                      archived={archived}
                      selected={wagon.id === selected?.id}
                      pending={changed.has(wagon.id)}
                      onSelect={() => setSelectedId(wagon.id)}
                      onToggle={toggleArchive}
                      onEdit={editWagon}
                      onMove={moveWagon}
                    />
                  ))}
                  <Text style={styles.hint}>
                    {archived ? t.wagons.tabletArchivedHint : t.wagons.tabletActiveHint}
                  </Text>
                </>
              )}
            </ScrollView>
          </View>

          <View style={{ flex: 7 }}>
            <ScrollView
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
            </ScrollView>
          </View>
        </View>
      </View>
    </View>
  );
}

function WagonsPhone() {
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
    archived,
    setStatus,
    editWagon,
    moveWagon,
    toggleArchive,
  } = useWagonsData();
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
          <WagonsHeader
            archived={archived}
            subtitle={
              query.trim()
                ? t.common.resultCount(list.length)
                : archived
                  ? t.wagons.archivedCount(all.length)
                  : t.wagons.activeCount(all.length)
            }
            onShowArchive={() => setStatus('closed')}
            onShowActive={() => setStatus('open')}
          />

          <View
            onLayout={(event) => {
              const { y, height } = event.nativeEvent.layout;
              setGradientEnd(Math.round(y + height + CONTENT_GAP / 2));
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
                  : archived
                    ? t.wagons.archiveEmpty
                    : t.wagons.activeEmpty
              }
            />
          ) : (
            <View style={{ gap: spacing.cardGap + 2 }}>
              {list.map((wagon) => (
                <SwipeableWagon
                  key={wagon.id}
                  wagon={wagon}
                  archived={archived}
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
              {archived
                ? t.wagons.archivedHint
                : t.wagons.activeHint}
            </Text>
          ) : null}
        </Animated.ScrollView>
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
  rowClip: { borderRadius: radius.lg, overflow: 'hidden' },
  swipeAction: {
    width: 100,
    marginLeft: 8,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  swipeActionText: {
    fontFamily: font.semibold,
    fontSize: 11,
    textAlign: 'center',
  },
  hint: {
    fontSize: 12,
    fontFamily: font.regular,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
});
