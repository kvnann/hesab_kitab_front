import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ElasticScrollView } from '../../src/components/elasticScrollView';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { DaySummary } from '../../src/api/types';
import {
  AmountText,
  BackButton,
  Card,
  EmptyText,
  Hairline,
  LoadingView,
  PrimaryButton,
} from '../../src/components/ui';
import {
  DayDetailView,
  DayRow,
  ExpandedDayCard,
  TwoStatCard,
  daySubtitle,
} from '../../src/features/components';
import { useDayTransactions, useMonthSummary } from '../../src/features/queries';
import { useIsTablet } from '../../src/hooks/useIsTablet';
import { layout, radius } from '../../src/theme/tokens';
import { ScreenBackground } from '../../src/components/screen';
import { usePullToRefresh } from '../../src/features/refresh';
import {
  currentYearMonth,
  formatDayTitle,
  formatMonthTitle,
  shiftMonth,
  todayIso,
} from '../../src/utils/date';
import { formatAmount } from '../../src/utils/format';
import { useTheme } from '../../src/theme/theme';
import type { Palette } from '../../src/theme/palettes';
import { useI18n } from '../../src/i18n';

export default function HistoryScreen() {
  const isTablet = useIsTablet();
  return isTablet ? <HistoryTablet /> : <HistoryPhone />;
}

function useHistoryData() {
  const current = currentYearMonth();
  const [{ year, month }, setMonth] = useState(current);
  const summary = useMonthSummary(year, month);

  const isCurrentMonth = year === current.year && month === current.month;

  const days = useMemo(() => {
    const fromApi = [...(summary.data?.days ?? [])].sort((a, b) =>
      b.date.localeCompare(a.date),
    );
    if (!isCurrentMonth) return fromApi;

    const today = todayIso();
    if (!fromApi.some((d) => d.date === today)) {
      const zero: DaySummary = {
        date: today,
        income: 0,
        expense: 0,
        net: 0,
        count: 0,
      };
      return [zero, ...fromApi.filter((d) => d.date <= today)];
    }
    return fromApi;
  }, [summary.data, isCurrentMonth]);

  return {
    year,
    month,
    summary,
    days,
    isCurrentMonth,
    goPrevious: () => setMonth(({ year: y, month: m }) => shiftMonth(y, m, -1)),
    goNext: () => setMonth(({ year: y, month: m }) => shiftMonth(y, m, 1)),
  };
}

function MonthSwitcher({
  year,
  month,
  atLatest,
  onPrevious,
  onNext,
}: {
  year: number;
  month: number;
  atLatest: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.monthSwitcher}>
      <Pressable
        onPress={onPrevious}
        accessibilityLabel={t.history.previousMonth}
        style={({ pressed }) => [styles.monthArrow, pressed && { opacity: 0.5 }]}
      >
        <Ionicons name="chevron-back" size={20} color={colors.text.primary} />
      </Pressable>
      <Text style={[type.rowTitle, { fontSize: 17 }]}>{formatMonthTitle(year, month, t.dates)}</Text>
      <Pressable
        onPress={onNext}
        disabled={atLatest}
        accessibilityLabel={t.history.nextMonth}
        style={({ pressed }) => [
          styles.monthArrow,
          (pressed || atLatest) && { opacity: atLatest ? 0.25 : 0.5 },
        ]}
      >
        <Ionicons name="chevron-forward" size={20} color={colors.text.primary} />
      </Pressable>
    </View>
  );
}

function HistoryPhone() {
  const { type } = useTheme();
  const { t } = useI18n();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { year, month, summary, days, isCurrentMonth, goPrevious, goNext } = useHistoryData();
  const [first, ...rest] = days;
  const refresh = usePullToRefresh();

  return (
    <ScreenBackground>
    <View
      style={{ flex: 1, paddingTop: insets.top }}
    >
      <ElasticScrollView
        style={{ flex: 1 }}
        {...refresh}
        contentContainerStyle={{
          padding: layout.screenPadding,
          paddingTop: 8,
          paddingBottom: 120,
          gap: 16,
        }}
      >
      <BackButton />
      <Text style={type.screenTitle}>{t.history.title}</Text>

      <MonthSwitcher
        year={year}
        month={month}
        atLatest={isCurrentMonth}
        onPrevious={goPrevious}
        onNext={goNext}
      />

      <TwoStatCard
        leftLabel={t.common.received}
        leftValue={summary.data?.income ?? 0}
        rightLabel={t.common.gave}
        rightValue={-(summary.data?.expense ?? 0)}
      />

      {summary.isLoading ? (
        <LoadingView />
      ) : days.length === 0 ? (
        <EmptyText text={t.history.emptyMonth} />
      ) : (
        <>
          {first ? (
            <ExpandedDayCard day={first} onPress={() => router.push(`/day/${first.date}`)} />
          ) : null}
          {rest.map((day) => (
            <DayRow key={day.date} day={day} onPress={() => router.push(`/day/${day.date}`)} />
          ))}
        </>
      )}
      </ElasticScrollView>
    </View>
    </ScreenBackground>
  );
}

