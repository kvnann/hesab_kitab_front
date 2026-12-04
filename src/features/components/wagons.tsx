import { Ionicons } from '@expo/vector-icons';
import { Fragment, useMemo, useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Collapsible, TurningChevron, useOpenProgress } from '../../components/collapsible';
import type { Wagon, WagonLocation } from '../../api/types';
import { AmountText, GlassCard, PrimaryButton, Segmented } from '../../components/ui';
import { PressScale } from '../../components/press';
import { font, layout, radius, spacing } from '../../theme/tokens';
import { formatShortDate } from '../../utils/date';
import { CURRENCY_SYMBOL, formatAmount, formatMoney, formatNumber } from '../../utils/format';
import { confirmAction } from '../../utils/confirm';
import { useTheme } from '../../theme/theme';
import type { Palette } from '../../theme/palettes';
import { useI18n } from '../../i18n';
import { createSharedStyles } from './sharedStyles';

const ROUTE: WagonLocation[] = ['russia', 'azerbaijan', 'iran'];

const ROUTE_DOT = 26;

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
  const progress = useOpenProgress(expanded);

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
            <TurningChevron progress={progress} color={colors.text.tertiary} />
          }
        />
      </Pressable>

      <Collapsible open={expanded} progress={progress}>
        <View style={{ paddingTop: 20 }}>
          <WagonDetails wagon={wagon} onEdit={onPress} onChangeLocation={onChangeLocation} />
        </View>
      </Collapsible>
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

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  ...createSharedStyles(colors),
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
});
