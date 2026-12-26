import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useCoupleGames } from '../../lib/useCoupleGames';
import { FadeSlideIn } from '../MotionPrimitives';
import { palette } from './ui';
import {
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
  userId,
  myName,
  myAvatar,
  partnerId,
  partnerAvatar,
  profileEmail,
  partnerName,
  onSendPing,
}: {
  groupId: string;
  userId: string;
  myName: string;
  myAvatar?: string;
  partnerId?: string;
  partnerAvatar?: string;
  profileEmail?: string;
  partnerName: string;
  onSendPing: (message: string) => void;
}) {
  const isPreviewOwner = Boolean(profileEmail && PREVIEW_EMAILS.includes(profileEmail.trim().toLowerCase()));
  const [game, setGame] = useState<GameId>(null);
  const { state, updateGames } = useCoupleGames(groupId, userId);

  useEffect(() => { setGame(null); }, [groupId]);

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

  const bingoDone = state.bingo.filter(b => b.done).length;

  return (
    <FadeSlideIn style={{ gap: 14 }}>
      <Text style={{ color: '#4B5956', fontSize: 14, fontWeight: '500', paddingHorizontal: 2 }}>
        Main bareng biar nggak bosan
      </Text>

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

      {game === 'wheel' && (
        <SpinWheelGame
          items={state.wheelItems}
          lastSpin={state.wheelLast}
          myName={myName}
          partnerName={partnerName}
          onSaveItems={next => updateGames(prev => ({ ...prev, wheelItems: next }))}
          onRecordSpin={picked => updateGames(prev => ({ ...prev, wheelLast: { item: picked, by: myName, at: new Date().toISOString() } }))}
          onSendPing={onSendPing}
          onBack={() => setGame(null)}
        />
      )}
      {game === 'ttt' && (
        <ArenaGame
          userId={userId}
          myName={myName}
          myAvatar={myAvatar}
          partnerId={partnerId}
          partnerName={partnerName}
          partnerAvatar={partnerAvatar}
          ttt={state.ttt}
          suit={state.suit}
          onUpdate={updateGames}
          onSendPing={onSendPing}
          onBack={() => setGame(null)}
        />
      )}
      {game === 'tod' && (
        <TruthOrDareGame
          myName={myName}
          partnerName={partnerName}
          tod={state.tod}
          onUpdate={updateGames}
          onSendPing={onSendPing}
          onBack={() => setGame(null)}
        />
      )}
      {game === 'guess' && (
        <GuessLocationGame
          userId={userId}
          myName={myName}
          partnerName={partnerName}
          challenge={state.guess}
          onUpdate={updateGames}
          onSendPing={onSendPing}
          onBack={() => setGame(null)}
        />
      )}
      {game === 'bingo' && (
        <BingoGame
          myName={myName}
          bingo={state.bingo}
          onChange={next => updateGames(prev => ({ ...prev, bingo: next }))}
          onBack={() => setGame(null)}
        />
      )}
    </FadeSlideIn>
  );
}
