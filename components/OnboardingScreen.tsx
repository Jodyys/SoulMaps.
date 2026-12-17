import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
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
] as const;

type Props = { onDone: () => void };

export function OnboardingScreen({ onDone }: Props) {
  const { width, height } = useWindowDimensions();
  const pager = useRef<ComponentRef<typeof ScrollView>>(null);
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
        <Text style={s.brandName}>SoulMaps</Text>
      </View>
      {active < slides.length - 1 && <Pressable onPress={onDone} hitSlop={12} accessibilityRole="button" accessibilityLabel="Lewati pengenalan" style={({ pressed }) => [pressed && { opacity: 0.55 }]}>
        <Text style={s.skip}>Lewati</Text>
      </Pressable>}
    </View>

    <View style={s.progressRow}>
      {slides.map((slide, index) => <View key={slide.id} style={[s.progressTrack, index <= active && s.progressFill]} />)}
    </View>

    <ScrollView
      ref={pager}
      horizontal
      pagingEnabled
      bounces={false}
      showsHorizontalScrollIndicator={false}
      onMomentumScrollEnd={event => setActive(Math.round(event.nativeEvent.contentOffset.x / width))}
      style={s.pager}
    >
      {slides.map(slide => <View key={slide.id} style={[s.slide, { width }]}>
        <View style={[s.artWrap, compact && { height: 240 }]}>
          <Image source={slide.image} resizeMode="cover" style={s.art} />
        </View>
        <View style={s.copy}>
          <Text style={[s.headline, compact && s.headlineCompact]}>
            {slide.lead}{'\n'}
            <Text style={s.headlineAccent}>{slide.accent}</Text>
          </Text>
          <Text style={s.description}>{slide.description}</Text>
        </View>
      </View>)}
    </ScrollView>

    <View style={s.footer}>
      <Pressable onPress={next} style={({ pressed }) => [s.button, pressed && s.buttonPressed]} accessibilityRole="button" accessibilityLabel={active === slides.length - 1 ? 'Mulai Sekarang' : 'Lanjut'}>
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
  progressRow: { flexDirection: 'row', gap: 6, paddingHorizontal: 22, marginTop: 4 },
  progressTrack: { flex: 1, height: 3.5, borderRadius: 2, backgroundColor: colors.line },
  progressFill: { backgroundColor: colors.tealAccent },
  pager: { flex: 1 },
  slide: { flex: 1, paddingHorizontal: 22, justifyContent: 'center', gap: 22 },
  artWrap: { width: '100%', height: 300, borderRadius: 24, overflow: 'hidden', backgroundColor: colors.soft },
  art: { width: '100%', height: '100%' },
  copy: { paddingHorizontal: 2 },
  headline: { color: colors.ink, fontSize: 32, lineHeight: 37, fontWeight: '800', letterSpacing: -1 },
  headlineCompact: { fontSize: 28, lineHeight: 33 },
  headlineAccent: { color: colors.teal },
  description: { color: colors.secondary, fontSize: 15, lineHeight: 22, marginTop: 10 },
  footer: { paddingHorizontal: 22, paddingTop: 8, paddingBottom: 18 },
  button: { height: 54, borderRadius: 99, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  buttonPressed: { opacity: 0.85, transform: [{ scale: 0.97 }] },
  buttonText: { color: colors.pureWhite, fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
});
