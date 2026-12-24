import { useEffect, useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, View, type TextStyle, type ViewStyle } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useReducedMotion } from '../lib/useReducedMotion';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

/** 1. Pulse Rings Loader (expanding concentric rings) */
export function PulseRingsLoader({ color = '#B7DFD9', size = 44 }: { color?: string; size?: number }) {
  const reduced = useReducedMotion();
  const ring1 = useRef(new Animated.Value(0)).current;
  const ring2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduced) return;
    const anim1 = Animated.loop(
      Animated.timing(ring1, { toValue: 1, duration: 1500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
    );
    const anim2 = Animated.loop(
      Animated.sequence([
        Animated.delay(550),
        Animated.timing(ring2, { toValue: 1, duration: 1500, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      ]),
    );
    anim1.start();
    anim2.start();
    return () => { anim1.stop(); anim2.stop(); };
  }, [reduced, ring1, ring2]);

  const ringStyle = (val: Animated.Value) => ({
    position: 'absolute' as const,
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth: 2,
    borderColor: color,
    opacity: val.interpolate({ inputRange: [0, 0.7, 1], outputRange: [0.85, 0.25, 0] }),
    transform: [{ scale: val.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1.35] }) }],
  });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      {!reduced && <Animated.View style={ringStyle(ring1)} />}
      {!reduced && <Animated.View style={ringStyle(ring2)} />}
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: color }} />
    </View>
  );
}

/** 2. Skeleton Shimmer */
export function SkeletonShimmer({ width = '100%', height = 16, radius = 8, style }: { width?: number | `${number}%`; height?: number; radius?: number; style?: ViewStyle }) {
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.9, duration: 750, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0.4, duration: 750, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [reduced, pulse]);

  return (
    <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: '#E5EAE8', opacity: pulse }, style]} />
  );
}

/** 3. Progress Ring Fill */
export function ProgressRing({
  progress,
  size = 34,
  strokeWidth = 3.5,
  color = '#0E7C6B',
  trackColor = '#E2ECE9',
  label,
}: {
  progress: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  trackColor?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(1, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const anim = useRef(new Animated.Value(clamped)).current;

  useEffect(() => {
    Animated.spring(anim, { toValue: clamped, useNativeDriver: false, speed: 14, bounciness: 6 }).start();
  }, [clamped, anim]);

  const strokeDashoffset = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [circumference, 0],
  });

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={radius} stroke={trackColor} strokeWidth={strokeWidth} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={strokeWidth}
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          fill="none"
        />
      </Svg>
      {label ? (
        <Text style={{ position: 'absolute', fontSize: 9.5, fontWeight: '800', color, fontVariant: ['tabular-nums'] }}>{label}</Text>
      ) : null}
    </View>
  );
}

/** 4. Confetti Burst (fires when trigger increments > 0) */
const CONFETTI_COLORS = ['#0E7C6B', '#EE6B58', '#F59E0B', '#3B82F6', '#10B981', '#EC4899'];
const PARTICLES = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2;
  const dist = 36 + (i % 3) * 18;
  return { dx: Math.cos(angle) * dist, dy: Math.sin(angle) * dist - 12, color: CONFETTI_COLORS[i % CONFETTI_COLORS.length], size: 5 + (i % 2) * 2 };
});

export function ConfettiBurst({ trigger }: { trigger: number }) {
  const reduced = useReducedMotion();
  const prog = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!trigger || reduced) return;
    prog.setValue(0);
    Animated.timing(prog, { toValue: 1, duration: 680, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [trigger, reduced, prog]);

  if (!trigger || reduced) return null;

  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, alignItems: 'center', justifyContent: 'center', zIndex: 20 }}>
      {PARTICLES.map((p, idx) => (
        <Animated.View
          key={idx}
          style={{
            position: 'absolute',
            width: p.size,
            height: p.size,
            borderRadius: idx % 2 ? p.size / 2 : 1.5,
            backgroundColor: p.color,
            opacity: prog.interpolate({ inputRange: [0, 0.15, 0.8, 1], outputRange: [0, 1, 1, 0] }),
            transform: [
              { translateX: prog.interpolate({ inputRange: [0, 1], outputRange: [0, p.dx] }) },
              { translateY: prog.interpolate({ inputRange: [0, 1], outputRange: [0, p.dy] }) },
              { scale: prog.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.3, 1.2, 0.5] }) },
              { rotate: prog.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${idx % 2 ? 160 : -160}deg`] }) },
            ],
          }}
        />
      ))}
    </View>
  );
}

/** 5. Dock Magnification Tab Wrapper */
export function DockTab({
  active,
  onPress,
  accessibilityLabel,
  children,
}: {
  active: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  children: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(active ? 1.08 : 1)).current;

  useEffect(() => {
    if (reduced) { scale.setValue(1); return; }
    Animated.spring(scale, { toValue: active ? 1.08 : 1, useNativeDriver: true, speed: 24, bounciness: 12 }).start();
  }, [active, reduced, scale]);

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={accessibilityLabel}
      android_ripple={{ color: 'rgba(14, 124, 107, 0.12)', borderless: true, radius: 34 }}
      onPress={onPress}
      style={{ flex: 1, minHeight: 52, alignItems: 'center', justifyContent: 'center' }}
    >
      <Animated.View style={{ alignItems: 'center', justifyContent: 'center', gap: 3, transform: [{ scale }] }}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

/** 6. Toast Stack Pop */
export function ToastPop({ message }: { message: string | null }) {
  const reduced = useReducedMotion();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!message) { anim.setValue(0); return; }
    if (reduced) { anim.setValue(1); return; }
    anim.setValue(0);
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, speed: 22, bounciness: 10 }).start();
  }, [message, reduced, anim]);

  if (!message) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        bottom: 92,
        alignSelf: 'center',
        backgroundColor: '#192221',
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 999,
        shadowColor: '#000',
        shadowOpacity: 0.18,
        shadowRadius: 12,
        shadowOffset: { width: 0, height: 4 },
        elevation: 8,
        opacity: anim,
        transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [14, 0] }) }, { scale: anim.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }],
      }}
    >
      <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '600' }}>{message}</Text>
    </Animated.View>
  );
}

/** 7. Smooth Fade + Slide Entrance */
export function FadeSlideIn({ delay = 0, distance = 10, children, style }: { delay?: number; distance?: number; children: React.ReactNode; style?: ViewStyle }) {
  const reduced = useReducedMotion();
  const anim = useRef(new Animated.Value(reduced ? 1 : 0)).current;

  useEffect(() => {
    if (reduced) { anim.setValue(1); return; }
    anim.setValue(0);
    Animated.timing(anim, {
      toValue: 1,
      duration: 240,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [reduced, delay, anim]);

  return (
    <Animated.View
      style={[
        style,
        {
          opacity: anim,
          transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [distance, 0] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** 8. Animated Number Roll-up */
export function AnimatedNumber({ value, suffix = '', style }: { value: number; suffix?: string; style?: TextStyle }) {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? value : 0);

  useEffect(() => {
    if (reduced) { setShown(value); return; }
    let frame = 0;
    const totalFrames = 22;
    const id = setInterval(() => {
      frame += 1;
      const t = 1 - Math.pow(1 - frame / totalFrames, 3);
      setShown(Math.round(value * t));
      if (frame >= totalFrames) { setShown(value); clearInterval(id); }
    }, 24);
    return () => clearInterval(id);
  }, [value, reduced]);

  return <Text style={style}>{shown}{suffix}</Text>;
}
