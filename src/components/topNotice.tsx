import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FullWindowOverlay } from 'react-native-screens';
import { hideNotice, useNoticeStore, type NoticeTone } from '../offline/notice';
import type { Palette } from '../theme/palettes';
import { useTheme } from '../theme/theme';
import { font, layout } from '../theme/tokens';
import { fadeColor } from '../theme/color';

function toneColor(tone: NoticeTone, colors: Palette): string {
  if (tone === 'danger') return colors.semantic.negative;
  if (tone === 'warning') return colors.semantic.warning;
  return colors.text.primary;
}

export function TopNotice() {
  if (Platform.OS !== 'ios') return <NoticeBanner />;
  return (
    <FullWindowOverlay>
      <NoticeBanner />
    </FullWindowOverlay>
  );
}

function NoticeBanner() {
  const { colors, scale } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  const notice = useNoticeStore((state) => state.notice);
  const visible = useNoticeStore((state) => state.visible);
  const [progress] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: visible ? 320 : 240,
      easing: visible ? Easing.out(Easing.cubic) : Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [visible, progress, notice?.id]);

  if (!notice) return null;

  function open() {
    hideNotice();
    router.push('/drafts');
  }

  const content = (
    <View style={styles.pill}>
      <Ionicons
        name={notice.icon}
        size={Math.round(18 * scale)}
        color={toneColor(notice.tone, colors)}
      />
      <View style={styles.texts}>
        <Text style={styles.title} numberOfLines={2}>
          {notice.title}
        </Text>
        {notice.message ? (
          <Text style={styles.message} numberOfLines={2}>
            {notice.message}
          </Text>
        ) : null}
      </View>
      {notice.opensDrafts ? (
        <Ionicons name="chevron-forward" size={16} color={colors.text.tertiary} />
      ) : null}
    </View>
  );

  return (
    <Animated.View
      pointerEvents={visible && notice.opensDrafts ? 'box-none' : 'none'}
      accessibilityLiveRegion="polite"
      style={[
        styles.wrap,
        {
          top: insets.top + 6,
          opacity: progress,
          transform: [
            {
              translateY: progress.interpolate({
                inputRange: [0, 1],
                outputRange: [-(insets.top + 80), 0],
              }),
            },
          ],
        },
      ]}
    >
      {notice.opensDrafts ? (
        <Pressable
          onPress={open}
          accessibilityRole="button"
          accessibilityLabel={notice.title}
          style={({ pressed }) => pressed && { opacity: 0.8 }}
        >
          {content}
        </Pressable>
      ) : (
        <View accessibilityRole="alert">{content}</View>
      )}
    </Animated.View>
  );
}

function createStyles(colors: Palette, scale: number) {
  return StyleSheet.create({
    wrap: {
      position: 'absolute',
      left: 0,
      right: 0,
      alignItems: 'center',
      paddingHorizontal: layout.screenPadding,
      zIndex: 1000,
      elevation: 1000,
    },
    pill: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      maxWidth: 480,
      paddingVertical: Math.round(10 * scale),
      paddingHorizontal: Math.round(16 * scale),
      borderRadius: 22,
      backgroundColor: colors.tabBar.background,
      borderWidth: layout.hairline,
      borderColor: colors.tabBar.materialEdge,
      ...Platform.select({
        ios: {
          boxShadow: [
            { offsetX: 0, offsetY: 6, blurRadius: 32, color: fadeColor(colors.tabBar.shadow, 0.25) },
          ],
        },
        default: {},
      }),
    },
    texts: { flexShrink: 1, gap: 2 },
    title: {
      fontSize: Math.round(14 * scale),
      fontFamily: font.semibold,
      color: colors.text.primary,
    },
    message: {
      fontSize: Math.round(12 * scale),
      fontFamily: font.regular,
      color: colors.text.secondary,
    },
  });
}
