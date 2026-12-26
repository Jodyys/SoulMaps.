import { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { AppIcon } from '../../AppIcon';
import { ConfettiBurst, ProgressRing } from '../../MotionPrimitives';
import { BINGO_LINES, EMERALD, GameScreenModal, HAIRLINE, INK, MUTED, SERIF, TarotOrnamentFrame, TERRACOTTA, TOD_PROMPTS, TRAY, type TodMode } from './data';

export function TruthOrDareGame({ partnerName, onSendPing, onBack }: { partnerName: string; onSendPing: (m: string) => void; onBack: () => void }) {
  const [mode, setMode] = useState<TodMode>('santai');
  const [kind, setKind] = useState<'truth' | 'dare'>('truth');
  const [prompt, setPrompt] = useState(TOD_PROMPTS.santai.truth[0]);

  const draw = (k: 'truth' | 'dare', m: TodMode = mode) => {
    const pool = TOD_PROMPTS[m][k];
    setKind(k);
    setPrompt(pool[Math.floor(Math.random() * pool.length)]);
  };

  return (
    <GameScreenModal title="Truth or Dare" onBack={onBack}>
      {/* Segmented Bar matching v2 Screen 3 */}
      <View style={{ flexDirection: 'row', backgroundColor: '#ECEAE4', borderRadius: 999, padding: 4 }}>
        {(['santai', 'romantis', 'lucu'] as TodMode[]).map(m => (
          <Pressable key={m} onPress={() => { setMode(m); draw(kind, m); }} style={{ flex: 1, paddingVertical: 8, borderRadius: 999, backgroundColor: mode === m ? EMERALD : 'transparent', alignItems: 'center' }}>
            <Text style={{ color: mode === m ? '#FFFFFF' : MUTED, fontSize: 13, fontWeight: '700', textTransform: 'capitalize' }}>{m}</Text>
          </Pressable>
        ))}
      </View>

      {/* Stacked Fanned Casino/Tarot Deck matching v2 Screen 3 */}
      <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 14 }}>
        <View style={{ width: '84%', height: 330, position: 'relative', alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ position: 'absolute', width: '96%', height: 316, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, transform: [{ rotate: '-5deg' }, { translateX: -6 }], shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 10, elevation: 2 }} />
          <View style={{ position: 'absolute', width: '96%', height: 316, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, transform: [{ rotate: '4.5deg' }, { translateX: 6 }], shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 10, elevation: 2 }} />
          <Pressable
            onPress={() => draw(kind)}
            style={{
              width: '100%',
              height: 326,
              borderRadius: 20,
              backgroundColor: kind === 'truth' ? EMERALD : TERRACOTTA,
              paddingHorizontal: 28,
              paddingVertical: 30,
              justifyContent: 'center',
              alignItems: 'center',
              overflow: 'hidden',
              shadowColor: '#000',
              shadowOpacity: 0.18,
              shadowRadius: 16,
              shadowOffset: { width: 0, height: 8 },
              elevation: 7,
            }}
          >
            <TarotOrnamentFrame />
            <Text style={{ color: '#FFFFFF', fontSize: 20, fontWeight: '600', fontFamily: SERIF, textAlign: 'center', lineHeight: 30 }}>
              {prompt}
            </Text>
          </Pressable>
        </View>
      </View>

      <View style={{ flexDirection: 'row', gap: 12 }}>
        <Pressable onPress={() => draw('truth')} style={{ flex: 1, minHeight: 50, borderRadius: 999, backgroundColor: EMERALD, alignItems: 'center', justifyContent: 'center', shadowColor: EMERALD, shadowOpacity: 0.2, shadowRadius: 8, elevation: 3 }}>
          <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>Truth</Text>
        </Pressable>
        <Pressable onPress={() => draw('dare')} style={{ flex: 1, minHeight: 50, borderRadius: 999, backgroundColor: TERRACOTTA, alignItems: 'center', justifyContent: 'center', shadowColor: TERRACOTTA, shadowOpacity: 0.2, shadowRadius: 8, elevation: 3 }}>
          <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>Dare</Text>
        </Pressable>
      </View>

      <Pressable onPress={() => onSendPing(`[${kind.toUpperCase()}] ${prompt}`)} style={{ minHeight: 44, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: INK, fontSize: 13.5, fontWeight: '700' }}>Kirim ke {partnerName}</Text>
      </Pressable>
    </GameScreenModal>
  );
}

