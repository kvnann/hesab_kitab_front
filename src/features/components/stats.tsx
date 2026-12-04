import { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AmountText, GlassCard } from '../../components/ui';
import { radius, spacing } from '../../theme/tokens';
import { formatAmount } from '../../utils/format';
import { useTheme } from '../../theme/theme';
import type { Palette } from '../../theme/palettes';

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

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  statRow: { flexDirection: 'row', gap: spacing.cardGap },
  statCard: {
    flex: 1,
    borderRadius: radius.lg,
    padding: spacing.card,
    gap: 6,
  },
});
