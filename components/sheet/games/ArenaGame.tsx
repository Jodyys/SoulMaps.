import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import { ConfettiBurst } from '../../MotionPrimitives';
import { BINGO_LINES, DARES, EMERALD, GameScreenModal, HAIRLINE, INK, MUTED, SAND, TERRACOTTA, TRAY } from './data';

function checkWinner(next: (null | 'O' | 'X')[]) {
  for (const [a, b, c] of BINGO_LINES) {
    if (next[a] && next[a] === next[b] && next[a] === next[c]) return next[a];
  }
  return null;
}

function MarkSvg({ mark }: { mark: 'O' | 'X' }) {
  if (mark === 'O') {
    return (
      <Svg width={42} height={42} viewBox="0 0 44 44" fill="none">
        <Circle cx={22} cy={22} r={14} stroke={EMERALD} strokeWidth={4.5} />
      </Svg>
    );
  }
  return (
    <Svg width={42} height={42} viewBox="0 0 44 44" fill="none">
      <Path d="M11 11L33 33M33 11L11 33" stroke={TERRACOTTA} strokeWidth={4.5} strokeLinecap="round" />
    </Svg>
  );
}

export function ArenaGame({ partnerName, onBack }: { partnerName: string; onBack: () => void }) {
  const [mode, setMode] = useState<'ttt' | 'suit'>('ttt');
  const [board, setBoard] = useState<(null | 'O' | 'X')[]>(Array(9).fill(null));
  const [turn, setTurn] = useState<'O' | 'X'>('O');
  const [score, setScore] = useState({ o: 0, x: 0 });
  const [dareText, setDareText] = useState(DARES[0]);
  const [suitResult, setSuitResult] = useState<string | null>(null);
  const [confetti, setConfetti] = useState(0);

  const winner = checkWinner(board);
  const full = board.every(Boolean);

  const tapCell = (idx: number) => {
    if (board[idx] || winner) return;
    const next = [...board];
    next[idx] = turn;
    setBoard(next);
    const win = checkWinner(next);
    if (win) {
      setScore(s => (win === 'O' ? { ...s, o: s.o + 1 } : { ...s, x: s.x + 1 }));
      setConfetti(c => c + 1);
    } else {
      setTurn(t => (t === 'O' ? 'X' : 'O'));
    }
  };

  const playSuit = (pick: 'Batu' | 'Gunting' | 'Kertas') => {
    const opts = ['Batu', 'Gunting', 'Kertas'] as const;
    const cpu = opts[Math.floor(Math.random() * 3)];
    if (pick === cpu) setSuitResult(`Seri — sama-sama ${pick}`);
    else if ((pick === 'Batu' && cpu === 'Gunting') || (pick === 'Gunting' && cpu === 'Kertas') || (pick === 'Kertas' && cpu === 'Batu')) {
      setSuitResult(`Kamu menang (${pick} vs ${cpu})`);
      setScore(s => ({ ...s, o: s.o + 1 }));
      setConfetti(c => c + 1);
    } else {
      setSuitResult(`${partnerName} menang (${cpu}) — kena taruhan!`);
      setScore(s => ({ ...s, x: s.x + 1 }));
    }
  };

  return (
    <GameScreenModal title="Tic-Tac-Toe" onBack={onBack}>
      {/* Scoreboard Pill matching v2 Screen 2 */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: EMERALD, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: '#FFFFFF' }} />
          </View>
          <Text style={{ color: INK, fontSize: 13.5, fontWeight: '700' }}>Kamu</Text>
        </View>
        <Text style={{ color: INK, fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: 1 }}>{score.o} : {score.x}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text numberOfLines={1} style={{ color: INK, fontSize: 13.5, fontWeight: '700', maxWidth: 84 }}>{partnerName}</Text>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: TERRACOTTA, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>✕</Text>
          </View>
        </View>
      </View>

      {mode === 'ttt' ? (
        <View style={{ gap: 12 }}>
          <View style={{ position: 'relative', padding: 12, borderRadius: 24, backgroundColor: TRAY, borderWidth: 1, borderColor: HAIRLINE }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {board.map((cell, idx) => (
                <Pressable
                  key={idx}
                  onPress={() => tapCell(idx)}
                  style={{ width: '31%', aspectRatio: 1, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}
                >
                  {cell ? <MarkSvg mark={cell} /> : null}
                </Pressable>
              ))}
            </View>
            <ConfettiBurst trigger={confetti} />
          </View>
          {(winner || full) && (
            <Pressable onPress={() => { setBoard(Array(9).fill(null)); setTurn('O'); setDareText(DARES[Math.floor(Math.random() * DARES.length)]); }} style={{ minHeight: 46, borderRadius: 999, backgroundColor: EMERALD, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#FFFFFF', fontSize: 14.5, fontWeight: '700' }}>{winner ? `${winner} Menang — Main Lagi` : 'Seri — Main Lagi'}</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <View style={{ gap: 14, alignItems: 'center', paddingVertical: 18 }}>
          <Text style={{ color: MUTED, fontSize: 13.5 }}>Pilih cepat lawan {partnerName}:</Text>
          <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
            {(['Batu', 'Gunting', 'Kertas'] as const).map(opt => (
              <Pressable key={opt} onPress={() => playSuit(opt)} style={({ pressed }) => [{ flex: 1, minHeight: 64, borderRadius: 18, backgroundColor: pressed ? TRAY : '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6, elevation: 2 }]}>
                <Text style={{ color: EMERALD, fontSize: 15, fontWeight: '800' }}>{opt}</Text>
              </Pressable>
            ))}
          </View>
          {suitResult && <Text style={{ color: INK, fontSize: 15, fontWeight: '700', textAlign: 'center' }}>{suitResult}</Text>}
        </View>
      )}

      {/* Bet Strip */}
      <View style={{ paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, backgroundColor: SAND, alignItems: 'center' }}>
        <Text style={{ color: '#3E3629', fontSize: 12.5, fontWeight: '600' }}>
          <Text style={{ fontWeight: '800' }}>Taruhan:</Text> {dareText}
        </Text>
      </View>

      {/* Bottom Segmented Toggle */}
      <View style={{ flexDirection: 'row', backgroundColor: '#EAE8E2', borderRadius: 999, padding: 4 }}>
        {(['ttt', 'suit'] as const).map(m => (
          <Pressable key={m} onPress={() => setMode(m)} style={{ flex: 1, paddingVertical: 10, borderRadius: 999, backgroundColor: mode === m ? EMERALD : 'transparent', alignItems: 'center' }}>
            <Text style={{ color: mode === m ? '#FFFFFF' : MUTED, fontSize: 13.5, fontWeight: '700' }}>{m === 'ttt' ? 'Tic-Tac-Toe' : 'Suit'}</Text>
          </Pressable>
        ))}
      </View>
    </GameScreenModal>
  );
}
