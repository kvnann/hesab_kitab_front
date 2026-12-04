import { useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import type { Translations } from '../../i18n';
import { useI18n } from '../../i18n';
import type { Palette } from '../../theme/palettes';
import { useTheme } from '../../theme/theme';
import { font, radius } from '../../theme/tokens';
import { MINUS, formatMoney } from '../../utils/format';
import type { WagonFields, WagonFigures, WagonFormError } from './model';

export type SetFields = (patch: Partial<WagonFields>) => void;

export function useWagonFields(initial: () => WagonFields): [WagonFields, SetFields] {
  const [fields, setFields] = useState(initial);
  return [fields, (patch) => setFields((current) => ({ ...current, ...patch }))];
}

export function formErrorText(error: WagonFormError, t: Translations): string {
  return t.wagonForm[error];
}

function signedMoney(value: number): string {
  if (value === 0) return formatMoney(0);
  return `${value > 0 ? '+' : MINUS}${formatMoney(Math.abs(value))}`;
}

export function DifferenceSummary({ figures }: { figures: WagonFigures }) {
  const { colors, type, scale } = useTheme();
  const { t } = useI18n();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { difference, customs } = figures;
  if (difference === null) return null;
  return (
    <View style={styles.summaryBox}>
      {customs !== null ? (
        <View style={styles.summaryRow}>
          <Text style={type.secondary}>{t.wagonForm.customs}</Text>
          <Text style={[type.secondary, { color: colors.semantic.negative }]}>
            {MINUS}
            {formatMoney(customs)}
          </Text>
        </View>
      ) : null}
      <View style={styles.summaryRow}>
        <Text style={type.secondary}>
          {customs !== null ? t.wagonForm.differenceAfterCustoms : t.wagonForm.differenceAuto}
        </Text>
        <Text
          style={[
            styles.difference,
            {
              fontSize: Math.round(17 * scale),
              color:
                difference > 0
                  ? colors.semantic.positive
                  : difference < 0
                    ? colors.semantic.negative
                    : colors.text.primary,
            },
          ]}
        >
          {signedMoney(difference)}
        </Text>
      </View>
    </View>
  );
}

const createStyles = (colors: Palette) =>
  StyleSheet.create({
    summaryBox: {
      backgroundColor: colors.surface.glassStrong,
      borderRadius: radius.md,
      paddingHorizontal: 16,
      paddingVertical: 14,
      gap: 8,
    },
    summaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    difference: {
      fontFamily: font.bold,
    },
  });
