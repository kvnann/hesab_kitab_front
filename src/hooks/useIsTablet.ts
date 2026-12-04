import { useWindowDimensions } from 'react-native';
import { layout } from '../theme/tokens';

export function useIsTablet(): boolean {
  const { width } = useWindowDimensions();
  return width >= layout.tabletBreakpoint;
}
