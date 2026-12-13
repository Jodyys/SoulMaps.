import type { ComponentProps } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'react-native';
import { colors } from './styles';

export type IconName = ComponentProps<typeof Ionicons>['name'];

const primaryTiles = [
  [require('../assets/icon-tiles/primary-0-0.png'), require('../assets/icon-tiles/primary-0-1.png'), require('../assets/icon-tiles/primary-0-2.png'), require('../assets/icon-tiles/primary-0-3.png')],
  [require('../assets/icon-tiles/primary-1-0.png'), require('../assets/icon-tiles/primary-1-1.png'), require('../assets/icon-tiles/primary-1-2.png'), require('../assets/icon-tiles/primary-1-3.png')],
  [require('../assets/icon-tiles/primary-2-0.png'), require('../assets/icon-tiles/primary-2-1.png'), require('../assets/icon-tiles/primary-2-2.png'), require('../assets/icon-tiles/primary-2-3.png')],
  [require('../assets/icon-tiles/primary-3-0.png'), require('../assets/icon-tiles/primary-3-1.png'), require('../assets/icon-tiles/primary-3-2.png'), require('../assets/icon-tiles/primary-3-3.png')],
];
const actionTiles = [
  [require('../assets/icon-tiles/actions-0-0.png'), require('../assets/icon-tiles/actions-0-1.png'), require('../assets/icon-tiles/actions-0-2.png'), require('../assets/icon-tiles/actions-0-3.png')],
  [require('../assets/icon-tiles/actions-1-0.png'), require('../assets/icon-tiles/actions-1-1.png'), require('../assets/icon-tiles/actions-1-2.png'), require('../assets/icon-tiles/actions-1-3.png')],
  [require('../assets/icon-tiles/actions-2-0.png'), require('../assets/icon-tiles/actions-2-1.png'), require('../assets/icon-tiles/actions-2-2.png'), require('../assets/icon-tiles/actions-2-3.png')],
  [require('../assets/icon-tiles/actions-3-0.png'), require('../assets/icon-tiles/actions-3-1.png'), require('../assets/icon-tiles/actions-3-2.png'), require('../assets/icon-tiles/actions-3-3.png')],
];
const sosIcon = require('../assets/icon-tiles/icon-sos.png');
const inviteIcon = require('../assets/icon-tiles/icon-invite.png');
const customIcons: Partial<Record<IconName, [number, number]>> = {
  people: [0, 0], 'people-outline': [0, 0],
  navigate: [1, 0],
  location: [2, 0], 'location-outline': [2, 0], pin: [2, 0],
  settings: [3, 0], 'settings-outline': [3, 0],
  locate: [1, 1],
  'layers-outline': [2, 1], 'map-outline': [2, 1],
  'navigate-outline': [0, 2],
  'battery-half-outline': [1, 2], 'battery-dead-outline': [1, 2], 'battery-charging-outline': [1, 2],
  'notifications-outline': [2, 2],
  'call-outline': [3, 2],
  'logo-whatsapp': [0, 3],
  heart: [1, 3],
  'shield-checkmark-outline': [2, 3], 'shield-checkmark': [2, 3],
  'car-outline': [3, 3], car: [3, 3],
};
const actionIcons: Partial<Record<IconName, [number, number]>> = {
  'flag-outline': [0, 0],
  send: [1, 0], 'send-outline': [1, 0],
  camera: [2, 0], 'camera-outline': [2, 0],
  'copy-outline': [3, 0],
  'arrow-down-circle-outline': [0, 1],
  'arrow-up-circle-outline': [1, 1],
  'pause-circle-outline': [2, 1],
  'refresh-outline': [3, 1],
  'trash-outline': [0, 2],
  'code-outline': [1, 2],
  'arrow-back': [2, 2],
  'checkmark-circle-outline': [3, 2], 'checkmark-circle': [3, 2],
  'exit-outline': [0, 3], 'log-out-outline': [0, 3],
  'chatbubble-ellipses-outline': [1, 3],
  'compass-outline': [2, 3],
  add: [3, 3],
};

export function AppIcon({ name, size = 23, color = colors.deep }: { name: IconName; size?: number; color?: string }) {
  if (name === 'warning' || name === 'person-add-outline') return <Image source={name === 'warning' ? sosIcon : inviteIcon} resizeMode="contain" style={{ width: size, height: size, tintColor: color }} />;
  const primaryCell = customIcons[name];
  if (primaryCell) return <Image source={primaryTiles[primaryCell[1]][primaryCell[0]]} resizeMode="contain" style={{ width: size, height: size, tintColor: color }} />;
  const actionCell = actionIcons[name];
  if (actionCell) return <Image source={actionTiles[actionCell[1]][actionCell[0]]} resizeMode="contain" style={{ width: size, height: size, tintColor: color }} />;
  return <Ionicons name={name} size={size} color={color} />;
}
