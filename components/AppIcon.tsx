import type { ComponentProps } from 'react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image, View } from 'react-native';
import { colors } from './styles';

export type IconName = ComponentProps<typeof Ionicons>['name'];

const atlas = require('../assets/soulmaps-icons.png');
const actionsAtlas = require('../assets/soulmaps-icons-actions.png');
const sosIcon = require('../assets/icon-sos.png');
const inviteIcon = require('../assets/icon-invite.png');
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
  // Generated single icons have different transparent margins; align their visible bounds.
  if (name === 'warning' || name === 'person-add-outline') {
    const sos = name === 'warning';
    const scale = sos ? 0.853 : 1.13;
    return <View style={{ width: size, height: size, overflow: 'hidden' }}>
      <Image source={sos ? sosIcon : inviteIcon} resizeMode="stretch" style={{ position: 'absolute', width: size * scale, height: size * scale, left: size * (sos ? 0.117 : -0.035), top: size * (sos ? 0.075 : -0.14), tintColor: color }} />
    </View>;
  }
  const cell = customIcons[name] || actionIcons[name];
  const cellSize = size * 0.86;
  if (cell) return <View style={{ width: size, height: size, overflow: 'hidden' }}>
    <Image source={customIcons[name] ? atlas : actionsAtlas} resizeMode="stretch" style={{ width: cellSize * 4, height: cellSize * 4, position: 'absolute', left: (size - cellSize) / 2 - cell[0] * cellSize, top: (size - cellSize) / 2 - cell[1] * cellSize, tintColor: color }} />
  </View>;
  return <Ionicons name={name} size={size} color={color} />;
}