function HistoryTablet() {
  const { colors, type } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { year, month, summary, days, isCurrentMonth, goPrevious, goNext } = useHistoryData();
  const [selectedDate, setSelectedDate] = useState<string>(todayIso());
  const selectedDay = days.find((d) => d.date === selectedDate);
  const dayTransactions = useDayTransactions(selectedDate);
  const refresh = usePullToRefresh();

  return (
    <ScreenBackground>
    <View style={{ flex: 1 }}>
      <View style={[styles.tabletHeader, { paddingTop: insets.top + 20, paddingHorizontal: layout.tabletScreenPadding }]}>
        <View>
          <BackButton />
          <Text style={type.screenTitle}>{t.history.title}</Text>
        </View>
        <TwoStatCard
          leftLabel={t.common.received}
          leftValue={summary.data?.income ?? 0}
          rightLabel={t.common.gave}
          rightValue={-(summary.data?.expense ?? 0)}
        />
      </View>

      <View style={{ flex: 1, flexDirection: 'row', gap: 24, padding: layout.tabletScreenPadding, paddingTop: 20 }}>
        <View style={{ flex: 5 }}>
          <MonthSwitcher
            year={year}
            month={month}
            atLatest={isCurrentMonth}
            onPrevious={goPrevious}
            onNext={goNext}
          />
          <ElasticScrollView
            showsVerticalScrollIndicator={false}
            style={{ marginTop: 12 }}
            {...refresh}
          >
            {days.length === 0 ? (
              <EmptyText text={t.history.emptyMonth} />
            ) : (
              <Card style={{ paddingHorizontal: 8, paddingVertical: 8 }}>
                {days.map((day, index) => {
                  const active = day.date === selectedDate;
                  return (
                    <View key={day.date}>
                      {index > 0 ? <Hairline /> : null}
                      <Pressable
                        onPress={() => setSelectedDate(day.date)}
                        style={[styles.tabletDayRow, active && styles.tabletDayRowActive]}
                      >
                        <Text style={[type.rowTitle, { fontSize: 16 }]}>
                          {formatDayTitle(day.date, t.dates)}
                        </Text>
                        <AmountText value={day.net} text={formatAmount(day.net)} size={16} />
                      </Pressable>
                    </View>
                  );
                })}
              </Card>
            )}
          </ElasticScrollView>
        </View>

        <View style={{ flex: 7 }}>
          <ElasticScrollView
            showsVerticalScrollIndicator={false}
            {...refresh}
            contentContainerStyle={{ flexGrow: 1 }}
          >
            <Card style={{ padding: 24 }}>
              <Text style={type.pageTitle}>{formatDayTitle(selectedDate, t.dates)}</Text>
              <Text style={[type.secondary, { marginTop: 4, marginBottom: 16 }]}>
                {daySubtitle(
                  selectedDate,
                  dayTransactions.data?.total ?? selectedDay?.count ?? 0,
                  t,
                )}
              </Text>
              <DayDetailView
                date={selectedDate}
                footer={
                  <PrimaryButton
                    title={`+ ${t.operation.newTitle}`}
                    onPress={() => router.push(`/new-operation?date=${selectedDate}`)}
                  />
                }
              />
            </Card>
          </ElasticScrollView>
        </View>
      </View>
    </View>
    </ScreenBackground>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  monthSwitcher: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.surface.glassStrong,
    borderRadius: radius.pill,
    paddingHorizontal: 8,
    height: 52,
  },
  monthArrow: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabletHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 24,
  },
  tabletDayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: layout.dayRowHeight,
    paddingHorizontal: 16,
    borderRadius: radius.md,
  },
  tabletDayRowActive: {
    backgroundColor: colors.surface.glassStrong,
  },
});
