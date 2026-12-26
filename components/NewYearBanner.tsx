import { useEffect, useState } from 'react';
import { Image, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

const BANNER_GIF = require('../assets/newyear-2027-loop.gif');
const NEW_YEAR_MS = Date.parse('2027-01-01T00:00:00+07:00');
const EXPIRE_MS = Date.parse('2027-01-04T00:00:00+07:00');
const WISH_KEY = 'soulmaps-wish-2027';

type Props = {
  partnerName?: string;
  onThrowFirework?: (wish?: string) => void;
};

export function NewYearBanner({ partnerName, onThrowFirework }: Props) {
  const [now, setNow] = useState(Date.now());
  const [wish, setWish] = useState(() => localStorage.getItem(WISH_KEY) || '');
  const [saved, setSaved] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  if (now > EXPIRE_MS) return null;

  const diff = Math.max(0, NEW_YEAR_MS - now);
  const isNewYear = diff === 0;
  const days = String(Math.floor(diff / 86_400_000)).padStart(2, '0');
  const hours = String(Math.floor((diff % 86_400_000) / 3_600_000)).padStart(2, '0');
  const minutes = String(Math.floor((diff % 3_600_000) / 60_000)).padStart(2, '0');
  const seconds = String(Math.floor((diff % 60_000) / 1000)).padStart(2, '0');

  function handleSave() {
    localStorage.setItem(WISH_KEY, wish.trim());
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  }

  function handleThrow() {
    if (sent) return;
    if (wish.trim()) localStorage.setItem(WISH_KEY, wish.trim());
    setSent(true);
    onThrowFirework?.(wish.trim() || undefined);
    setTimeout(() => setSent(false), 2500);
  }

  return (
    <View style={s.card}>
      <View style={s.banner}>
        <Image source={BANNER_GIF} style={s.bg} resizeMode="cover" />

        <View style={s.rightOv} pointerEvents="none">
          <View style={{ alignItems: 'center' }}>
            <Text style={s.titleSm}>COUNTDOWN</Text>
            <Text style={s.titleLg}>Tahun Baru</Text>
          </View>
          <View style={s.numLayer}>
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
          <View style={s.datePill}>
            <Text style={s.dateText}>{isNewYear ? 'Happy New Year 2027!' : '1 Januari 2027'}</Text>
          </View>
        </View>
      </View>

      <View style={s.body}>
        <View style={s.capsule}>
          <Text style={s.capLbl}>KAPSUL HARAPAN 2027</Text>
          <TextInput
            value={wish}
            onChangeText={setWish}
            placeholder="Tulis harapan kita di 2027..."
            placeholderTextColor="#7AA39B"
            maxLength={120}
            style={s.capInput}
          />
        </View>

        <View style={s.actions}>
          <Pressable
            accessibilityRole="button"
            onPress={handleThrow}
            style={({ pressed }) => [s.btnMain, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
          >
            <Text style={s.btnMainText}>
              {sent
                ? `Terkirim${partnerName ? ` ke ${partnerName}` : ''}!`
                : 'Kirim Ucapan & Kembang Api'}
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={handleSave}
            style={({ pressed }) => [s.btnSec, pressed && { opacity: 0.75 }]}
          >
            <Text style={s.btnSecText}>{saved ? 'Tersimpan' : 'Simpan'}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius: 22,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#BFEAE2',
  },
  banner: {
    width: '100%',
    aspectRatio: 16 / 9,
    overflow: 'hidden',
    backgroundColor: '#067A6E',
  },
  bg: { width: '100%', height: '100%' },
  rightOv: {
    position: 'absolute',
    right: '3.5%',
    top: '8%',
    bottom: '8%',
    width: '53%',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  titleSm: {
    fontSize: 10.5,
    fontWeight: '800',
    color: '#CCFBF1',
    letterSpacing: 0.6,
  },
  titleLg: {
    fontSize: 19,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: -0.4,
    lineHeight: 21,
  },
  numLayer: {
    width: '100%',
    flexDirection: 'row',
    gap: 5,
  },
  box: {
    flex: 1,
    backgroundColor: 'rgba(235, 253, 249, 0.96)',
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: '#9AE6D8',
    paddingVertical: 6,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  num: {
    fontSize: 15.5,
    fontWeight: '900',
    color: '#054F47',
    fontVariant: ['tabular-nums'],
    lineHeight: 17,
  },
  lbl: {
    fontSize: 8.5,
    fontWeight: '800',
    color: '#0B6B60',
    marginTop: 1,
  },
  datePill: {
    backgroundColor: '#045B52',
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '800',
  },
  body: {
    padding: 12,
    gap: 10,
    backgroundColor: '#FFFFFF',
  },
  capsule: {
    backgroundColor: '#F4FBF9',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#A7DDD3',
    borderRadius: 13,
    paddingHorizontal: 12,
    paddingVertical: 9,
    gap: 3,
  },
  capLbl: {
    fontSize: 10,
    fontWeight: '800',
    color: '#0B746A',
    letterSpacing: 0.4,
  },
  capInput: {
    color: '#111315',
    fontSize: 13,
    fontWeight: '600',
    paddingVertical: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: 8,
  },
  btnMain: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    backgroundColor: '#03544E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
  },
  btnMainText: {
    color: '#FFFDF7',
    fontSize: 12.5,
    fontWeight: '800',
  },
  btnSec: {
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: '#D1EAE6',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  btnSecText: {
    color: '#03544E',
    fontSize: 12.5,
    fontWeight: '800',
  },
});
