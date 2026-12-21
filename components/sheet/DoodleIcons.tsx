import { useEffect, useRef } from 'react';
import { Animated, Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import LottieView from 'lottie-react-native';
import { useReducedMotion } from '../../lib/useReducedMotion';

const SPARK_LOTTIE = require('../../assets/lottie-spark.json');

export type DoodleName =
  | 'safe'
  | 'love'
  | 'careful'
  | 'otw'
  | 'call'
  | 'work'
  | 'road'
  | 'rest'
  | 'busy'
  | 'trip'
  | 'reminder'
  | 'chat'
  | 'pin';

const TEAL = '#0E7C6B';
const CORAL = '#EE6B58';
const AMBER = '#D99B26';

export function AvatarSparks() {
  return (
    <Svg width={18} height={18} viewBox="0 0 20 20" fill="none" style={{ position: 'absolute', top: -6, right: -6 }}>
      <Path d="M4 13L5.5 7.5" stroke={TEAL} strokeWidth={2} strokeLinecap="round" />
      <Path d="M9.5 14L14 9.5" stroke={TEAL} strokeWidth={2} strokeLinecap="round" />
      <Path d="M12.5 17.5L17.5 16" stroke={TEAL} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function DoodleIcon({ name, size = 28 }: { name: DoodleName; size?: number }) {
  switch (name) {
    case 'safe':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <Path d="M16 4L6 8.2V15.5C6 21.8 10.3 26.6 16 28.5C21.7 26.6 26 21.8 26 15.5V8.2L16 4Z" fill="#E8F6F2" stroke={TEAL} strokeWidth={2.2} strokeLinejoin="round" />
          <Path d="M11.8 16.2L14.8 19.2L20.5 13.2" stroke={TEAL} strokeWidth={2.3} strokeLinecap="round" strokeLinejoin="round" />
        </Svg>
      );
    case 'love':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <Path d="M15.5 26.5C15.5 26.5 5.5 20.5 5.5 13.2C5.5 9.8 8.2 7.2 11.4 7.2C13.3 7.2 14.9 8.2 15.5 9.5C16.1 8.2 17.7 7.2 19.6 7.2C22.8 7.2 25.5 9.8 25.5 13.2C25.5 20.5 15.5 26.5 15.5 26.5Z" fill={CORAL} />
          <Path d="M23.5 5.5L25 3" stroke={CORAL} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M26.5 7.5L29 6.5" stroke={CORAL} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M27 11L29.5 11.5" stroke={CORAL} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
      );
    case 'careful':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <Path d="M14.3 6.2C15.1 4.8 16.9 4.8 17.7 6.2L27.3 23.2C28.1 24.6 27.1 26.4 25.5 26.4H6.5C4.9 26.4 3.9 24.6 4.7 23.2L14.3 6.2Z" fill="#FEF6E6" stroke={AMBER} strokeWidth={2.1} strokeLinejoin="round" />
          <Path d="M16 12.2V18.2" stroke={AMBER} strokeWidth={2.3} strokeLinecap="round" />
          <Circle cx={16} cy={22.2} r={1.4} fill={AMBER} />
        </Svg>
      );
    case 'otw':
      return (
        <Svg width={size} height={size} viewBox="0 0 34 32" fill="none">
          <Path d="M5 17.5L7.8 11.5C8.3 10.4 9.4 9.8 10.6 9.8H18.4C19.6 9.8 20.7 10.4 21.2 11.5L24 17.5" stroke={TEAL} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" />
          <Rect x={3.5} y={17} width={22} height={7} rx={3} fill="#E8F6F2" stroke={TEAL} strokeWidth={2.1} />
          <Circle cx={8.5} cy={24.2} r={2.3} fill="#FFFFFF" stroke={TEAL} strokeWidth={2} />
          <Circle cx={20.5} cy={24.2} r={2.3} fill="#FFFFFF" stroke={TEAL} strokeWidth={2} />
          <Path d="M27.5 12.5L30.5 11.5" stroke={TEAL} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M28.5 16.5H31.5" stroke={TEAL} strokeWidth={1.8} strokeLinecap="round" />
          <Path d="M27.5 20.5L30.5 21.5" stroke={TEAL} strokeWidth={1.8} strokeLinecap="round" />
        </Svg>
      );
    case 'call':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <Path d="M9.5 5.5C10.5 5.2 11.6 5.6 12.1 6.5L13.8 9.8C14.2 10.6 14 11.6 13.3 12.2L11.7 13.5C12.7 15.8 14.6 17.7 16.9 18.7L18.2 17.1C18.8 16.4 19.8 16.2 20.6 16.6L23.9 18.3C24.8 18.8 25.2 19.9 24.9 20.9L24.1 23.6C23.8 24.7 22.8 25.5 21.6 25.5C13.5 25.5 6.5 18.5 6.5 10.4C6.5 9.2 7.3 8.2 8.4 7.9L9.5 5.5Z" fill="#E8F6F2" stroke={TEAL} strokeWidth={2.1} strokeLinejoin="round" />
        </Svg>
      );
    case 'work':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <Path d="M12 10V7.8C12 6.8 12.8 6 13.8 6H18.2C19.2 6 20 6.8 20 7.8V10" stroke={TEAL} strokeWidth={2.1} strokeLinecap="round" />
          <Rect x={5} y={10} width={22} height={15.5} rx={3.5} fill="#E8F6F2" stroke={TEAL} strokeWidth={2.1} />
          <Path d="M5.5 16.5H26.5" stroke={TEAL} strokeWidth={1.8} />
          <Rect x={14} y={14.8} width={4} height={3.4} rx={1} fill={TEAL} />
        </Svg>
      );
    case 'road':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <Path d="M6.5 17.5L9.2 11.5C9.7 10.4 10.8 9.8 12 9.8H20C21.2 9.8 22.3 10.4 22.8 11.5L25.5 17.5" stroke={TEAL} strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round" />
          <Rect x={4.5} y={17} width={23} height={7} rx={3} fill="#E8F6F2" stroke={TEAL} strokeWidth={2.1} />
          <Circle cx={10} cy={24.2} r={2.3} fill="#FFFFFF" stroke={TEAL} strokeWidth={2} />
          <Circle cx={22} cy={24.2} r={2.3} fill="#FFFFFF" stroke={TEAL} strokeWidth={2} />
        </Svg>
      );
    case 'rest':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <Path d="M11 8.5C11 6.8 12.2 6.8 12.2 5" stroke={CORAL} strokeWidth={1.9} strokeLinecap="round" />
          <Path d="M15.5 8.5C15.5 6.8 16.7 6.8 16.7 5" stroke={CORAL} strokeWidth={1.9} strokeLinecap="round" />
          <Path d="M20 8.5C20 6.8 21.2 6.8 21.2 5" stroke={CORAL} strokeWidth={1.9} strokeLinecap="round" />
          <Path d="M7 12.5H22.5V18.5C22.5 22.2 19.5 25 15.8 25H13.7C10 25 7 22.2 7 18.5V12.5Z" fill="#FEF0EC" stroke={CORAL} strokeWidth={2.1} strokeLinejoin="round" />
          <Path d="M22.5 14H24.8C26.2 14 27.2 15 27.2 16.4C27.2 17.8 26.2 18.8 24.8 18.8H22.5" stroke={CORAL} strokeWidth={2.1} strokeLinecap="round" />
          <Path d="M6.5 27H23" stroke={CORAL} strokeWidth={2} strokeLinecap="round" />
        </Svg>
      );
    case 'busy':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <Circle cx={16} cy={16} r={11} fill="#E8F6F2" stroke={TEAL} strokeWidth={2.2} />
          <Path d="M13 11.5V20.5" stroke={TEAL} strokeWidth={2.4} strokeLinecap="round" />
          <Path d="M19 11.5V20.5" stroke={TEAL} strokeWidth={2.4} strokeLinecap="round" />
        </Svg>
      );
    case 'trip':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <Path d="M9 17C9 17 5 13.5 5 10.5C5 8.3 6.8 6.5 9 6.5C11.2 6.5 13 8.3 13 10.5C13 13.5 9 17 9 17Z" fill="#E8F6F2" stroke={TEAL} strokeWidth={2} strokeLinejoin="round" />
          <Circle cx={9} cy={10.5} r={1.4} fill={TEAL} />
          <Path d="M23 25C23 25 19 21.5 19 18.5C19 16.3 20.8 14.5 23 14.5C25.2 14.5 27 16.3 27 18.5C27 21.5 23 25 23 25Z" fill="#E8F6F2" stroke={TEAL} strokeWidth={2} strokeLinejoin="round" />
          <Circle cx={23} cy={18.5} r={1.4} fill={TEAL} />
          <Path d="M10.5 20.5C12.5 23 16.5 22.5 18.5 20.5" stroke={TEAL} strokeWidth={1.8} strokeLinecap="round" strokeDasharray="2.5 3" />
        </Svg>
      );
    case 'reminder':
      return (
        <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
          <Path d="M16 5.5V7.5" stroke={TEAL} strokeWidth={2.2} strokeLinecap="round" />
          <Path d="M9.2 15C9.2 11.1 12.2 8 16 8C19.8 8 22.8 11.1 22.8 15V19.5L25 22.5H7L9.2 19.5V15Z" fill="#E8F6F2" stroke={TEAL} strokeWidth={2.1} strokeLinejoin="round" />
          <Path d="M13.5 24.5C14.1 25.7 15 26.3 16 26.3C17 26.3 17.9 25.7 18.5 24.5" stroke={TEAL} strokeWidth={2.1} strokeLinecap="round" />
        </Svg>
      );
    case 'chat':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Path d="M6 7.5C6 6.1 7.1 5 8.5 5H19.5C20.9 5 22 6.1 22 7.5V16.5C22 17.9 20.9 19 19.5 19H11L6.5 22.5V19H8.5C7.1 19 6 17.9 6 16.5V7.5Z" stroke={TEAL} strokeWidth={2} strokeLinejoin="round" />
          <Circle cx={10.5} cy={12} r={1.2} fill={TEAL} />
          <Circle cx={14} cy={12} r={1.2} fill={TEAL} />
          <Circle cx={17.5} cy={12} r={1.2} fill={TEAL} />
        </Svg>
      );
    case 'pin':
      return (
        <Svg width={size} height={size} viewBox="0 0 28 28" fill="none">
          <Path d="M14 23.5C14 23.5 7.5 17.6 7.5 12.2C7.5 8.5 10.4 5.5 14 5.5C17.6 5.5 20.5 8.5 20.5 12.2C20.5 17.6 14 23.5 14 23.5Z" fill={CORAL} />
          <Circle cx={14} cy={12} r={2.6} fill="#FFFFFF" />
        </Svg>
      );
  }
}

