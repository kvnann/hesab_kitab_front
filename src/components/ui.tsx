import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { ReactNode, Ref, useMemo } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
  ViewStyle,
  type TextInputInstance,
} from 'react-native';
import { font, layout, radius, spacing } from '../theme/tokens';
import { amountTone, initialOf } from '../utils/format';
import { PressScale, lightHaptic } from './press';
import { useTheme } from '../theme/theme';
import type { Palette } from '../theme/palettes';
import { useI18n } from '../i18n';
import type { AvatarIcon } from '../theme/icons';

const HERO_SHAPE = 190;

export function GlassCard({
  children,
  style,
  blur = false,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  blur?: boolean;
}) {
  const { colors, scale, scheme } = useTheme();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  if (blur) {
    return (
      <BlurView
        intensity={20}
        tint={scheme === 'light' ? 'light' : 'dark'}
        style={[styles.card, styles.clip, style]}
      >
        {children}
      </BlurView>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export const Card = GlassCard;

export function AmountText({
  value,
  text,
  size = 16,
  bold = true,
  shrink = false,
}: {
  value: number;
  text: string;
  size?: number;
  bold?: boolean;
  shrink?: boolean;
}) {
  const { colors, type, scale } = useTheme();
  const tone = amountTone(value);
  const color =
    tone === 'income'
      ? colors.semantic.positive
      : tone === 'expense'
        ? colors.semantic.negative
        : colors.text.tertiary;
  return (
    <Text
      numberOfLines={1}
      adjustsFontSizeToFit={shrink}
      minimumFontScale={0.6}
      style={{
        color,
        fontSize: Math.round(size * scale),
        fontFamily: bold ? font.bold : font.regular,
        ...type.numeric,
      }}
    >
      {text}
    </Text>
  );
}

export function Avatar({
  name,
  size = layout.avatar,
  textSize = size * 0.4,
  icon,
}: {
  name: string;
  size?: number;
  textSize?: number;
  icon?: AvatarIcon;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.surface.avatar,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {typeof icon === 'object' ? (
        <Ionicons
          name={icon.ionicon}
          size={size * 0.5}
          color={colors.text.primary}
          accessibilityLabel={name}
        />
      ) : icon ? (
        <MaterialCommunityIcons
          name={icon}
          size={size * 0.55}
          color={colors.text.primary}
          accessibilityLabel={name}
        />
      ) : (
        <Text
          style={{
            color: colors.text.primary,
            fontFamily: font.semibold,
            fontSize: textSize,
          }}
        >
          {initialOf(name)}
        </Text>
      )}
    </View>
  );
}

export function Chip({
  label,
  tone = 'yellow',
  style,
}: {
  label: string;
  tone?: 'yellow' | 'lime' | 'coral' | 'onHero';
  style?: StyleProp<ViewStyle>;
}) {
  const { colors, scale } = useTheme();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  const palette = {
    yellow: { bg: colors.accent.yellow, fg: colors.text.onAccent },
    lime: { bg: colors.accent.limeSoft, fg: colors.semantic.positive },
    coral: { bg: colors.semantic.negativeSoft, fg: colors.semantic.negative },
    onHero: { bg: colors.onHero.pill, fg: colors.text.primary },
  }[tone];
  return (
    <View style={[styles.chip, { backgroundColor: palette.bg }, style]}>
      <Text style={{ color: palette.fg, fontSize: 12, fontFamily: font.semibold }}>
        {label}
      </Text>
    </View>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  activeColors,
  variant = 'accent',
}: {
  options: { value: T; label: string }[];
  value: T | null;
  onChange: (value: T) => void;
  activeColors?: Partial<Record<T, string>>;
  variant?: 'accent' | 'subtle';
}) {
  const { colors, scale, isTablet } = useTheme();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  const subtle = variant === 'subtle';
  return (
    <View style={[styles.segmentTrack, subtle && styles.segmentTrackSubtle]}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => {
              lightHaptic();
              onChange(option.value);
            }}
            style={[
              styles.segment,
              subtle && styles.segmentSubtle,
              subtle && isTablet && styles.segmentSubtleTablet,
              active && (subtle ? styles.segmentActiveSubtle : styles.segmentActive),
            ]}
          >
            <Text
              style={{
                fontSize: subtle ? (isTablet ? 16 : 13) : 15,
                fontFamily: active ? font.semibold : font.regular,
                color: active
                  ? (activeColors?.[option.value] ??
                    (subtle ? colors.text.primary : colors.control.onSelected))
                  : subtle
                    ? colors.text.secondary
                    : colors.text.primary,
              }}
            >
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function PrimaryButton({
  title,
  onPress,
  disabled,
  loading,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  const { colors, scale } = useTheme();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  return (
    <PressScale
      onPress={onPress}
      disabled={disabled || loading}
      haptic
      style={[styles.primaryButton, (disabled || loading) && { opacity: 0.5 }]}
    >
      {loading ? (
        <ActivityIndicator color={colors.control.onPrimary} />
      ) : (
        <Text style={styles.primaryButtonText}>{title}</Text>
      )}
    </PressScale>
  );
}

export function SecondaryButton({
  title,
  onPress,
  disabled,
  tone = 'default',
  icon,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
  tone?: 'default' | 'danger';
  icon?: keyof typeof Ionicons.glyphMap;
}) {
  const { colors, scale } = useTheme();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  const color = tone === 'danger' ? colors.semantic.negative : colors.text.primary;
  return (
    <PressScale
      onPress={onPress}
      disabled={disabled}
      style={[styles.secondaryButton, disabled && { opacity: 0.5 }]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {icon ? <Ionicons name={icon} size={18} color={color} /> : null}
        <Text style={{ color, fontSize: 16, fontFamily: font.semibold }}>{title}</Text>
      </View>
    </PressScale>
  );
}

export function IconButton({
  icon,
  onPress,
  accessibilityLabel,
  tone = 'default',
  mark,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  accessibilityLabel: string;
  tone?: 'default' | 'danger';
  mark?: string;
}) {
  const { colors, scale } = useTheme();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  return (
    <PressScale
      onPress={onPress}
      haptic
      accessibilityLabel={accessibilityLabel}
      style={styles.iconButton}
    >
      <Ionicons
        name={icon}
        size={22}
        color={tone === 'danger' ? colors.semantic.negative : colors.text.primary}
      />
      {mark ? (
        <Text style={[styles.iconButtonMark, { color: colors.semantic.warning }]}>{mark}</Text>
      ) : null}
    </PressScale>
  );
}

export const CircleButton = IconButton;

export function BackButton() {
  const { colors, scale } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  const router = useRouter();
  return (
    <PressScale
      onPress={() => router.back()}
      accessibilityLabel={t.common.back}
      style={[styles.iconButton, { marginBottom: 8 }]}
    >
      <Ionicons name="chevron-back" size={22} color={colors.text.primary} />
    </PressScale>
  );
}

export function PageHeader({
  title,
  subtitle,
  right,
  back,
  titleColor,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
  back?: boolean;
  titleColor?: string;
}) {
  const { colors, type, scale } = useTheme();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  return (
    <View style={{ marginBottom: spacing.cardGap }}>
      {back ? <BackButton /> : null}
      <View style={styles.rowBetween}>
        <View style={{ flex: 1 }}>
          <Text style={[type.screenTitle, titleColor ? { color: titleColor } : null]} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[type.subtitle, { marginTop: 4 }]} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {right}
      </View>
    </View>
  );
}

export function SectionHeader({ title, trailing }: { title: string; trailing?: string }) {
  const { colors, type, scale } = useTheme();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  return (
    <View style={styles.rowBetween}>
      <Text style={type.sectionLabel}>{title}</Text>
      {trailing ? <Text style={type.subtitle}>{trailing}</Text> : null}
    </View>
  );
}

export function FormField({
  label,
  style,
  ref,
  ...inputProps
}: TextInputProps & { label?: string; style?: ViewStyle; ref?: Ref<TextInputInstance> }) {
  const { colors, type, scale } = useTheme();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  return (
    <View style={[{ flex: 1 }, style]}>
      {label ? <Text style={[type.label, { marginBottom: 8 }]}>{label}</Text> : null}
      <TextInput
        ref={ref}
        accessibilityLabel={label ?? inputProps.placeholder}
        placeholderTextColor={colors.text.tertiary}
        selectionColor={colors.accent.lime}
        {...inputProps}
        style={styles.input}
      />
    </View>
  );
}

export function SearchInput({
  value,
  onChangeText,
  placeholder,
  onFocus,
  onBlur,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  onFocus?: () => void;
  onBlur?: () => void;
}) {
  const { colors, scale } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  return (
    <View style={styles.searchField}>
      <Ionicons name="search" size={18} color={colors.text.tertiary} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.text.tertiary}
        selectionColor={colors.accent.lime}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        clearButtonMode="never"
        onFocus={onFocus}
        onBlur={onBlur}
        style={styles.searchInput}
      />
      {value.length > 0 ? (
        <Pressable
          onPress={() => onChangeText('')}
          accessibilityLabel={t.common.clearSearch}
          hitSlop={8}
        >
          <Ionicons name="close-circle" size={18} color={colors.text.tertiary} />
        </Pressable>
      ) : null}
    </View>
  );
}

export const SearchField = SearchInput;

export function Checkbox({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint?: string;
  value: boolean;
  onChange: (value: boolean) => void;
}) {
  const { colors, type, scale } = useTheme();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  return (
    <Pressable
      onPress={() => {
        lightHaptic();
        onChange(!value);
      }}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: value }}
      style={({ pressed }) => [pressed && { opacity: 0.7 }]}
    >
      <View style={{ flexDirection: 'row', gap: 12, alignItems: 'center' }}>
        <View style={[styles.checkbox, value && styles.checkboxOn]}>
          {value ? (
            <Ionicons name="checkmark" size={16} color={colors.control.onPrimary} />
          ) : null}
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[type.body, { fontFamily: value ? font.semibold : font.regular }]}>
            {label}
          </Text>
          {hint ? <Text style={[type.caption, { marginTop: 2 }]}>{hint}</Text> : null}
        </View>
      </View>
    </Pressable>
  );
}

export function HeroCard({ children }: { children: ReactNode }) {
  const { colors, scale } = useTheme();
  const styles = useMemo(() => createStyles(colors, scale), [colors, scale]);
  return (
    <LinearGradient
      colors={[...colors.heroGradient]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={styles.hero}
    >
      <View style={styles.heroShape} pointerEvents="none" />
      {children}
    </LinearGradient>
  );
}

export function Hairline() {
  const { colors } = useTheme();
  return <View style={{ height: layout.hairline, backgroundColor: colors.surface.border }} />;
}

export function LoadingView() {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', padding: 40 }}>
      <ActivityIndicator color={colors.accent.lime} />
    </View>
  );
}

export function EmptyText({ text }: { text: string }) {
  const { type } = useTheme();
  return (
    <Text style={[type.secondary, { textAlign: 'center', paddingVertical: 28 }]}>
      {text}
    </Text>
  );
}

export function HeaderPill({
  icon,
  label,
  onPress,
  tone = 'default',
  iconOnly = false,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  onPress: () => void;
  tone?: 'default' | 'danger';
  iconOnly?: boolean;
}) {
  const { colors } = useTheme();
  const color = tone === 'danger' ? colors.semantic.negative : colors.text.primary;
  return (
    <PressScale
      onPress={onPress}
      haptic
      accessibilityLabel={label}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        height: 48,
        minWidth: 48,
        paddingHorizontal: iconOnly ? 0 : 22,
        borderRadius: radius.pill,
        backgroundColor: colors.surface.glass,
        borderWidth: layout.hairline,
        borderColor: colors.surface.border,
      }}
    >
      <Ionicons name={icon} size={tone === 'danger' ? 20 : 22} color={color} />
      {iconOnly ? null : (
        <Text style={{ fontSize: 16, fontFamily: font.semibold, color }}>{label}</Text>
      )}
    </PressScale>
  );
}