export function GuessLocationGame({ partnerName, onSendPing, onBack }: { partnerName: string; onSendPing: (m: string) => void; onBack: () => void }) {
  const [photo, setPhoto] = useState<string | null>(null);
  const [hint, setHint] = useState('');
  const [answer, setAnswer] = useState('');

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!res.canceled && res.assets[0]?.uri) setPhoto(res.assets[0].uri);
  };

  return (
    <GameScreenModal title="Tebak Lokasi" subtitle="Kirim foto sudut tempatmu" onBack={onBack}>
      <Pressable onPress={pickPhoto} style={{ height: 220, borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
        {photo ? (
          <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        ) : (
          <View style={{ alignItems: 'center', gap: 8 }}>
            <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#EBF3F0', alignItems: 'center', justifyContent: 'center' }}>
              <AppIcon name="camera-outline" size={22} color={EMERALD} />
            </View>
            <Text style={{ color: INK, fontSize: 14, fontWeight: '700' }}>Pilih foto sudut tempatmu</Text>
            <Text style={{ color: MUTED, fontSize: 12 }}>Biar {partnerName} menebak kamu lagi di mana</Text>
          </View>
        )}
      </Pressable>
      <TextInput value={hint} onChangeText={setHint} placeholder="Petunjuk singkat (misal: Dekat kantor)" placeholderTextColor={MUTED} style={{ minHeight: 48, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, paddingHorizontal: 16, color: INK, fontSize: 14 }} />
      <TextInput value={answer} onChangeText={setAnswer} placeholder="Tulis tebakan atau jawaban..." placeholderTextColor={MUTED} style={{ minHeight: 48, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, paddingHorizontal: 16, color: INK, fontSize: 14 }} />
      <Pressable
        disabled={!hint.trim() && !answer.trim()}
        onPress={() => {
          onSendPing(`Tebak lokasi! ${hint ? `Petunjuk: ${hint}. ` : ''}${answer ? `Tebakan: ${answer}` : ''}`.trim());
          setHint(''); setAnswer('');
        }}
        style={({ pressed }) => [{ minHeight: 52, borderRadius: 999, backgroundColor: EMERALD, alignItems: 'center', justifyContent: 'center', opacity: (!hint.trim() && !answer.trim()) ? 0.45 : pressed ? 0.9 : 1 }]}
      >
        <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>Kirim ke {partnerName}</Text>
      </Pressable>
    </GameScreenModal>
  );
}

export function BingoGame({
  bingo,
  onChange,
  onBack,
}: {
  bingo: { id: string; label: string; done: boolean }[];
  onChange: (next: { id: string; label: string; done: boolean }[]) => void;
  onBack: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [confetti, setConfetti] = useState(0);
  const doneCount = bingo.filter(b => b.done).length;
  const hasLine = BINGO_LINES.some(line => line.every(i => bingo[i]?.done));
  const minToBingo = hasLine ? 0 : Math.min(...BINGO_LINES.map(line => line.filter(i => !bingo[i]?.done).length));

  const toggle = (id: string) => {
    const next = bingo.map(b => (b.id === id ? { ...b, done: !b.done } : b));
    if (!hasLine && BINGO_LINES.some(line => line.every(i => next[i]?.done))) setConfetti(c => c + 1);
    onChange(next);
  };

  return (
    <GameScreenModal
      title="Couple Bingo"
      onBack={onBack}
      right={<ProgressRing progress={doneCount / 9} size={50} strokeWidth={3.5} color={EMERALD} trackColor="#E3E1DB" label={`${doneCount}/9`} />}
    >
      <View style={{ position: 'relative', marginTop: 6 }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
          {bingo.map(tile => (
            <Pressable
              key={tile.id}
              onPress={() => toggle(tile.id)}
              style={{
                width: '31%',
                aspectRatio: 1,
                borderRadius: 16,
                padding: 10,
                borderWidth: 1,
                borderColor: tile.done ? EMERALD : HAIRLINE,
                backgroundColor: tile.done ? EMERALD : '#FFFFFF',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {tile.done && (
                <View style={{ position: 'absolute', top: 8, right: 9 }}>
                  <AppIcon name="checkmark" size={13} color="#FFFFFF" />
                </View>
              )}
              <Text numberOfLines={2} style={{ color: tile.done ? '#FFFFFF' : INK, fontSize: 13, fontWeight: '600', textAlign: 'center', lineHeight: 17 }}>
                {tile.label}
              </Text>
            </Pressable>
          ))}
        </View>
        <ConfettiBurst trigger={confetti} />
      </View>

      <View style={{ paddingVertical: 12, paddingHorizontal: 16, borderRadius: 12, backgroundColor: TRAY, alignItems: 'center' }}>
        <Text style={{ color: INK, fontSize: 13, fontWeight: '600' }}>
          {hasLine ? '1 garis penuh tercapai — BINGO!' : `${minToBingo} kotak lagi menuju Bingo`}
        </Text>
      </View>

      {adding ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput value={draft} onChangeText={setDraft} placeholder="Tulis target baru..." placeholderTextColor={MUTED} style={{ flex: 1, minHeight: 46, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, paddingHorizontal: 16, color: INK, fontSize: 13.5 }} />
          <Pressable
            onPress={() => {
              const v = draft.trim();
              if (v) {
                const idx = bingo.findIndex(b => !b.done);
                const targetIdx = idx >= 0 ? idx : 0;
                onChange(bingo.map((b, i) => (i === targetIdx ? { ...b, label: v, done: false } : b)));
              }
              setDraft(''); setAdding(false);
            }}
            style={{ minHeight: 46, paddingHorizontal: 18, borderRadius: 999, backgroundColor: EMERALD, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>Simpan</Text>
          </Pressable>
        </View>
      ) : (
        <Pressable onPress={() => setAdding(true)} style={{ minHeight: 48, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#DCDAD3', alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: INK, fontSize: 14, fontWeight: '700' }}>+  Tambah Target</Text>
        </Pressable>
      )}
    </GameScreenModal>
  );
}
