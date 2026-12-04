import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Image, StyleSheet } from 'react-native';
import { captureScreen, releaseCapture } from 'react-native-view-shot';
import { useThemeStore } from '../theme/theme';

const CROSSFADE_MS = 380;

function switchInstantly() {
  const store = useThemeStore.getState();
  if (store.pendingScheme) store.setScheme(store.pendingScheme);
  store.clearPending();
}

export function ThemeTransition() {
  const pending = useThemeStore((state) => state.pendingScheme);
  const [snapshot, setSnapshot] = useState<string | null>(null);
  const [opacity] = useState(() => new Animated.Value(1));

  useEffect(() => {
    if (!pending) return;
    let cancelled = false;

    async function capture() {
      try {
        const reduceMotion = await AccessibilityInfo.isReduceMotionEnabled();
        if (reduceMotion) throw new Error('reduce motion');
        const uri = await captureScreen({ format: 'jpg', quality: 0.9, result: 'tmpfile' });
        if (cancelled) {
          releaseCapture(uri);
          return;
        }
        opacity.setValue(1);
        setSnapshot(uri);
      } catch {
        if (!cancelled) switchInstantly();
      }
    }

    void capture();
    return () => {
      cancelled = true;
    };
  }, [pending, opacity]);

  if (!snapshot) return null;

  function onSnapshotShown() {
    const uri = snapshot;
    requestAnimationFrame(() => {
      const store = useThemeStore.getState();
      if (store.pendingScheme) store.setScheme(store.pendingScheme);
      requestAnimationFrame(() =>
        Animated.timing(opacity, {
          toValue: 0,
          duration: CROSSFADE_MS,
          easing: Easing.inOut(Easing.quad),
          useNativeDriver: true,
        }).start(() => {
          if (uri) releaseCapture(uri);
          setSnapshot(null);
          useThemeStore.getState().clearPending();
        }),
      );
    });
  }

  return (
    <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, { opacity }]}>
      <Image
        source={{ uri: snapshot }}
        style={StyleSheet.absoluteFill}
        resizeMode="stretch"
        fadeDuration={0}
        onLoad={onSnapshotShown}
      />
    </Animated.View>
  );
}