export function DetailPlaceholder({
  icon,
  text,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  text: string;
}) {
  const { colors, type } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14, padding: 32 }}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: colors.surface.glass,
          borderWidth: layout.hairline,
          borderColor: colors.surface.border,
        }}
      >
        <Ionicons name={icon} size={28} color={colors.text.tertiary} />
      </View>
      <Text style={[type.secondary, { textAlign: 'center', maxWidth: 340 }]}>{text}</Text>
    </View>
  );
}

const createStyles = (colors: Palette, scale: number) =>
  StyleSheet.create({
  card: {
    backgroundColor: colors.surface.glass,
    borderRadius: radius.md,
    borderWidth: layout.hairline,
    borderColor: colors.surface.border,
  },
  clip: { overflow: 'hidden' },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chip: {
    borderRadius: radius.pill,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignSelf: 'flex-start',
  },
  segmentTrack: {
    flexDirection: 'row',
    backgroundColor: colors.surface.glassStrong,
    borderRadius: radius.pill,
    padding: 4,
  },
  segment: {
    flex: 1,
    height: 44,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentActive: { backgroundColor: colors.control.selected },
  segmentTrackSubtle: { backgroundColor: colors.segment.track, padding: 3 },
  segmentSubtle: { height: 30 },
  segmentSubtleTablet: { height: 42 },
  segmentActiveSubtle: {
    backgroundColor: colors.segment.active,
    ...Platform.select({
      ios: {
        boxShadow: [{ offsetX: 0, offsetY: 1, blurRadius: 8, color: 'rgba(0,0,0,0.08)' }],
      },
      default: {},
    }),
  },
  primaryButton: {
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.control.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    color: colors.control.onPrimary,
    fontSize: Math.round(17 * scale),
    fontFamily: font.bold,
  },
  secondaryButton: {
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.surface.glassStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonMark: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    textAlign: 'center',
    textAlignVertical: 'center',
    lineHeight: layout.iconButton + 2,
    fontSize: 11,
    fontFamily: font.bold,
  },
  iconButton: {
    width: layout.iconButton,
    height: layout.iconButton,
    borderRadius: layout.iconButton / 2,
    backgroundColor: colors.surface.glassStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    height: layout.searchHeight,
    borderRadius: radius.pill,
    borderWidth: layout.hairline,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.glass,
    paddingHorizontal: 18,
    fontSize: Math.round(16 * scale),
    fontFamily: font.regular,
    color: colors.text.primary,
  },
  searchField: {
    height: layout.searchHeight,
    borderRadius: radius.pill,
    borderWidth: layout.hairline,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.glass,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: Math.round(16 * scale),
    fontFamily: font.regular,
    color: colors.text.primary,
    padding: 0,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: radius.sm,
    borderWidth: 1.5,
    borderColor: colors.surface.border,
    backgroundColor: colors.surface.glass,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxOn: {
    backgroundColor: colors.control.primary,
    borderColor: colors.control.primary,
  },
  hero: {
    borderRadius: radius.xl,
    padding: spacing.hero,
    overflow: 'hidden',
  },
  heroShape: {
    position: 'absolute',
    right: -56,
    top: -56,
    width: HERO_SHAPE,
    height: HERO_SHAPE,
    borderRadius: HERO_SHAPE / 2,
    backgroundColor: colors.onHero.shape,
  },
});
