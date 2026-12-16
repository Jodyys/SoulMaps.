import { useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { Image, Pressable, ScrollView, StatusBar, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppIcon } from './AppIcon';
import { colors } from './styles';

const slides = [
  {
    id: 'live',
    step: '01',
    title: 'Selalu dekat,\ndi mana pun.',
    description: 'Pantau lokasi pasanganmu secara langsung, lengkap dengan status tempat dan baterai.',
  },
  {
    id: 'alerts',
    step: '02',
    title: 'Kabar instan\nsaat tiba.',
    description: 'Notifikasi otomatis begitu pasanganmu sampai atau pergi dari rumah, kantor, atau kosan.',
  },
  {
    id: 'private',
    step: '03',
    title: 'Privat hanya\nuntuk kalian.',
    description: 'Masuk lewat kode undangan rahasia. Lokasi hanya terlihat oleh orang yang kamu pilih.',
  },
] as const;

type SlideId = typeof slides[number]['id'];

function SlideVisual({ id, compact }: { id: SlideId; compact: boolean }) {
  const height = compact ? 248 : 296;

  if (id === 'live') {
    return <View style={[s.stage, { height }]}>
      <View style={s.mapRoadH} />
      <View style={s.mapRoadV} />
      <View style={s.mapZone} />

      <View style={s.partnerPinWrap}>
        <View style={s.pinBadge}>
          <View style={s.liveDot} />
          <Text style={s.pinBadgeText}>Di Rumah · 2j 15m</Text>
        </View>
        <View style={s.pinAvatarRing}>
          <AppIcon name="heart" size={18} color={colors.pureWhite} />
        </View>
      </View>

      <View style={s.previewCard}>
        <View style={s.accentBar} />
        <View style={s.previewCardBody}>
          <View style={s.previewRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.previewName}>Pasanganmu</Text>
              <Text style={s.previewSub}>Rumah · Diperbarui baru saja</Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 3 }}>
              <Text style={s.previewDist}>1.4 km</Text>
              <View style={s.miniPill}>
                <Text style={s.miniPillText}>86%</Text>
              </View>
            </View>
          </View>
        </View>
      </View>
    </View>;
  }

  if (id === 'alerts') {
    return <View style={[s.stage, s.stageStack, { height }]}>
      <View style={s.notifCard}>
        <View style={[s.notifIcon, { backgroundColor: colors.mint }]}>
          <AppIcon name="location" size={18} color={colors.teal} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={s.notifTop}>
            <Text style={s.notifTitle}>Tiba di Rumah</Text>
            <Text style={s.notifTime}>Baru saja</Text>
          </View>
          <Text style={s.notifBody}>Pasanganmu baru saja sampai dengan selamat.</Text>
        </View>
      </View>

      <View style={[s.notifCard, { opacity: 0.88 }]}>
        <View style={[s.notifIcon, { backgroundColor: colors.coralSoft }]}>
          <AppIcon name="navigate" size={17} color={colors.coral} />
        </View>
        <View style={{ flex: 1 }}>
          <View style={s.notifTop}>
            <Text style={s.notifTitle}>Pergi dari Kantor</Text>
            <Text style={s.notifTime}>24m lalu</Text>
          </View>
          <Text style={s.notifBody}>Sedang dalam perjalanan pulang.</Text>
        </View>
      </View>

      <View style={s.radiusRow}>
        <AppIcon name="notifications" size={14} color={colors.teal} />
        <Text style={s.radiusText}>Radius tempat otomatis 100m – 500m</Text>
      </View>
    </View>;
  }

  return <View style={[s.stage, s.stageStack, { height }]}>
    <View style={s.circleCard}>
      <View style={s.avatarPair}>
        <View style={[s.pairBubble, { backgroundColor: colors.teal }]}>
          <AppIcon name="person" size={20} color={colors.pureWhite} />
        </View>
        <View style={[s.pairBubble, { backgroundColor: colors.ink, marginLeft: -10 }]}>
          <AppIcon name="heart" size={18} color={colors.pureWhite} />
        </View>
      </View>
      <Text style={s.codeLabel}>KODE GRUP PRIVAT</Text>
      <View style={s.codeBox}>
        <Text style={s.codeValue}>SM-482910</Text>
      </View>
      <View style={s.privacyBadge}>
        <AppIcon name="shield-checkmark" size={14} color={colors.teal} />
        <Text style={s.privacyText}>Bisa jeda lokasi kapan saja</Text>
      </View>
    </View>
  </View>;
}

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
      {active < slides.length - 1 ? <Pressable onPress={onDone} hitSlop={12} accessibilityRole="button" accessibilityLabel="Lewati pengenalan" style={({ pressed }) => [s.skipBtn, pressed && { opacity: 0.7 }]}>
        <Text style={s.skip}>Lewati</Text>
      </Pressable> : <Text style={s.stepCounter}>03 / 03</Text>}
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
      {slides.map(slide => <View key={slide.id} style={[s.slide, { width }]}>
        <SlideVisual id={slide.id} compact={compact} />
        <View style={s.copy}>
          <Text style={s.stepTag}>{slide.step} / 03</Text>
          <Text style={[s.title, compact && s.titleCompact]}>{slide.title}</Text>
          <Text style={s.description}>{slide.description}</Text>
        </View>
      </View>)}
    </ScrollView>

    <View style={s.footer}>
      <View style={s.dots}>
        {slides.map((slide, index) => <View key={slide.id} style={[s.dot, index === active && s.dotActive]} />)}
      </View>
      <Pressable onPress={next} style={({ pressed }) => [s.button, pressed && s.buttonPressed]} accessibilityRole="button" accessibilityLabel={active === slides.length - 1 ? 'Mulai Sekarang' : 'Lanjut'}>
        <Text style={s.buttonText}>{active === slides.length - 1 ? 'Mulai Sekarang' : 'Lanjut'}</Text>
      </Pressable>
    </View>
  </SafeAreaView>;
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.canvas },
  topBar: { minHeight: 56, paddingHorizontal: 22, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  mark: { width: 30, height: 30, borderRadius: 15 },
  brandName: { color: colors.ink, fontSize: 18, fontWeight: '700', letterSpacing: -0.4 },
  skipBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: colors.soft },
  skip: { color: colors.teal, fontSize: 13.5, fontWeight: '700' },
  stepCounter: { color: colors.muted, fontSize: 12.5, fontWeight: '700', fontVariant: ['tabular-nums'] },
  pager: { flex: 1 },
  pagerContent: { alignItems: 'stretch' },
  slide: { flex: 1, paddingHorizontal: 22, justifyContent: 'center', gap: 24 },
  stage: {
    width: '100%', borderRadius: 22, overflow: 'hidden',
    backgroundColor: colors.soft, borderWidth: 1, borderColor: colors.line,
    padding: 16, justifyContent: 'flex-end', position: 'relative',
  },
  stageStack: { justifyContent: 'center', gap: 10 },
  mapRoadH: { position: 'absolute', left: 0, right: 0, top: '42%', height: 14, backgroundColor: colors.white, opacity: 0.9 },
  mapRoadV: { position: 'absolute', top: 0, bottom: 0, left: '58%', width: 14, backgroundColor: colors.white, opacity: 0.9 },
  mapZone: {
    position: 'absolute', left: '42%', top: '20%', width: 96, height: 96, borderRadius: 48,
    backgroundColor: 'rgba(13, 148, 136, 0.14)', borderWidth: 1.5, borderColor: colors.tealAccent,
  },
  partnerPinWrap: { position: 'absolute', left: '34%', top: '24%', alignItems: 'center', gap: 6 },
  pinBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line,
    paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9,
  },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.tealAccent },
  pinBadgeText: { color: colors.ink, fontSize: 11.5, fontWeight: '700' },
  pinAvatarRing: {
    width: 40, height: 40, borderRadius: 20, backgroundColor: colors.teal,
    borderWidth: 3, borderColor: colors.white, alignItems: 'center', justifyContent: 'center',
  },
  previewCard: {
    flexDirection: 'row', backgroundColor: colors.white, borderRadius: 14,
    borderWidth: 1, borderColor: colors.line, overflow: 'hidden',
  },
  accentBar: { width: 3.5, backgroundColor: colors.tealAccent },
  previewCardBody: { flex: 1, paddingHorizontal: 12, paddingVertical: 11 },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  previewName: { color: colors.ink, fontSize: 15, fontWeight: '700', letterSpacing: -0.2 },
  previewSub: { color: colors.secondary, fontSize: 12, marginTop: 2 },
  previewDist: { color: colors.ink, fontSize: 13.5, fontWeight: '700', fontVariant: ['tabular-nums'] },
  miniPill: { backgroundColor: colors.soft, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 6 },
  miniPillText: { color: colors.secondary, fontSize: 11, fontWeight: '600', fontVariant: ['tabular-nums'] },
  notifCard: {
    flexDirection: 'row', alignItems: 'center', gap: 12,
    backgroundColor: colors.white, borderRadius: 14, borderWidth: 1, borderColor: colors.line,
    padding: 13,
  },
  notifIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  notifTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  notifTitle: { color: colors.ink, fontSize: 14.5, fontWeight: '700' },
  notifTime: { color: colors.muted, fontSize: 11.5, fontWeight: '600' },
  notifBody: { color: colors.secondary, fontSize: 12.5, lineHeight: 17, marginTop: 2 },
  radiusRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6,
    paddingVertical: 8, paddingHorizontal: 12, borderRadius: 10,
    backgroundColor: colors.mint, alignSelf: 'center', marginTop: 4,
  },
  radiusText: { color: colors.teal, fontSize: 12, fontWeight: '700' },
  circleCard: {
    backgroundColor: colors.white, borderRadius: 18, borderWidth: 1, borderColor: colors.line,
    paddingVertical: 22, paddingHorizontal: 18, alignItems: 'center', gap: 10,
  },
  avatarPair: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  pairBubble: {
    width: 44, height: 44, borderRadius: 22, borderWidth: 2.5, borderColor: colors.white,
    alignItems: 'center', justifyContent: 'center',
  },
  codeLabel: { color: colors.muted, fontSize: 11, fontWeight: '700', letterSpacing: 0.8 },
  codeBox: {
    backgroundColor: colors.canvas, borderWidth: 1, borderColor: colors.line,
    paddingHorizontal: 18, paddingVertical: 10, borderRadius: 12,
  },
  codeValue: { color: colors.ink, fontSize: 20, fontWeight: '700', letterSpacing: 2, fontVariant: ['tabular-nums'] },
  privacyBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    backgroundColor: colors.mint, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, marginTop: 4,
  },
  privacyText: { color: colors.teal, fontSize: 12.5, fontWeight: '700' },
  copy: { paddingHorizontal: 2 },
  stepTag: { color: colors.teal, fontSize: 12, fontWeight: '700', letterSpacing: 0.4, marginBottom: 6, fontVariant: ['tabular-nums'] },
  title: { color: colors.ink, fontSize: 30, lineHeight: 35, fontWeight: '700', letterSpacing: -0.8 },
  titleCompact: { fontSize: 26, lineHeight: 31 },
  description: { color: colors.secondary, fontSize: 14.5, lineHeight: 21, marginTop: 8 },
  footer: { paddingHorizontal: 22, paddingTop: 10, paddingBottom: 16 },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 7, height: 18, marginBottom: 16 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.lineStrong },
  dotActive: { width: 24, backgroundColor: colors.tealAccent },
  button: { height: 52, borderRadius: 12, backgroundColor: colors.teal, alignItems: 'center', justifyContent: 'center' },
  buttonPressed: { opacity: 0.85, transform: [{ scale: 0.98 }] },
  buttonText: { color: colors.pureWhite, fontSize: 16, fontWeight: '700', letterSpacing: -0.2 },
});
