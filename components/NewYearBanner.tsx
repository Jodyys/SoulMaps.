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
        <View style={s.wishRow}>
          <TextInput
            value={wish}
            onChangeText={setWish}
            placeholder="Harapan kita di 2027..."
            placeholderTextColor="#7AA39B"
            maxLength={120}
            style={s.capInput}
          />
          <Pressable
            accessibilityRole="button"
            onPress={handleThrow}
            style={({ pressed }) => [s.btnMain, pressed && { opacity: 0.85, transform: [{ scale: 0.97 }] }]}
          >
            <Text style={s.btnMainText}>
              {sent ? 'Terkirim!' : 'Kirim'}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: {
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D5ECE8',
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
    gap: 6,
  },
  titleSm: {
    fontSize: 9.5,
    fontWeight: '700',
    color: '#D5F7F0',
    letterSpacing: 1.2,
  },
  titleLg: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.5,
    lineHeight: 21,
  },
  numLayer: {
    width: '100%',
    flexDirection: 'row',
    gap: 5,
  },
  box: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2ECEA',
    borderRadius: 14,
    paddingVertical: 7,
    paddingHorizontal: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  num: {
    fontSize: 17.5,
    fontWeight: '900',
    color: '#03544E',
    fontVariant: ['tabular-nums'],
    lineHeight: 20,
  },
  lbl: {
    fontSize: 8,
    fontWeight: '700',
    color: '#59606B',
    marginTop: 2,
    textTransform: 'uppercase',
  },
  datePill: {
    backgroundColor: 'rgba(3, 84, 78, 0.88)',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 3.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateText: {
    color: '#FFFDF7',
    fontSize: 9.5,
    fontWeight: '700',
  },
  body: {
    padding: 9,
    backgroundColor: '#FFFFFF',
  },
  wishRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#F4FBF9',
    borderWidth: 1,
    borderColor: '#D5ECE8',
    borderRadius: 12,
    paddingLeft: 12,
    paddingRight: 4,
    paddingVertical: 4,
  },
  capInput: {
    flex: 1,
    color: '#111315',
    fontSize: 12.5,
    fontWeight: '600',
    paddingVertical: 4,
  },
  btnMain: {
    minHeight: 34,
    borderRadius: 9,
    backgroundColor: '#03544E',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  btnMainText: {
    color: '#FFFDF7',
    fontSize: 12,
    fontWeight: '700',
  },
});
