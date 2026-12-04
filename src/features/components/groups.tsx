import { Children, Fragment, isValidElement, useMemo, type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { font, layout, motion, radius, spacing } from '../../theme/tokens';
import { useTheme } from '../../theme/theme';
import type { Palette } from '../../theme/palettes';
import { createSharedStyles } from './sharedStyles';

const GROUP_ROW_INSET = 10;

const GROUP_ROW_TABLET_EXTRA_VERTICAL = 6;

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

export function useGroupRowPadding() {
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

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  ...createSharedStyles(colors),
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
  dateHeader: {
    flexShrink: 1,
    fontSize: 15,
    fontFamily: font.semibold,
    color: colors.text.primary,
  },
});
