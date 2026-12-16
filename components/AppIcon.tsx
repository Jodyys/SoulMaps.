import type { ComponentProps } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { colors } from './styles';

export type IconName = ComponentProps<typeof Ionicons>['name'];

// Filled/outline Ionicons give tactile weight and active-state clarity without thin-stroke Feather/Lucide sameness.
export function AppIcon({ name, size = 22, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  if (name === 'locate') return <MaterialIcons name="my-location" size={size} color={color} />;
  return <Ionicons name={name} size={size} color={color} />;
}
