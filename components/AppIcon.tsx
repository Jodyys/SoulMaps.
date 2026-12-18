import type { ComponentProps } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { colors } from './styles';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function AppIcon({ name, size = 22, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  if (name === 'locate') return <MaterialIcons name="my-location" size={size} color={color} />;
  // The core map actions use one compact, cartographic family.
  if (name === 'compass-outline') return <MaterialCommunityIcons name="routes" size={size} color={color} />;
  if (name === 'compass') return <MaterialCommunityIcons name="map-marker-path" size={size} color={color} />;
  if (name === 'map-outline') return <MaterialCommunityIcons name="map-outline" size={size} color={color} />;
  if (name === 'navigate') return <MaterialCommunityIcons name="navigation-variant" size={size} color={color} />;
  if (name === 'navigate-outline') return <MaterialCommunityIcons name="navigation-variant-outline" size={size} color={color} />;
  return <Ionicons name={name} size={size} color={color} />;
}
