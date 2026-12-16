import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from './styles';

const slides = [
  {
    title: 'Selalu dekat,\ndi mana pun.',
    description: 'Lihat lokasi orang tersayang secara langsung dalam satu peta.',
    image: require('../assets/onboarding-journey.png'),
  },
  {
    title: 'Kabar saat\nmereka tiba.',
    description: 'Notifikasi otomatis saat sampai atau pergi dari tempat penting.',
    image: require('../assets/onboarding-arrival.png'),
  },
  {
    title: 'Privat hanya\nuntuk kalian.',
    description: 'Berbagi lokasi hanya dengan orang yang kamu pilih.',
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
      {active < slides.length - 1 && <Pressable onPress={onDone} hitSlop={12} accessibilityRole="button" accessibilityLabel="Lewati pengenalan">
        <Text style={s.skip}>Lewati</Text>
      </Pressable>}
    </View>

    <ScrollView
      ref={pager}
      horizontal
      pagingEnabled
      bounces={false}
      showsHorizontalScrollIndicator={false}
      onMomentumScrollEnd={event => setActive(Math.round(event.nativeEvent.contentOffset.x / width))}
      style={s.pager}
      contentContainerStyle={s.pagerContent}
    >
      {slides.map((slide, index) => <View key={index} style={[s.slide, { width }]}>
        <View style={[s.artWrap, compact && { height: 260 }]}>
          <Image source={slide.image} resizeMode="cover" style={s.art} />
        </View>
        <View style={s.copy}>
          <Text style={[s.title, compact && s.titleCompact]}>{slide.title}</Text>
          <Text style={s.description}>{slide.description}</Text>
        </View>
      </View>)}
    </ScrollView>

    <View style={s.footer}>
      <View style={s.dots}>
        {slides.map((_, index) => <View key={index} style={[s.dot, index === active && s.dotActive]} />)}
      </View>
      <Pressable onPress={next} style={({ pressed }) => [s.button, pressed && s.buttonPressed]} accessibilityRole="button" accessibilityLabel={active === slides.length - 1 ? 'Mulai' : 'Lanjut'}>
        <Text style={s.buttonText}>{active === slides.length - 1 ? 'Mulai' : 'Lanjut'}</Text>
      </Pressable>
    </View>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  topBar: { minHeight: 56, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mark: { width: 30, height: 30, borderRadius: 15 },
  brandName: { color: colors.ink, fontSize: 18, fontWeight: '700', letterSpacing: -0.4 },
  skip: { color: colors.teal, fontSize: 15, fontWeight: '700' },
  pager: { flex: 1 },
  pagerContent: { alignItems: 'stretch' },
  slide: { flex: 1, paddingHorizontal: 24, justifyContent: 'center', gap: 24 },
  artWrap: { width: '100%', height: 320, borderRadius: 22, overflow: 'hidden', backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  art: { width: '100%', height: '100%' },
  copy: { paddingHorizontal: 4 },
  title: { color: colors.ink, fontSize: 32, lineHeight: 36, fontWeight: '700', letterSpacing: -0.9 },
  titleCompact: { fontSize: 28, lineHeight: 32 },
  description: { color: colors.secondary, fontSize: 15, lineHeight: 22, marginTop: 10 },
  footer: { paddingHorizontal: 24, paddingTop: 10, paddingBottom: 16 },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7, height: 18, marginBottom: 16 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.lineStrong },
  dotActive: { width: 22, backgroundColor: colors.tealAccent },
  button: { height: 52, borderRadius: 12, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
  buttonPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  buttonText: { color: colors.pureWhite, fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
});
