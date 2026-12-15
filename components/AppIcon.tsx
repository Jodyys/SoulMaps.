import type { ComponentProps } from 'react';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { colors } from './styles';

export type IconName = ComponentProps<typeof Ionicons>['name'];
type FeatherName = ComponentProps<typeof Feather>['name'];

// Crisp uniform-stroke Feather vector icons replace the old AI-generated raster PNG tiles.
const featherMap: Partial<Record<IconName, FeatherName>> = {
  'people-outline': 'users',
  'navigate-outline': 'navigation',
  'location-outline': 'map-pin',
  pin: 'map-pin',
  'settings-outline': 'sliders',
  'person-add-outline': 'user-plus',
  person: 'user',
  'layers-outline': 'layers',
  'map-outline': 'map',
  add: 'plus',
  close: 'x',
  checkmark: 'check',
  'chevron-back': 'chevron-left',
  'chevron-forward': 'chevron-right',
  'chevron-down': 'chevron-down',
  'chevron-up': 'chevron-up',
  'arrow-back': 'arrow-left',
  'arrow-up': 'arrow-up',
  'arrow-down-circle-outline': 'arrow-down-circle',
  'arrow-up-circle-outline': 'arrow-up-circle',
  'notifications-outline': 'bell',
  'send-outline': 'send',
  send: 'send',
  'call-outline': 'phone',
  call: 'phone',
  heart: 'heart',
  'shield-checkmark-outline': 'shield',
  'shield-checkmark': 'shield',
  camera: 'camera',
  'camera-outline': 'camera',
  'copy-outline': 'copy',
  'refresh-outline': 'refresh-cw',
  'trash-outline': 'trash-2',
  'log-out-outline': 'log-out',
  'exit-outline': 'log-out',
  'home-outline': 'home',
  'eye-outline': 'eye',
  'eye-off-outline': 'eye-off',
  warning: 'alert-triangle',
  'information-circle-outline': 'info',
  'chatbubble-ellipses-outline': 'message-circle',
  'compass-outline': 'compass',
  'flag-outline': 'flag',
};

export function AppIcon({ name, size = 22, color = colors.ink }: { name: IconName; size?: number; color?: string }) {
  if (name === 'locate') return <MaterialIcons name="my-location" size={size} color={color} />;
  const feather = featherMap[name];
  if (feather) return <Feather name={feather} size={Math.round(size * 0.92)} color={color} />;
  return <Ionicons name={name} size={size} color={color} />;
}
