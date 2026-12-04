import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '../theme/theme';
import type { Palette } from '../theme/palettes';
import { SHOW_BACKGROUND_BUBBLES } from '../theme/tokens';

const GLOW_SIZE = 320;

export function ScreenBackground({ children }: { children: ReactNode }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <View style={styles.root}>
      <LinearGradient
        colors={[colors.bg.gradientTop, colors.bg.gradientBottom]}
        locations={[0, 0.45]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
      {SHOW_BACKGROUND_BUBBLES ? <View style={styles.glow} pointerEvents="none" /> : null}
      {children}
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg.base },
  glow: {
    position: 'absolute',
    top: -140,
    right: -120,
    width: GLOW_SIZE,
    height: GLOW_SIZE,
    borderRadius: GLOW_SIZE / 2,
    backgroundColor: colors.accent.glow,
  },
});
