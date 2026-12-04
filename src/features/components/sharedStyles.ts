import { StyleSheet } from 'react-native';
import { font, layout } from '../../theme/tokens';
import type { Palette } from '../../theme/palettes';

export const createSharedStyles = (colors: Palette) =>
  StyleSheet.create({
  txRow: {
    minHeight: layout.listRowHeight,
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
  },
  swipeActions: { flexDirection: 'row' },
  swipeAction: {
    width: 88,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingHorizontal: 4,
  },
  swipeActionText: {
    fontFamily: font.semibold,
    fontSize: 11,
    textAlign: 'center',
  },
  hint: {
    fontSize: 12,
    fontFamily: font.regular,
    color: colors.text.tertiary,
    textAlign: 'center',
  },
});
