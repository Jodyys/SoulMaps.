import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Image, ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const slides = [
  {
    title: 'Selalu dekat,\ndi mana pun.',
    description: 'Lihat kabar orang tersayang dalam satu tempat.',
    image: require('../assets/onboarding-journey.png'),
  },
  {
    title: 'Kabar saat\nmereka tiba.',
    description: 'Tahu saat orang tersayang sampai atau pergi dari tempat penting.',
    image: require('../assets/onboarding-arrival.png'),
    badge: 'Sudah tiba di rumah',
  },
  {
    title: 'Satu lingkaran,\nlebih dekat.',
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
        <Image source={require('../assets/soulmaps-mark.png')} style={s.mark} resizeMode="cover" />
        <Text style={s.brandName}>SoulMaps</Text>
      </View>
      {active < slides.length - 1 && <Pressable onPress={onDone} hitSlop={12} accessibilityRole="button" accessibilityLabel="Lewati pengenalan"><Text style={s.skip}>Lewati</Text></Pressable>}
    </View>

    <ScrollView ref={pager} horizontal pagingEnabled bounces={false} showsHorizontalScrollIndicator={false}
      onMomentumScrollEnd={event => setActive(Math.round(event.nativeEvent.contentOffset.x / width))}
      style={s.pager} contentContainerStyle={s.pagerContent}>
      {slides.map((slide, index) => <View key={index} style={[s.slide, { width }]}>
        <Image source={slide.image} resizeMode="cover" style={s.art} />
        <View style={[s.copy, compact && s.copyCompact]}>
          <Text style={[s.title, index > 0 && s.titleSerif, compact && s.titleCompact]}>{slide.title}</Text>
          <Text style={[s.description, index > 0 && s.descriptionSerif]}>{slide.description}</Text>
        </View>
        {'badge' in slide && <View style={s.badge}><View style={s.badgeDot} /><Text style={s.badgeText}>{slide.badge}</Text></View>}
        {index === 2 && <View style={s.circleCard}><Text style={s.circleCardTitle}>Lingkaran kita</Text><View style={s.circleAvatars}><Text style={s.circleAvatar}>♡</Text><Text style={s.circleCardDetail}>Hanya orang yang kamu pilih</Text></View></View>}
      </View>)}
    </ScrollView>

    <View style={s.footer}>
      <View style={s.dots}>{slides.map((_, index) => <View key={index} style={[s.dot, index === active && s.dotActive]} />)}</View>
      <Pressable onPress={next} style={({ pressed }) => [s.button, pressed && s.buttonPressed]} accessibilityRole="button" accessibilityLabel={active === slides.length - 1 ? 'Mulai sekarang' : 'Lanjut'}>
        <Text style={s.buttonText}>{active === slides.length - 1 ? 'Mulai sekarang' : 'Lanjut'}</Text>
      </Pressable>
    </View>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#FBF7ED' },
  topBar: { minHeight: 62, paddingHorizontal: 24, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  mark: { width: 35, height: 35, borderRadius: 10 },
  brandName: { color: '#063F3D', fontSize: 21, fontWeight: '800', letterSpacing: -0.8 },
  skip: { color: '#54726B', fontSize: 14, fontWeight: '700' },
  pager: { flex: 1 },
  pagerContent: { alignItems: 'stretch' },
  slide: { flex: 1, overflow: 'hidden' },
  copy: { paddingHorizontal: 28, paddingTop: 24 },
  copyCompact: { paddingBottom: 12 },
  title: { color: '#063F3D', fontSize: 39, lineHeight: 42, fontWeight: '900', letterSpacing: -1.9 },
  titleSerif: { fontFamily: 'serif', letterSpacing: -1.2 },
  titleCompact: { fontSize: 33, lineHeight: 36 },
  description: { color: '#315C57', fontSize: 15, lineHeight: 21, marginTop: 13, maxWidth: 330 },
  descriptionSerif: { fontFamily: 'serif', fontSize: 16, lineHeight: 22 },
  art: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, width: '100%', height: '100%' },
  badge: { position: 'absolute', top: '36%', right: 24, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 13, paddingVertical: 10, borderRadius: 16, backgroundColor: '#FFFEFA', shadowColor: '#173C37', shadowOpacity: 0.14, shadowRadius: 12, elevation: 4 },
  badgeDot: { width: 9, height: 9, borderRadius: 5, backgroundColor: '#149C91' },
  badgeText: { color: '#093F3D', fontSize: 13, fontWeight: '800' },
  circleCard: { position: 'absolute', bottom: 30, left: 24, paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: '#FFFEF8', borderWidth: 1, borderColor: '#C5D3B7', shadowColor: '#173C37', shadowOpacity: 0.1, shadowRadius: 8, elevation: 3 },
  circleCardTitle: { color: '#063F3D', fontFamily: 'serif', fontWeight: '700', fontSize: 16 },
  circleAvatars: { flexDirection: 'row', alignItems: 'center', gap: 7, marginTop: 4 },
  circleAvatar: { color: '#0E756D', fontSize: 19, fontWeight: '700' },
  circleCardDetail: { color: '#486F68', fontSize: 11, fontWeight: '600' },
  footer: { paddingHorizontal: 24, paddingTop: 12, paddingBottom: 14 },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 8, height: 18, marginBottom: 14 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: '#B5CDC7' },
  dotActive: { width: 23, backgroundColor: '#075C55' },
  button: { height: 54, borderRadius: 17, backgroundColor: '#07534E', alignItems: 'center', justifyContent: 'center' },
  buttonPressed: { opacity: 0.86 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});
