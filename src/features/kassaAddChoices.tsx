import { useMemo } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Card } from '../components/ui';
import { radius } from '../theme/tokens';
import { useTheme } from '../theme/theme';
import type { Palette } from '../theme/palettes';
import { useI18n } from '../i18n';

export function KassaAddChoices() {
  const { t } = useI18n();
  const router = useRouter();
  return (
    <>
      <Choice
        icon="swap-horizontal"
        title={t.operation.newTitle}
        description={t.kassaAdd.operationDescription}
        onPress={() => router.push('/new-operation')}
      />
      <Choice
        icon="wallet"
        title={t.kassaAdd.cashOnlyTitle}
        description={t.kassaAdd.cashOnlyDescription}
        onPress={() => router.push('/cash-entry')}
      />
    </>
  );
}

function Choice({
  icon,
  title,
  description,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  description: string;
  onPress: () => void;
}) {
  const { colors, type } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <Pressable onPress={onPress}>
      {({ pressed }) => (
        <Card style={[styles.choice, pressed && { opacity: 0.8 }]}>
          <View style={styles.iconWrap}>
            <Ionicons name={icon} size={22} color={colors.text.onAccent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[type.rowTitle, { fontSize: 17 }]}>{title}</Text>
            <Text style={[type.secondary, { marginTop: 4, lineHeight: 18 }]}>
              {description}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.text.tertiary} />
        </Card>
      )}
    </Pressable>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
  choice: {
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: radius.pill,
    backgroundColor: colors.accent.lime,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
