import { useRef, useState } from 'react';
import { Animated, Easing, Pressable, Text, TextInput, View } from 'react-native';
import Svg, { Polygon } from 'react-native-svg';
import { AppIcon } from '../../AppIcon';
import { ArchitecturalWheel, EMERALD, GameScreenModal, GOLD_LIGHT, HAIRLINE, INK, MUTED, SERIF } from './data';

export function SpinWheelGame({
  items,
  partnerName,
  onSaveItems,
  onSendPing,
  onBack,
}: {
  items: string[];
  partnerName: string;
  onSaveItems: (next: string[]) => void;
  onSendPing: (message: string) => void;
  onBack: () => void;
}) {
  const [input, setInput] = useState('');
  const [result, setResult] = useState<string | null>(null);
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
    setResult(null);
    const count = items.length;
    const picked = Math.floor(Math.random() * count);
    const sliceDeg = 360 / count;
    const targetMod = (360 - picked * sliceDeg) % 360;
    const currentMod = ((spinDeg.current % 360) + 360) % 360;
    const delta = ((targetMod - currentMod) + 360) % 360;
    const nextDeg = spinDeg.current + 1440 + delta;
    spinDeg.current = nextDeg;
    Animated.timing(spinAnim, { toValue: nextDeg, duration: 2600, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(() => {
      setResult(items[picked]);
      setSpinning(false);
    });
  };

  const rotate = spinAnim.interpolate({ inputRange: [0, 360], outputRange: ['0deg', '360deg'] });

  return (
    <GameScreenModal title="Putar Roda" subtitle="Makan atau ngedate apa?" onBack={onBack}>
      <View style={{ alignItems: 'center', paddingVertical: 8 }}>
        <View style={{ marginBottom: -14, zIndex: 3 }}>
          <Svg width={28} height={26} viewBox="0 0 28 26">
            <Polygon points="14,25 2,2 26,2" fill={EMERALD} stroke={GOLD_LIGHT} strokeWidth={2} />
          </Svg>
        </View>
        <View style={{ shadowColor: '#000', shadowOpacity: 0.16, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 8, borderRadius: 130 }}>
          <Animated.View style={{ transform: [{ rotate }] }}>
            <ArchitecturalWheel items={items} size={252} />
          </Animated.View>
        </View>
      </View>

      {result && (
        <View style={{ padding: 16, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, alignItems: 'center', gap: 8 }}>
          <Text style={{ color: MUTED, fontSize: 11, fontWeight: '700', letterSpacing: 1 }}>PILIHAN HARI INI</Text>
          <Text style={{ color: INK, fontSize: 22, fontWeight: '700', fontFamily: SERIF }}>{result}</Text>
          <Pressable onPress={() => onSendPing(`Putar Roda memilih: ${result}!`)} style={{ paddingHorizontal: 16, paddingVertical: 8, borderRadius: 999, backgroundColor: EMERALD }}>
            <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '700' }}>Kirim ke {partnerName}</Text>
          </Pressable>
        </View>
      )}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
        {items.map(item => (
          <Pressable
            key={item}
            onPress={() => items.length > 2 && onSaveItems(items.filter(x => x !== item))}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 13, paddingVertical: 7, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE }}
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
          placeholder="Tambah pilihan sendiri..."
          placeholderTextColor={MUTED}
          style={{ flex: 1, minHeight: 46, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, paddingHorizontal: 16, color: INK, fontSize: 13.5 }}
        />
        <Pressable onPress={addItem} style={{ minHeight: 46, paddingHorizontal: 18, borderRadius: 999, backgroundColor: '#EBF3F0', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: EMERALD, fontSize: 13, fontWeight: '700' }}>+ Tambah</Text>
        </Pressable>
      </View>

      <Pressable
        disabled={spinning}
        onPress={spin}
        style={({ pressed }) => [{ minHeight: 52, borderRadius: 999, backgroundColor: EMERALD, alignItems: 'center', justifyContent: 'center', opacity: spinning ? 0.55 : pressed ? 0.9 : 1, shadowColor: EMERALD, shadowOpacity: 0.25, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 4 }]}
      >
        <Text style={{ color: '#FFFFFF', fontSize: 15.5, fontWeight: '700' }}>{spinning ? 'Memutar...' : 'Putar Sekarang'}</Text>
      </Pressable>
    </GameScreenModal>
  );
}
