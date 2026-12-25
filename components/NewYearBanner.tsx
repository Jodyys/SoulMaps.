import { useEffect, useRef, useState } from 'react';
import { Animated, Image, Pressable, StyleSheet, Text, View } from 'react-native';

const BANNER_IMG = require('../assets/newyear-2027-banner.jpg');
const NEW_YEAR_MS = Date.parse('2027-01-01T00:00:00+07:00');
const EXPIRE_MS = Date.parse('2027-01-04T00:00:00+07:00');

const SPARKS = [
  { x: 0.22, y: 0.20, dx: -26, dy: -22, color: '#FDE68A' },
  { x: 0.22, y: 0.20, dx: 24, dy: -20, color: '#FFFFFF' },
  { x: 0.22, y: 0.20, dx: -18, dy: 20, color: '#A7F3D0' },
  { x: 0.22, y: 0.20, dx: 22, dy: 18, color: '#5EEAD4' },
  { x: 0.45, y: 0.18, dx: -24, dy: -24, color: '#FFFFFF' },
  { x: 0.45, y: 0.18, dx: 26, dy: -18, color: '#FDE68A' },
  { x: 0.45, y: 0.18, dx: -20, dy: 22, color: '#5EEAD4' },
  { x: 0.45, y: 0.18, dx: 20, dy: 24, color: '#A7F3D0' },
  { x: 0.34, y: 0.28, dx: 0, dy: -28, color: '#FDE68A' },
  { x: 0.34, y: 0.28, dx: 28, dy: 0, color: '#FFFFFF' },
  { x: 0.34, y: 0.28, dx: -28, dy: 4, color: '#A7F3D0' },
  { x: 0.34, y: 0.28, dx: 6, dy: 26, color: '#5EEAD4' },
];

type Props = {
  partnerName?: string;
  onThrowFirework?: () => void;
};

export function NewYearBanner({ partnerName, onThrowFirework }: Props) {
  const [now, setNow] = useState(Date.now());
  const [sent, setSent] = useState(false);
  const [size, setSize] = useState({ w: 340, h: 168 });
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  function triggerBurst() {
    anim.setValue(0);
    Animated.timing(anim, { toValue: 1, duration: 950, useNativeDriver: true }).start();
  }

  useEffect(() => {
    triggerBurst();
    const loop = setInterval(triggerBurst, 2600);
    return () => clearInterval(loop);
  }, []);

  if (now > EXPIRE_MS) return null;

  const diff = Math.max(0, NEW_YEAR_MS - now);
  const isNewYear = diff === 0;
  const days = String(Math.floor(diff / 86_400_000)).padStart(2, '0');
  const hours = String(Math.floor((diff % 86_400_000) / 3_600_000)).padStart(2, '0');
  const minutes = String(Math.floor((diff % 3_600_000) / 60_000)).padStart(2, '0');
  const seconds = String(Math.floor((diff % 60_000) / 1000)).padStart(2, '0');

  const handleThrow = () => {
    triggerBurst();
    if (!sent) {
      setSent(true);
      onThrowFirework?.();
      setTimeout(() => setSent(false), 2500);
    }
  };

  return (
    <View style={s.wrap}>
      <Pressable
        accessibilityRole="button"
        onPress={triggerBurst}
        onLayout={e => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
        style={s.card}
      >
        <Image source={BANNER_IMG} style={s.bg} resizeMode="cover" />

        {/* Animated firework sparks over the sky */}
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {SPARKS.map((sp, i) => {
            const translateX = anim.interpolate({ inputRange: [0, 1], outputRange: [0, sp.dx] });
            const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [0, sp.dy] });
            const opacity = anim.interpolate({ inputRange: [0, 0.2, 0.8, 1], outputRange: [0, 1, 0.85, 0] });
            const scale = anim.interpolate({ inputRange: [0, 0.35, 1], outputRange: [0.3, 1.15, 0.2] });
            return (
              <Animated.View
                key={i}
                style={[
                  s.spark,
                  {
                    left: sp.x * size.w,
                    top: sp.y * size.h,
                    backgroundColor: sp.color,
                    opacity,
                    transform: [{ translateX }, { translateY }, { scale }],
                  },
                ]}
              />
            );
          })}
        </View>

        {/* Live 4-box countdown overlay */}
        <View style={s.numLayer} pointerEvents="none">
          {[
            { v: days, l: 'Hari' },
            { v: hours, l: 'Jam' },
            { v: minutes, l: 'Menit' },
            { v: seconds, l: 'Detik' },
          ].map(item => (
            <View key={item.l} style={s.box}>
              <Text style={s.num}>{item.v}</Text>
              <Text style={s.lbl}>{item.l}</Text>
            </View>
          ))}
        </View>

        {/* Clean 2027 date pill */}
        <View style={s.datePill} pointerEvents="none">
          <Text style={s.dateText}>{isNewYear ? 'Happy New Year 2027!' : '1 Januari 2027'}</Text>
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        onPress={handleThrow}
        style={({ pressed }) => [s.throwBtn, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
      >
        <Text style={s.throwText}>
          {sent
            ? `Kembang api terkirim${partnerName ? ` ke ${partnerName}` : ''}!`
            : `Lempar kembang api${partnerName ? ` ke ${partnerName}` : ''}`}
        </Text>
      </Pressable>
    </View>
  );
}

const s = StyleSheet.create({
  wrap: { gap: 8 },
  card: {
    width: '100%',
    aspectRatio: 1044 / 516,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#067A6E',
  },
  bg: { width: '100%', height: '100%' },
  spark: {
    position: 'absolute',
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  numLayer: {
    position: 'absolute',
    left: '46.8%',
    top: '50.8%',
    width: '51.4%',
    height: '24.6%',
    flexDirection: 'row',
    gap: 5,
  },
  box: {
    flex: 1,
    backgroundColor: '#E9FCF8',
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#9AE6D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  num: {
    fontSize: 16,
    fontWeight: '900',
    color: '#054F47',
    fontVariant: ['tabular-nums'],
    lineHeight: 18,
  },
  lbl: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#0B6B60',
    marginTop: 1,
  },
  datePill: {
    position: 'absolute',
    left: '57.2%',
    top: '79.2%',
    width: '31.4%',
    height: '10.8%',
    backgroundColor: '#066359',
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
  },
  throwBtn: {
    minHeight: 42,
    borderRadius: 14,
    backgroundColor: '#03544E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  throwText: {
    color: '#FFFDF7',
    fontSize: 13,
    fontWeight: '800',
  },
});
