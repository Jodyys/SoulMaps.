import { useState } from 'react';
import { Image, Pressable, Text, TextInput, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import type { BingoTile, CoupleGamesState, GuessChallenge } from '../../../lib/useCoupleGames';
import { AppIcon } from '../../AppIcon';
import { ConfettiBurst, ProgressRing } from '../../MotionPrimitives';
import { BINGO_LINES, EMERALD, GameScreenModal, HAIRLINE, INK, MUTED, SERIF, TarotOrnamentFrame, TERRACOTTA, TOD_PROMPTS, TRAY, type TodMode } from './data';

export function TruthOrDareGame({
  myName,
  partnerName,
  tod,
  onUpdate,
  onSendPing,
  onBack,
}: {
  myName: string;
  partnerName: string;
  tod: CoupleGamesState['tod'];
  onUpdate: (updater: (prev: CoupleGamesState) => CoupleGamesState) => void;
  onSendPing: (m: string) => void;
  onBack: () => void;
}) {
  const draw = (k: 'truth' | 'dare', m: TodMode = tod.mode) => {
    const pool = TOD_PROMPTS[m][k];
    const nextPrompt = pool[Math.floor(Math.random() * pool.length)];
    onUpdate(prev => ({ ...prev, tod: { mode: m, kind: k, prompt: nextPrompt, by: myName } }));
  };

  return (
    <GameScreenModal title="Truth or Dare" subtitle={tod.by ? `Kartu aktif ditarik oleh ${tod.by}` : 'Kartu sinkron di kedua HP'} onBack={onBack}>
      <View style={{ flexDirection: 'row', backgroundColor: '#ECEAE4', borderRadius: 999, padding: 4 }}>
        {(['santai', 'romantis', 'lucu'] as TodMode[]).map(m => (
          <Pressable key={m} onPress={() => draw(tod.kind, m)} style={{ flex: 1, paddingVertical: 8, borderRadius: 999, backgroundColor: tod.mode === m ? EMERALD : 'transparent', alignItems: 'center' }}>
            <Text style={{ color: tod.mode === m ? '#FFFFFF' : MUTED, fontSize: 13, fontWeight: '700', textTransform: 'capitalize' }}>{m}</Text>
          </Pressable>
        ))}
      </View>

      <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 14 }}>
        <View style={{ width: '84%', height: 330, position: 'relative', alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ position: 'absolute', width: '96%', height: 316, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, transform: [{ rotate: '-5deg' }, { translateX: -6 }], shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 10, elevation: 2 }} />
          <View style={{ position: 'absolute', width: '96%', height: 316, borderRadius: 20, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, transform: [{ rotate: '4.5deg' }, { translateX: 6 }], shadowColor: '#000', shadowOpacity: 0.08, shadowRadius: 10, elevation: 2 }} />
          <Pressable
            onPress={() => draw(tod.kind)}
            style={{
              width: '100%',
              height: 326,
              borderRadius: 20,
              backgroundColor: tod.kind === 'truth' ? EMERALD : TERRACOTTA,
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
              {tod.prompt}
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

      <Pressable onPress={() => onSendPing(`[${tod.kind.toUpperCase()}] ${tod.prompt}`)} style={{ minHeight: 44, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ color: INK, fontSize: 13.5, fontWeight: '700' }}>Kabari {partnerName} buka kartu ini</Text>
      </Pressable>
    </GameScreenModal>
  );
}

export function GuessLocationGame({
  userId,
  myName,
  partnerName,
  challenge,
  onUpdate,
  onSendPing,
  onBack,
}: {
  userId: string;
  myName: string;
  partnerName: string;
  challenge?: GuessChallenge | null;
  onUpdate: (updater: (prev: CoupleGamesState) => CoupleGamesState) => void;
  onSendPing: (m: string) => void;
  onBack: () => void;
}) {
  const [creating, setCreating] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const [hint, setHint] = useState('');
  const [secret, setSecret] = useState('');
  const [guessText, setGuessText] = useState('');
  const [confetti, setConfetti] = useState(0);

  const pickPhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [4, 3], quality: 0.28, base64: true });
    if (!res.canceled && res.assets[0]?.base64 && res.assets[0].base64.length <= 500_000) {
      setPhoto(`data:image/jpeg;base64,${res.assets[0].base64}`);
    }
  };

  const publishChallenge = () => {
    if (!photo || !secret.trim()) return;
    const next: GuessChallenge = {
      id: `${Date.now()}`,
      senderId: userId,
      senderName: myName,
      photoDataUrl: photo,
      hint: hint.trim(),
      secretAnswer: secret.trim(),
    };
    onUpdate(prev => ({ ...prev, guess: next }));
    onSendPing(`${myName} kirim foto Tebak Lokasi!${hint.trim() ? ` Petunjuk: ${hint.trim()}` : ''}`);
    setPhoto(null); setHint(''); setSecret(''); setCreating(false);
  };

  const submitGuess = () => {
    if (!challenge || !guessText.trim()) return;
    const g = guessText.trim();
    const target = challenge.secretAnswer.toLowerCase();
    const cleanG = g.toLowerCase();
    const correct = cleanG.length >= 3 && (target.includes(cleanG) || cleanG.includes(target));
    if (correct) {
      setConfetti(c => c + 1);
      onSendPing(`${myName} berhasil menebak lokasi: ${challenge.secretAnswer}!`);
    }
    onUpdate(prev => ({
      ...prev,
      guess: prev.guess
        ? { ...prev.guess, solvedBy: correct ? myName : prev.guess.solvedBy, lastGuess: { by: myName, text: g, correct } }
        : null,
    }));
    setGuessText('');
  };

  const showActive = challenge && !creating;
  const isMyChallenge = challenge?.senderId === userId;

  return (
    <GameScreenModal title="Tebak Lokasi" subtitle="Kirim foto sudut tempatmu, pasangan menebak" onBack={onBack}>
      {showActive ? (
        <View style={{ gap: 14 }}>
          <View style={{ position: 'relative', height: 220, borderRadius: 22, overflow: 'hidden', backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE }}>
            <Image source={{ uri: challenge.photoDataUrl }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            {challenge.hint ? (
              <View style={{ position: 'absolute', top: 12, left: 12, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.92)' }}>
                <Text style={{ color: EMERALD, fontSize: 12, fontWeight: '700' }}>Petunjuk: {challenge.hint}</Text>
              </View>
            ) : null}
            <ConfettiBurst trigger={confetti} />
          </View>

          {challenge.solvedBy ? (
            <View style={{ padding: 14, borderRadius: 16, backgroundColor: '#EBF3F0', alignItems: 'center', gap: 4 }}>
              <Text style={{ color: EMERALD, fontSize: 14, fontWeight: '800' }}>Ditebak benar oleh {challenge.solvedBy}!</Text>
              <Text style={{ color: INK, fontSize: 15, fontWeight: '700' }}>Lokasi: {challenge.secretAnswer}</Text>
            </View>
          ) : isMyChallenge ? (
            <View style={{ padding: 14, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, gap: 4 }}>
              <Text style={{ color: INK, fontSize: 13.5, fontWeight: '700' }}>Menunggu {partnerName} menebak...</Text>
              <Text style={{ color: MUTED, fontSize: 12.5 }}>Jawaban rahasiamu: {challenge.secretAnswer}</Text>
              {challenge.lastGuess && (
                <Text style={{ color: TERRACOTTA, fontSize: 12.5, fontWeight: '600', marginTop: 4 }}>
                  Tebakan terakhir {challenge.lastGuess.by}: “{challenge.lastGuess.text}” (belum tepat)
                </Text>
              )}
            </View>
          ) : (
            <View style={{ gap: 10 }}>
              <Text style={{ color: INK, fontSize: 14, fontWeight: '700' }}>Foto dari {challenge.senderName} — lagi di mana nih?</Text>
              {challenge.lastGuess && !challenge.lastGuess.correct && (
                <Text style={{ color: TERRACOTTA, fontSize: 12.5, fontWeight: '600' }}>“{challenge.lastGuess.text}” belum tepat, coba lagi!</Text>
              )}
              <TextInput value={guessText} onChangeText={setGuessText} onSubmitEditing={submitGuess} placeholder="Tulis tebakan lokasimu..." placeholderTextColor={MUTED} style={{ minHeight: 48, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, paddingHorizontal: 16, color: INK, fontSize: 14 }} />
              <Pressable disabled={!guessText.trim()} onPress={submitGuess} style={{ minHeight: 50, borderRadius: 999, backgroundColor: EMERALD, alignItems: 'center', justifyContent: 'center', opacity: guessText.trim() ? 1 : 0.45 }}>
                <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>Kirim Tebakan</Text>
              </Pressable>
            </View>
          )}

          <Pressable onPress={() => setCreating(true)} style={{ minHeight: 46, borderRadius: 999, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: INK, fontSize: 13.5, fontWeight: '700' }}>+ Buat Tantangan Foto Baru</Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ gap: 12 }}>
          <Pressable onPress={pickPhoto} style={{ height: 210, borderRadius: 22, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
            {photo ? (
              <Image source={{ uri: photo }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
            ) : (
              <View style={{ alignItems: 'center', gap: 8 }}>
                <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: '#EBF3F0', alignItems: 'center', justifyContent: 'center' }}>
                  <AppIcon name="camera-outline" size={22} color={EMERALD} />
                </View>
                <Text style={{ color: INK, fontSize: 14, fontWeight: '700' }}>Pilih foto sudut tempatmu</Text>
                <Text style={{ color: MUTED, fontSize: 12 }}>Foto langsung tampil di HP {partnerName}</Text>
              </View>
            )}
          </Pressable>
          <TextInput value={secret} onChangeText={setSecret} placeholder="Jawaban lokasi sebenarnya (wajib, rahasia)" placeholderTextColor={MUTED} style={{ minHeight: 48, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, paddingHorizontal: 16, color: INK, fontSize: 14 }} />
          <TextInput value={hint} onChangeText={setHint} placeholder="Petunjuk singkat (opsional, misal: Dekat kantor)" placeholderTextColor={MUTED} style={{ minHeight: 48, borderRadius: 14, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, paddingHorizontal: 16, color: INK, fontSize: 14 }} />
          <Pressable
            disabled={!photo || !secret.trim()}
            onPress={publishChallenge}
            style={({ pressed }) => [{ minHeight: 52, borderRadius: 999, backgroundColor: EMERALD, alignItems: 'center', justifyContent: 'center', opacity: (!photo || !secret.trim()) ? 0.45 : pressed ? 0.9 : 1 }]}
          >
            <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '700' }}>Kirim Foto ke {partnerName}</Text>
          </Pressable>
          {challenge && (
            <Pressable onPress={() => setCreating(false)} style={{ alignItems: 'center', paddingVertical: 6 }}>
              <Text style={{ color: MUTED, fontSize: 13, fontWeight: '600' }}>Kembali ke tantangan aktif</Text>
            </Pressable>
          )}
        </View>
      )}
    </GameScreenModal>
  );
}

export function BingoGame({
  myName,
  bingo,
  onChange,
  onBack,
}: {
  myName: string;
  bingo: BingoTile[];
  onChange: (next: BingoTile[]) => void;
  onBack: () => void;
}) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [confetti, setConfetti] = useState(0);
  const doneCount = bingo.filter(b => b.done).length;
  const hasLine = BINGO_LINES.some(line => line.every(i => bingo[i]?.done));
  const minToBingo = hasLine ? 0 : Math.min(...BINGO_LINES.map(line => line.filter(i => !bingo[i]?.done).length));

  const toggle = (id: string) => {
    const next = bingo.map(b => (b.id === id ? { ...b, done: !b.done, doneBy: !b.done ? myName : undefined } : b));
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
                onChange(bingo.map((b, i) => (i === targetIdx ? { ...b, label: v, done: false, doneBy: undefined } : b)));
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
