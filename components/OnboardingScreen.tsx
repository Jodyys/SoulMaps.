import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Animated, Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from './styles';

const slides = [
  {
    id: 'live',
    lead: 'Selalu dekat,',
    accent: 'di mana pun.',
    description: 'Satu peta langsung buat kalian berdua. Lihat posisi, tempat, dan baterai tanpa perlu tanya lagi.',
    image: require('../assets/onboarding-journey.png'),
  },
  {
    id: 'alerts',
    lead: 'Kabar instan',
    accent: 'saat tiba.',
    description: 'Begitu pasanganmu sampai rumah, kantor, atau kosan, notifikasi langsung masuk otomatis.',
    image: require('../assets/onboarding-arrival.png'),
  },
  {
    id: 'private',
    lead: 'Privat hanya',
    accent: 'untuk kalian.',
    description: 'Tanpa publik, tanpa ribet. Cukup kode undangan rahasia, dan lokasi bisa dijeda kapan saja.',
    image: require('../assets/onboarding-circle.png'),
  },
  {
    id: 'mascot',
    lead: 'Selalu aktif',
    accent: 'tanpa putus.',
    description: 'Aktifkan izin lokasi "Sepanjang waktu" dan baterai "Tidak dibatasi" supaya peta tetap lancar walau layar mati.',
    image: require('../assets/soulmaps-mascot.jpg'),
  },
] as const;

type Props = { onDone: () => void };

export function OnboardingScreen({ onDone }: Props) {
  const { width, height } = useWindowDimensions();
  const pager = useRef<ComponentRef<typeof ScrollView>>(null);
  const scrollX = useRef(new Animated.Value(0)).current;
  const [active, setActive] = useState(0);
  const compact = height < 730;

  function next() {
    if (active === slides.length - 1) onDone();
    else pager.current?.scrollTo({ x: width * (active + 1), animated: true });
  }

  return <SafeAreaView style={s.screen} edges={['top', 'bottom']}>
    <StatusBar barStyle="dark-content" />

    <View style={s.topBar}>
      <View style={s.brand}>
        <Image source={require('../assets/soulmaps-splash.png')} style={s.mark} resizeMode="cover" />
        <Text style={s.brandName}>Soulmaps</Text>
      </View>
      {active < slides.length - 1 && <Pressable onPress={onDone} hitSlop={12} accessibilityRole="button" accessibilityLabel="Lewati pengenalan" style={({ pressed }) => [pressed && { opacity: 0.55 }]}>
        <Text style={s.skip}>Lewati</Text>
      </Pressable>}
    </View>

    <Animated.ScrollView
      ref={pager}
      horizontal
      pagingEnabled
      bounces={false}
      showsHorizontalScrollIndicator={false}
      scrollEventThrottle={16}
      onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: false })}
      onMomentumScrollEnd={event => setActive(Math.round(event.nativeEvent.contentOffset.x / width))}
      style={s.pager}
    >
      {slides.map((slide, index) => {
        const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
        const scale = scrollX.interpolate({ inputRange, outputRange: [0.92, 1, 0.92], extrapolate: 'clamp' });
        const opacity = scrollX.interpolate({ inputRange, outputRange: [0.55, 1, 0.55], extrapolate: 'clamp' });
        return <View key={slide.id} style={[s.slide, { width }]}>
          <Animated.View style={[s.artWrap, compact && { height: 240 }, { transform: [{ scale }], opacity }]}>
            <Image source={slide.image} resizeMode="cover" style={s.art} />
          </Animated.View>
          <View style={s.copy}>
            <Text style={[s.headline, compact && s.headlineCompact]}>
              {slide.lead}{'\n'}
              <Text style={s.headlineAccent}>{slide.accent}</Text>
            </Text>
            <Text style={s.description}>{slide.description}</Text>
          </View>
        </View>;
      })}
    </Animated.ScrollView>

    <View style={s.dotsRow}>
      {slides.map((slide, index) => {
        const inputRange = [(index - 1) * width, index * width, (index + 1) * width];
        const dotWidth = scrollX.interpolate({ inputRange, outputRange: [8, 26, 8], extrapolate: 'clamp' });
        const dotColor = scrollX.interpolate({ inputRange, outputRange: [colors.lineStrong, colors.teal, colors.lineStrong], extrapolate: 'clamp' });
        return <Animated.View key={slide.id} style={[s.dot, { width: dotWidth, backgroundColor: dotColor }]} />;
      })}
    </View>

    <View style={s.footer}>
      <Pressable onPress={next} android_ripple={{ color: 'rgba(255,255,255,0.2)' }} style={({ pressed }) => [s.button, pressed && s.buttonPressed]} accessibilityRole="button" accessibilityLabel={active === slides.length - 1 ? 'Mulai Sekarang' : 'Lanjut'}>
        <Text style={s.buttonText}>{active === slides.length - 1 ? 'Mulai Sekarang' : 'Lanjut'}</Text>
      </Pressable>
    </View>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.white },
  topBar: { minHeight: 54, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  mark: { width: 30, height: 30, borderRadius: 15 },
  brandName: { color: colors.ink, fontSize: 18, fontWeight: '800', letterSpacing: -0.5 },
  skip: { color: colors.muted, fontSize: 15, fontWeight: '700' },
  pager: { flex: 1 },
  slide: { flex: 1, paddingHorizontal: 22, justifyContent: 'center', gap: 22 },
  artWrap: { width: '100%', height: 300, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.soft },
  art: { width: '100%', height: '100%' },
  copy: { paddingHorizontal: 2 },
  headline: { color: colors.ink, fontSize: 32, lineHeight: 37, fontWeight: '800', letterSpacing: -1 },
  headlineCompact: { fontSize: 28, lineHeight: 33 },
  headlineAccent: { color: colors.teal },
  description: { color: colors.secondary, fontSize: 15, lineHeight: 22, marginTop: 10 },
  dotsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 7, paddingBottom: 14 },
  dot: { height: 8, borderRadius: 4 },
  footer: { paddingHorizontal: 22, paddingTop: 4, paddingBottom: 18 },
  button: { height: 54, borderRadius: 99, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  buttonPressed: { opacity: 0.88, transform: [{ scale: 0.98 }] },
  buttonText: { color: colors.pureWhite, fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
});