export function DoodleActionButton({
  icon,
  label,
  disabled,
  onPress,
  idle = false,
}: {
  icon: DoodleName;
  label: string;
  disabled?: boolean;
  onPress: () => void;
  idle?: boolean;
}) {
  const reducedMotion = useReducedMotion();
  const pressScale = useRef(new Animated.Value(1)).current;
  const idleAnim = useRef(new Animated.Value(0)).current;
  const lottieRef = useRef<LottieView>(null);

  useEffect(() => {
    if (!idle || reducedMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(idleAnim, { toValue: 1, duration: 1400, useNativeDriver: true }),
        Animated.timing(idleAnim, { toValue: 0, duration: 1400, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [idle, reducedMotion, idleAnim]);

  const handlePressIn = () => {
    if (reducedMotion) return;
    Animated.spring(pressScale, { toValue: 0.86, useNativeDriver: true, speed: 40, bounciness: 6 }).start();
  };

  const handlePressOut = () => {
    if (reducedMotion) return;
    Animated.spring(pressScale, { toValue: 1, useNativeDriver: true, speed: 24, bounciness: 14 }).start();
  };

  const handlePress = () => {
    if (!reducedMotion) {
      lottieRef.current?.reset();
      lottieRef.current?.play();
    }
    onPress();
  };

  const translateY = idleAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -2.5] });

  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={{ flex: 1, alignItems: 'center', gap: 6, opacity: disabled ? 0.45 : 1 }}
    >
      <View style={{ width: 44, height: 34, alignItems: 'center', justifyContent: 'center' }}>
        {!reducedMotion && (
          <LottieView
            ref={lottieRef}
            source={SPARK_LOTTIE}
            loop={false}
            autoPlay={false}
            style={{ position: 'absolute', width: 56, height: 56, pointerEvents: 'none' }}
          />
        )}
        <Animated.View style={{ transform: [{ scale: pressScale }, { translateY }] }}>
          <DoodleIcon name={icon} size={30} />
        </Animated.View>
      </View>
      <Text numberOfLines={2} style={{ color: '#1F2937', fontSize: 11.5, fontWeight: '600', textAlign: 'center', lineHeight: 14 }}>
        {label}
      </Text>
    </Pressable>
  );
}
