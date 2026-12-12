import { Pressable, Text } from 'react-native';
import { styles } from './styles';

type Props = { label: string; onPress: () => void; disabled?: boolean; secondary?: boolean; compact?: boolean };

export function UiButton({ label, onPress, disabled, secondary, compact }: Props) {
  return <Pressable
    accessibilityRole="button"
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => [styles.button, secondary && styles.buttonSecondary, compact && styles.buttonCompact,
      disabled && styles.buttonDisabled, pressed && styles.buttonPressed]}
  ><Text style={[styles.buttonText, secondary && styles.buttonTextSecondary]}>{label}</Text></Pressable>;
}
