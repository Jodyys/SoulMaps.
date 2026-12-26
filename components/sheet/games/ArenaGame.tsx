import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { CoupleGamesState, SuitChoice } from '../../../lib/useCoupleGames';
import { ConfettiBurst } from '../../MotionPrimitives';
import { BINGO_LINES, DARES, EMERALD, GameScreenModal, HAIRLINE, INK, MUTED, SAND, TERRACOTTA, TRAY } from './data';

function checkWinner(next: (null | 'O' | 'X')[]) {
  for (const [a, b, c] of BINGO_LINES) {
    if (next[a] && next[a] === next[b] && next[a] === next[c]) return next[a];
  }
  return null;
}

function beats(a: SuitChoice, b: SuitChoice) {
  return (a === 'Batu' && b === 'Gunting') || (a === 'Gunting' && b === 'Kertas') || (a === 'Kertas' && b === 'Batu');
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

export function ArenaGame({
  userId,
  myName,
  partnerId,
  partnerName,
  ttt,
  suit,
  onUpdate,
  onSendPing,
  onBack,
}: {
  userId: string;
  myName: string;
  partnerId?: string;
  partnerName: string;
  ttt: CoupleGamesState['ttt'];
  suit: CoupleGamesState['suit'];
  onUpdate: (updater: (prev: CoupleGamesState) => CoupleGamesState) => void;
  onSendPing: (message: string) => void;
  onBack: () => void;
}) {
  const [mode, setMode] = useState<'ttt' | 'suit'>('ttt');
  const [confetti, setConfetti] = useState(0);

  // Deterministic marks so player 1 is always O and player 2 is always X across both phones
  const myMark: 'O' | 'X' = !partnerId || userId < partnerId ? 'O' : 'X';
  const oName = myMark === 'O' ? myName : partnerName;
  const xName = myMark === 'X' ? myName : partnerName;

  const winner = checkWinner(ttt.board);
  const full = ttt.board.every(Boolean);
  const isMyTurn = !partnerId || ttt.turn === myMark;

  const tapCell = (idx: number) => {
    if (ttt.board[idx] || winner || !isMyTurn) return;
    const nextBoard = [...ttt.board];
    nextBoard[idx] = myMark;
    const win = checkWinner(nextBoard);
    if (win) setConfetti(c => c + 1);
    onUpdate(prev => ({
      ...prev,
      ttt: {
        ...prev.ttt,
        board: nextBoard,
        turn: myMark === 'O' ? 'X' : 'O',
        score: win ? (win === 'O' ? { ...prev.ttt.score, o: prev.ttt.score.o + 1 } : { ...prev.ttt.score, x: prev.ttt.score.x + 1 }) : prev.ttt.score,
      },
    }));
  };

  const resetTtt = () => {
    const nextDare = DARES[Math.floor(Math.random() * DARES.length)];
    onUpdate(prev => ({
      ...prev,
      ttt: { ...prev.ttt, board: Array(9).fill(null), turn: winner === 'O' ? 'X' : 'O', dare: nextDare },
    }));
  };

  // Suit 2-Phone Secret Simultaneous Picks
  const myPick = suit.picks[userId];
  const partnerPick = partnerId ? suit.picks[partnerId] : undefined;
  const bothPicked = Boolean(myPick && partnerPick);

  const pickSuit = (choice: SuitChoice) => {
    if (myPick && !bothPicked) return;
    onUpdate(prev => {
      const basePicks = bothPicked ? {} : { ...prev.suit.picks };
      const nextPicks = { ...basePicks, [userId]: choice };
      const pPick = partnerId ? nextPicks[partnerId] : undefined;
      const nextScore = { ...prev.suit.score };
      let summary = prev.suit.lastSummary ?? null;
      if (pPick && partnerId) {
        if (choice === pPick) {
          summary = `Seri! Sama-sama pilih ${choice}`;
        } else if (beats(choice, pPick)) {
          nextScore[userId] = (nextScore[userId] || 0) + 1;
          summary = `${myName} menang! (${choice} vs ${pPick})`;
          setConfetti(c => c + 1);
        } else {
          nextScore[partnerId] = (nextScore[partnerId] || 0) + 1;
          summary = `${partnerName} menang! (${pPick} vs ${choice})`;
        }
      }
      return { ...prev, suit: { picks: nextPicks, score: nextScore, lastSummary: summary } };
    });
  };

  const resetSuitRound = () => {
    onUpdate(prev => ({ ...prev, suit: { ...prev.suit, picks: {}, lastSummary: null } }));
  };

  const scoreLeft = mode === 'ttt' ? ttt.score.o : (suit.score[myMark === 'O' ? userId : (partnerId || '')] || 0);
  const scoreRight = mode === 'ttt' ? ttt.score.x : (suit.score[myMark === 'X' ? userId : (partnerId || '')] || 0);

  return (
    <GameScreenModal title={mode === 'ttt' ? 'Tic-Tac-Toe' : 'Suit Berdua'} onBack={onBack}>
      {/* Scoreboard Pill */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12, borderRadius: 16, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: EMERALD, alignItems: 'center', justifyContent: 'center' }}>
            <View style={{ width: 10, height: 10, borderRadius: 5, borderWidth: 2, borderColor: '#FFFFFF' }} />
          </View>
          <Text numberOfLines={1} style={{ color: INK, fontSize: 13.5, fontWeight: '700', maxWidth: 84 }}>{oName}</Text>
        </View>
        <Text style={{ color: INK, fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: 1 }}>{scoreLeft} : {scoreRight}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text numberOfLines={1} style={{ color: INK, fontSize: 13.5, fontWeight: '700', maxWidth: 84 }}>{xName}</Text>
          <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: TERRACOTTA, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#FFFFFF', fontSize: 11, fontWeight: '900' }}>✕</Text>
          </View>
        </View>
      </View>

      {mode === 'ttt' ? (
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 }}>
            <Text style={{ color: isMyTurn && !winner ? EMERALD : MUTED, fontSize: 13, fontWeight: '700' }}>
              {winner
                ? `${winner === 'O' ? oName : xName} Menang!`
                : full
                  ? 'Papan penuh — Seri!'
                  : isMyTurn
                    ? `Giliran kamu (${myMark})`
                    : `Menunggu giliran ${partnerName}...`}
            </Text>
            {!isMyTurn && !winner && !full && (
              <Pressable onPress={() => onSendPing(`Ayo giliranmu di Tic-Tac-Toe!`)} style={{ paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, backgroundColor: '#EBF3F0' }}>
                <Text style={{ color: EMERALD, fontSize: 12, fontWeight: '700' }}>Colek {partnerName}</Text>
              </Pressable>
            )}
          </View>

          <View style={{ position: 'relative', padding: 12, borderRadius: 24, backgroundColor: TRAY, borderWidth: 1, borderColor: HAIRLINE }}>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
              {ttt.board.map((cell, idx) => (
                <Pressable
                  key={idx}
                  disabled={!isMyTurn || Boolean(cell) || Boolean(winner)}
                  onPress={() => tapCell(idx)}
                  style={{ width: '31%', aspectRatio: 1, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', opacity: !isMyTurn && !cell && !winner ? 0.72 : 1, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}
                >
                  {cell ? <MarkSvg mark={cell} /> : null}
                </Pressable>
              ))}
            </View>
            <ConfettiBurst trigger={confetti} />
          </View>

          {(winner || full) && (
            <Pressable onPress={resetTtt} style={{ minHeight: 46, borderRadius: 999, backgroundColor: EMERALD, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#FFFFFF', fontSize: 14.5, fontWeight: '700' }}>Main Ronde Baru</Text>
            </Pressable>
          )}
        </View>
      ) : (
        <View style={{ gap: 14, alignItems: 'center', paddingVertical: 14 }}>
          <View style={{ padding: 14, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, width: '100%', alignItems: 'center', gap: 6 }}>
            <Text style={{ color: INK, fontSize: 14, fontWeight: '700', textAlign: 'center' }}>
              {bothPicked
                ? (suit.lastSummary || 'Ronde selesai!')
                : myPick
                  ? `Kamu pilih ${myPick} · Menunggu ${partnerName} memilih...`
                  : partnerPick
                    ? `${partnerName} sudah memilih (rahasia)! Giliranmu:`
                    : `Pilih rahasia dari HP masing-masing:`}
            </Text>
            {myPick && !bothPicked && (
              <Pressable onPress={() => onSendPing(`Aku udah pasang Suit nih, ayo lawan!`)} style={{ marginTop: 4, paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: '#EBF3F0' }}>
                <Text style={{ color: EMERALD, fontSize: 12, fontWeight: '700' }}>Ajak {partnerName} Suit</Text>
              </Pressable>
            )}
          </View>

          <View style={{ flexDirection: 'row', gap: 10, width: '100%' }}>
            {(['Batu', 'Gunting', 'Kertas'] as const).map(opt => {
              const selected = myPick === opt;
              return (
                <Pressable
                  key={opt}
                  disabled={Boolean(myPick && !bothPicked)}
                  onPress={() => pickSuit(opt)}
                  style={({ pressed }) => [{
                    flex: 1, minHeight: 68, borderRadius: 18,
                    backgroundColor: selected ? EMERALD : pressed ? TRAY : '#FFFFFF',
                    borderWidth: 1, borderColor: selected ? EMERALD : HAIRLINE,
                    alignItems: 'center', justifyContent: 'center',
                    opacity: myPick && !bothPicked && !selected ? 0.5 : 1,
                  }]}
                >
                  <Text style={{ color: selected ? '#FFFFFF' : EMERALD, fontSize: 15, fontWeight: '800' }}>{opt}</Text>
                </Pressable>
              );
            })}
          </View>

          {bothPicked && (
            <Pressable onPress={resetSuitRound} style={{ minHeight: 46, paddingHorizontal: 24, borderRadius: 999, backgroundColor: EMERALD, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#FFFFFF', fontSize: 14, fontWeight: '700' }}>Suit Lagi</Text>
            </Pressable>
          )}
        </View>
      )}

      <View style={{ paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, backgroundColor: SAND, alignItems: 'center' }}>
        <Text style={{ color: '#3E3629', fontSize: 12.5, fontWeight: '600' }}>
          <Text style={{ fontWeight: '800' }}>Taruhan:</Text> {ttt.dare}
        </Text>
      </View>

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
