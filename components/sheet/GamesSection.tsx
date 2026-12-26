import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { FadeSlideIn } from '../MotionPrimitives';
import { palette } from './ui';
import {
  DEFAULT_BINGO,
  DEFAULT_WHEEL,
  EMERALD,
  HUB_MINT,
  HUB_TEAL,
  HubBingoArt,
  HubGuessArt,
  HubTodArt,
  HubTttArt,
  HubWheelArt,
  PREVIEW_EMAILS,
} from './games/data';
import { SpinWheelGame } from './games/SpinWheelGame';
import { ArenaGame } from './games/ArenaGame';
import { BingoGame, GuessLocationGame, TruthOrDareGame } from './games/MoreGames';

type GameId = null | 'wheel' | 'ttt' | 'tod' | 'guess' | 'bingo';

export function GamesSection({
  groupId,
  profileEmail,
  partnerName,
  onSendPing,
}: {
  groupId: string;
  profileEmail?: string;
  partnerName: string;
  onSendPing: (message: string) => void;
}) {
  const isPreviewOwner = Boolean(profileEmail && PREVIEW_EMAILS.includes(profileEmail.trim().toLowerCase()));
  const [game, setGame] = useState<GameId>(null);

  const wheelKey = `soulmaps:wheel:${groupId}`;
  const [wheelItems, setWheelItems] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(wheelKey) || 'null');
      if (Array.isArray(saved) && saved.length >= 2) return saved;
    } catch {}
    return DEFAULT_WHEEL;
  });

  const bingoKey = `soulmaps:bingo:${groupId}`;
  const [bingo, setBingo] = useState<{ id: string; label: string; done: boolean }[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(bingoKey) || 'null');
      if (Array.isArray(saved) && saved.length === 9) return saved;
    } catch {}
    return DEFAULT_BINGO;
  });

  useEffect(() => {
    setGame(null);
    try {
      const w = JSON.parse(localStorage.getItem(wheelKey) || 'null');
      setWheelItems(Array.isArray(w) && w.length >= 2 ? w : DEFAULT_WHEEL);
    } catch { setWheelItems(DEFAULT_WHEEL); }
    try {
      const b = JSON.parse(localStorage.getItem(bingoKey) || 'null');
      setBingo(Array.isArray(b) && b.length === 9 ? b : DEFAULT_BINGO);
    } catch { setBingo(DEFAULT_BINGO); }
  }, [wheelKey, bingoKey]);

  const saveWheel = (next: string[]) => {
    setWheelItems(next);
    try { localStorage.setItem(wheelKey, JSON.stringify(next)); } catch {}
  };
  const saveBingo = (next: { id: string; label: string; done: boolean }[]) => {
    setBingo(next);
    try { localStorage.setItem(bingoKey, JSON.stringify(next)); } catch {}
  };

  if (!isPreviewOwner) {
    return (
      <FadeSlideIn style={{ paddingVertical: 22, alignItems: 'center', gap: 14 }}>
        <HubWheelArt size={78} />
        <View style={{ alignItems: 'center', gap: 6, maxWidth: 270 }}>
          <View style={{ paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, backgroundColor: HUB_MINT }}>
            <Text style={{ color: EMERALD, fontSize: 11.5, fontWeight: '800', letterSpacing: 0.6 }}>COMING SOON</Text>
          </View>
          <Text style={{ color: palette.ink, fontSize: 19, fontWeight: '800', letterSpacing: -0.4, marginTop: 2 }}>Mini-Games Berdua</Text>
          <Text style={{ color: palette.secondary, fontSize: 13.5, textAlign: 'center', lineHeight: 20 }}>
            Putar Roda, Tic-Tac-Toe, Truth or Dare, dan Couple Bingo lagi disiapin biar makin seru bareng {partnerName}.
          </Text>
        </View>
      </FadeSlideIn>
    );
  }

  const bingoDone = bingo.filter(b => b.done).length;

  return (
    <FadeSlideIn style={{ gap: 14 }}>
      <Text style={{ color: '#4B5956', fontSize: 14, fontWeight: '500', paddingHorizontal: 2 }}>
        Main bareng biar nggak bosan
      </Text>

      {/* Featured Mint Card matching soulmaps_games_tab_ui_1798265952036.jpg 1:1 */}
      <Pressable
        accessibilityRole="button"
        onPress={() => setGame('wheel')}
        style={({ pressed }) => [{
          flexDirection: 'row', alignItems: 'center', gap: 18, padding: 18, borderRadius: 20,
          backgroundColor: HUB_MINT, opacity: pressed ? 0.92 : 1,
        }]}
      >
        <HubWheelArt size={84} />
        <View style={{ flex: 1, alignItems: 'flex-start', gap: 4 }}>
          <Text style={{ color: palette.ink, fontSize: 18.5, fontWeight: '800', letterSpacing: -0.3 }}>Putar Roda</Text>
          <Text style={{ color: '#53625F', fontSize: 13.5, lineHeight: 18 }}>Bingung makan / ngedate apa?</Text>
          <View style={{ marginTop: 6, paddingHorizontal: 18, paddingVertical: 7, borderRadius: 999, backgroundColor: HUB_TEAL }}>
            <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700' }}>Main</Text>
          </View>
        </View>
      </Pressable>

      {/* 2x2 Grid with Custom Flat-Vector Spot Illustrations matching mockup 1:1 */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        <Pressable
          accessibilityRole="button"
          onPress={() => setGame('ttt')}
          style={({ pressed }) => [{ width: '48%', padding: 16, borderRadius: 18, backgroundColor: pressed ? '#FAF9F6' : '#FFFFFF', borderWidth: 1, borderColor: '#E5ECE9', gap: 12 }]}
        >
          <HubTttArt />
          <View style={{ gap: 3 }}>
            <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 15, fontWeight: '800', letterSpacing: -0.2 }}>Tic-Tac-Toe & Suit</Text>
            <Text numberOfLines={1} style={{ color: '#687673', fontSize: 12.5 }}>Adu cepat + dare lucu</Text>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => setGame('tod')}
          style={({ pressed }) => [{ width: '48%', padding: 16, borderRadius: 18, backgroundColor: pressed ? '#FAF9F6' : '#FFFFFF', borderWidth: 1, borderColor: '#E5ECE9', gap: 12 }]}
        >
          <HubTodArt />
          <View style={{ gap: 3 }}>
            <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 15, fontWeight: '800', letterSpacing: -0.2 }}>Truth or Dare</Text>
            <Text numberOfLines={1} style={{ color: '#687673', fontSize: 12.5 }}>Kartu santai & romantis</Text>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => setGame('guess')}
          style={({ pressed }) => [{ width: '48%', padding: 16, borderRadius: 18, backgroundColor: pressed ? '#FAF9F6' : '#FFFFFF', borderWidth: 1, borderColor: '#E5ECE9', gap: 12 }]}
        >
          <HubGuessArt />
          <View style={{ gap: 3 }}>
            <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 15, fontWeight: '800', letterSpacing: -0.2 }}>Tebak Lokasi</Text>
            <Text numberOfLines={1} style={{ color: '#687673', fontSize: 12.5 }}>Kirim foto, tebak di mana</Text>
          </View>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          onPress={() => setGame('bingo')}
          style={({ pressed }) => [{ width: '48%', padding: 16, borderRadius: 18, backgroundColor: pressed ? '#FAF9F6' : '#FFFFFF', borderWidth: 1, borderColor: '#E5ECE9', gap: 12 }]}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <HubBingoArt />
            <View style={{ paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999, backgroundColor: HUB_MINT }}>
              <Text style={{ color: HUB_TEAL, fontSize: 12, fontWeight: '800', fontVariant: ['tabular-nums'] }}>{bingoDone}/9</Text>
            </View>
          </View>
          <View style={{ gap: 3 }}>
            <Text numberOfLines={1} style={{ color: palette.ink, fontSize: 15, fontWeight: '800', letterSpacing: -0.2 }}>Couple Bingo</Text>
            <Text numberOfLines={1} style={{ color: '#687673', fontSize: 12.5 }}>{bingoDone}/9 target bulan ini</Text>
          </View>
        </Pressable>
      </View>

      {game === 'wheel' && <SpinWheelGame items={wheelItems} partnerName={partnerName} onSaveItems={saveWheel} onSendPing={onSendPing} onBack={() => setGame(null)} />}
      {game === 'ttt' && <ArenaGame partnerName={partnerName} onBack={() => setGame(null)} />}
      {game === 'tod' && <TruthOrDareGame partnerName={partnerName} onSendPing={onSendPing} onBack={() => setGame(null)} />}
      {game === 'guess' && <GuessLocationGame partnerName={partnerName} onSendPing={onSendPing} onBack={() => setGame(null)} />}
      {game === 'bingo' && <BingoGame bingo={bingo} onChange={saveBingo} onBack={() => setGame(null)} />}
    </FadeSlideIn>
  );
}
