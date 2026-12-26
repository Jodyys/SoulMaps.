import { useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, TextInput, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { AppIcon } from '../../AppIcon';
import { ArchitecturalWheel, EMERALD, GameScreenModal, GOLD_LIGHT, HAIRLINE, INK, MUTED, SERIF } from './data';

export function SpinWheelGame({
  items,
  lastSpin,
  myName,
  partnerName,
  onSaveItems,
  onRecordSpin,
  onSendPing,
  onBack,
}: {
  items: string[];
  lastSpin?: { item: string; by: string; at: string } | null;
  myName: string;
  partnerName: string;
  onSaveItems: (next: string[]) => void;
  onRecordSpin: (picked: string) => void;
  onSendPing: (message: string) => void;
  onBack: () => void;
}) {
  const [input, setInput] = useState('');
  const [spinning, setSpinning] = useState(false);
  const spinAnim = useRef(new Animated.Value(0)).current;
  const spinDeg = useRef(0);

  const addItem = () => {
    const v = input.trim();
    if (v && !items.includes(v)) {
      onSaveItems([...items, v]);
      setInput('');
    }
  };

  const spin = () => {
    if (spinning || items.length < 2) return;
    setSpinning(true);
    const count = items.length;
    const picked = Math.floor(Math.random() * count);
    const sliceDeg = 360 / count;
    const targetMod = (360 - picked * sliceDeg) % 360;
    const currentMod = ((spinDeg.current % 360) + 360) % 360;
    const delta = ((targetMod - currentMod) + 360) % 360;
    const nextDeg = spinDeg.current + 1440 + delta;
    spinDeg.current = nextDeg;
    Animated.timing(spinAnim, { toValue: nextDeg, duration: 2600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => {
      onRecordSpin(items[picked]);
      setSpinning(false);
    });
  };

  const rotate = spinAnim.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] });

  return (
    <GameScreenModal title="Putar Roda" subtitle="Makan atau ngedate apa?" onBack={onBack}>
      <View style={{ alignItems: 'center', paddingVertical: 6 }}>
        <View style={{ marginBottom: -14, zIndex: 3 }}>
          <Svg width={28} height={26} viewBox="0 0 28 26">
            <Polygon points="14,25 2,2 26,2" fill={EMERALD} stroke={GOLD_LIGHT} strokeWidth={2} />
          </Svg>
        </View>
        <View style={{ shadowColor: '#000', shadowOpacity: 0.16, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 8, borderRadius: 130 }}>
          <Animated.View style={{ transform: [{ rotate }] }}>
            <ArchitecturalWheel items={items} size={248} />
          </Animated.View>
        </View>
      </View>

      <Pressable
        disabled={spinning}
        onPress={spin}
        style={({ pressed }) => [{ minHeight: 52, borderRadius: 999, backgroundColor: EMERALD, alignItems: 'center', justifyContent: 'center', opacity: spinning ? 0.55 : pressed ? 0.9 : 1, shadowColor: EMERALD, shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 }]}
      >
        <Text style={{ color: '#FFFFFF', fontSize: 15.5, fontWeight: '700' }}>{spinning ? 'Memutar...' : 'Putar Sekarang'}</Text>
      </Pressable>

      {lastSpin && !spinning && (
        <View style={{ padding: 14, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
          <View style={{ flex: 1 }}>
            <Text style={{ color: MUTED, fontSize: 10.5, fontWeight: '700', letterSpacing: 0.8 }}>
              DIPUTAR OLEH {(lastSpin.by || myName).toUpperCase()}
            </Text>
            <Text style={{ color: INK, fontSize: 19, fontWeight: '700', fontFamily: SERIF, marginTop: 2 }}>{lastSpin.item}</Text>
          </View>
          <Pressable onPress={() => onSendPing(`Putar Roda memilih: ${lastSpin.item}!`)} style={{ paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999, backgroundColor: '#EBF3F0' }}>
            <Text style={{ color: EMERALD, fontSize: 12.5, fontWeight: '700' }}>Kabari {partnerName}</Text>
          </Pressable>
        </View>
      )}

      {/* Clean Pilihan Card below the CTA */}
      <View style={{ padding: 14, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ color: INK, fontSize: 13.5, fontWeight: '800' }}>Daftar Pilihan</Text>
          <Text style={{ color: MUTED, fontSize: 12 }}>{items.length} item</Text>
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>
          {items.map(item => (
            <Pressable
              key={item}
              onPress={() => items.length > 2 && onSaveItems(items.filter(x => x !== item))}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: '#FAF9F6', borderWidth: 1, borderColor: HAIRLINE }}
            >
              <Text style={{ color: INK, fontSize: 12.5, fontWeight: '600' }}>{item}</Text>
              {items.length > 2 && <AppIcon name="close" size={11} color={MUTED} />}
            </Pressable>
          ))}
        </View>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput
            value={input}
            onChangeText={setInput}
            onSubmitEditing={addItem}
            placeholder="Tambah pilihan (misal: Bakso)"
            placeholderTextColor={MUTED}
            style={{ flex: 1, minHeight: 42, borderRadius: 999, backgroundColor: '#FAF9F6', borderWidth: 1, borderColor: HAIRLINE, paddingHorizontal: 14, color: INK, fontSize: 13 }}
          />
          <Pressable onPress={addItem} style={{ minHeight: 42, paddingHorizontal: 16, borderRadius: 999, backgroundColor: EMERALD, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>Tambah</Text>
          </Pressable>
        </View>
      </View>
    </GameScreenModal>
  );
}
