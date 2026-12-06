import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import type { Wagon, WagonLocation, WagonStatus } from '../api/types';
import { SwipeableRow } from '../components/swipeableRow';
import { useI18n } from '../i18n';
import { addDraft } from '../offline/drafts';
import { DraftBadge } from '../offline/components';
import { applyWagonDrafts } from '../offline/effects';
import { useWagonDrafts } from '../offline/hooks';
import { isOnlineNow } from '../offline/network';
import type { Palette } from '../theme/palettes';
import { useTheme } from '../theme/theme';
import { font, radius } from '../theme/tokens';
import { todayIso } from '../utils/date';
import { wagonNumberDigits } from '../utils/format';
import { bestRank, matchRank, rankedSearch } from '../utils/search';
import { WagonCard } from './components';
import { useSetWagonLocation, useSetWagonStatus, useWagons } from './queries';

export function SwipeableWagon({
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

export function useWagonsData(status: WagonStatus) {
  const router = useRouter();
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
    editWagon,
    moveWagon,
    toggleArchive,
  };
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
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
      color: colors.text.primary,
    },
  });
