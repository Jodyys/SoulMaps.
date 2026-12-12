import type { ComponentProps } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from './styles';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function AppIcon({ name, size = 23, color = colors.deep }: { name: IconName; size?: number; color?: string }) {
  return <Ionicons name={name} size={size} color={color} />;
}
