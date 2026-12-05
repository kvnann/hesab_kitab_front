import type { ComponentProps } from 'react';
import type { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';

export type IoniconName = ComponentProps<typeof Ionicons>['name'];

export type AvatarIcon =
  | ComponentProps<typeof MaterialCommunityIcons>['name']
  | { ionicon: IoniconName };

export const WAGON_ICON = { active: 'bus', inactive: 'bus-outline' } as const satisfies Record<
  string,
  IoniconName
>;

export const WAGON_AVATAR_ICON: AvatarIcon = { ionicon: WAGON_ICON.active };
