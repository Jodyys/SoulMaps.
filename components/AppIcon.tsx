import type { ComponentProps } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { colors } from './styles';

export type IconName = ComponentProps<typeof Ionicons>['name'];
type CommunityName = ComponentProps<typeof MaterialCommunityIcons>['name'];

const iconMap: Partial<Record<IconName, CommunityName>> = {
  'compass-outline': 'routes',
  compass: 'map-marker-path',
  'map-outline': 'map-outline',
  map: 'map',
  navigate: 'navigation-variant',
  'navigate-outline': 'navigation-variant-outline',
  'person-add-outline': 'account-multiple-plus-outline',
  'people-outline': 'account-group-outline',
  people: 'account-group',
  'person-circle-outline': 'account-circle-outline',
  'person-circle': 'account-circle',
  'location-outline': 'map-marker-outline',
  location: 'map-marker',
  'settings-outline': 'cog-outline',
  'settings': 'cog',
  'layers-outline': 'layers-outline',
  'notifications-outline': 'bell-outline',
  'home': 'home-outline',
  'school': 'school-outline',
  'heart': 'heart-outline',
  'heart-outline': 'heart-outline',
  'shield-checkmark': 'shield-check-outline',
  'shield-checkmark-outline': 'shield-check-outline',
  'send-outline': 'send-outline',
  'call-outline': 'phone-outline',
};

export function AppIcon({ name, size = 22, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  if (name === 'locate') return <MaterialIcons name="my-location" size={size} color={color} />;
  const mapped = iconMap[name];
  if (mapped) return <MaterialCommunityIcons name={mapped} size={size} color={color} />;
  return <Ionicons name={name} size={size} color={color} />;
}
