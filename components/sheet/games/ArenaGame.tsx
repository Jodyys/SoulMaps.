import { useState } from 'react';
import { Image, Pressable, Text, useWindowDimensions, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { CoupleGamesState, SuitChoice } from '../../../lib/useCoupleGames';
import { ConfettiBurst } from '../../MotionPrimitives';
import { BINGO_LINES, EMERALD, GameScreenModal, HAIRLINE, INK, MUTED, SuitHandIcon, TERRACOTTA, TRAY } from './data';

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
      <Svg width={40} height={40} viewBox="0 0 44 44" fill="none">
        <Circle cx={22} cy={22} r={14} stroke={EMERALD} strokeWidth={4.5} />
      </Svg>
    );
  }
  return (
    <Svg width={40} height={40} viewBox="0 0 44 44" fill="none">
      <Path d="M11 11L33 33M33 11L11 33" stroke={TERRACOTTA} strokeWidth={4.5} strokeLinecap="round" />
    </Svg>
  );
}

function ScoreAvatar({ uri, name, ring }: { uri?: string; name: string; ring: string }) {
  return (
    <View style={{ width: 32, height: 32, borderRadius: 16, borderWidth: 2, borderColor: ring, backgroundColor: '#EBF3F0', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
      {uri ? (
        <Image source={{ uri }} style={{ width: 32, height: 32 }} />
      ) : (
        <Text style={{ color: ring, fontSize: 13, fontWeight: '800' }}>{name.slice(0, 1).toUpperCase()}</Text>
      )}
    </View>
  );
}

export function ArenaGame({
  userId,
  myName,
  myAvatar,
  partnerId,
  partnerName,
  partnerAvatar,
  ttt,
  suit,
  onUpdate,
  onSendPing,
  onBack,
}: {
  userId: string;
  myName: string;
  myAvatar?: string;
  partnerId?: string;
  partnerName: string;
  partnerAvatar?: string;
  ttt: CoupleGamesState['ttt'];
  suit: CoupleGamesState['suit'];
  onUpdate: (updater: (prev: CoupleGamesState) => CoupleGamesState) => void;
  onSendPing: (message: string) => void;
  onBack: () => void;
}) {
  const { width } = useWindowDimensions();
  const cellSize = Math.floor((Math.min(width, 420) - 44 - 24 - 20) / 3);
  const [mode, setMode] = useState<'ttt' | 'suit'>('ttt');
  const [confetti, setConfetti] = useState(0);

  const myMark: 'O' | 'X' = !partnerId || userId < partnerId ? 'O' : 'X';
  const oName = myMark === 'O' ? myName : partnerName;
  const xName = myMark === 'X' ? myName : partnerName;
  const oAvatar = myMark === 'O' ? myAvatar : partnerAvatar;
  const xAvatar = myMark === 'X' ? myAvatar : partnerAvatar;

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
    onUpdate(prev => ({
      ...prev,
      ttt: { ...prev.ttt, board: Array(9).fill(null), turn: winner === 'O' ? 'X' : 'O' },
    }));
  };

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
          summary = `Seri · Sama-sama ${choice}`;
        } else if (beats(choice, pPick)) {
          nextScore[userId] = (nextScore[userId] || 0) + 1;
          summary = `${myName} Menang!`;
          setConfetti(c => c + 1);
        } else {
          nextScore[partnerId] = (nextScore[partnerId] || 0) + 1;
          summary = `${partnerName} Menang!`;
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
    <GameScreenModal title={mode === 'ttt' ? 'Tic-Tac-Toe' : 'Suit'} onBack={onBack}>
      {/* Scoreboard with Real Profile Avatars */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 14, paddingVertical: 10, borderRadius: 18, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
          <ScoreAvatar uri={oAvatar} name={oName} ring={EMERALD} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={{ color: INK, fontSize: 13, fontWeight: '800' }}>{oName}</Text>
            <Text style={{ color: EMERALD, fontSize: 11, fontWeight: '700' }}>O</Text>
          </View>
        </View>
        <Text style={{ color: INK, fontSize: 22, fontWeight: '800', fontVariant: ['tabular-nums'], letterSpacing: 1, paddingHorizontal: 8 }}>{scoreLeft} : {scoreRight}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8, flex: 1 }}>
          <View style={{ flex: 1, alignItems: 'flex-end' }}>
            <Text numberOfLines={1} style={{ color: INK, fontSize: 13, fontWeight: '800' }}>{xName}</Text>
            <Text style={{ color: TERRACOTTA, fontSize: 11, fontWeight: '700' }}>X</Text>
          </View>
          <ScoreAvatar uri={xAvatar} name={xName} ring={TERRACOTTA} />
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

          {/* Explicit pixel-sized 3x3 grid (never collapses or misaligns on Android) */}
          <View style={{ position: 'relative', alignSelf: 'center', padding: 12, borderRadius: 24, backgroundColor: TRAY, borderWidth: 1, borderColor: HAIRLINE, gap: 10 }}>
            {[0, 1, 2].map(row => (
              <View key={row} style={{ flexDirection: 'row', gap: 10 }}>
                {[0, 1, 2].map(col => {
                  const idx = row * 3 + col;
                  const cell = ttt.board[idx];
                  return (
                    <Pressable
                      key={idx}
                      disabled={!isMyTurn || Boolean(cell) || Boolean(winner)}
                      onPress={() => tapCell(idx)}
                      style={{ width: cellSize, height: cellSize, borderRadius: 16, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', opacity: !isMyTurn && !cell && !winner ? 0.72 : 1, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 2 }}
                    >
                      {cell ? <MarkSvg mark={cell} /> : null}
                    </Pressable>
                  );
                })}
              </View>
            ))}
            <ConfettiBurst trigger={confetti} />
          </View>

          {(winner || full) && (
            <Pressable onPress={resetTtt} style={{ minHeight: 48, borderRadius: 999, backgroundColor: EMERALD, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#FFFFFF', fontSize: 14.5, fontWeight: '700' }}>Main Ronde Baru</Text>
            </Pressable>
          )}
        </View>
      ) : (
        /* Luxury Premium Suit VS Arena */
        <View style={{ gap: 16 }}>
          <View style={{ position: 'relative', padding: 18, borderRadius: 24, backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: HAIRLINE, gap: 16, shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 10, elevation: 2 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around' }}>
              {/* My Card */}
              <View style={{ alignItems: 'center', gap: 8 }}>
                <View style={{ width: 88, height: 96, borderRadius: 20, backgroundColor: myPick ? EMERALD : TRAY, borderWidth: 1.5, borderColor: myPick ? EMERALD : HAIRLINE, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                  {myPick ? (
                    <>
                      <SuitHandIcon choice={myPick} active size={36} />
                      <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' }}>{myPick}</Text>
                    </>
                  ) : (
                    <Text style={{ color: MUTED, fontSize: 22, fontWeight: '800' }}>?</Text>
                  )}
                </View>
                <Text style={{ color: INK, fontSize: 12.5, fontWeight: '700' }}>{myName}</Text>
              </View>

              <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 999, backgroundColor: TRAY }}>
                <Text style={{ color: MUTED, fontSize: 11.5, fontWeight: '900' }}>VS</Text>
              </View>

              {/* Partner Card (Secret until both picked!) */}
              <View style={{ alignItems: 'center', gap: 8 }}>
                <View style={{ width: 88, height: 96, borderRadius: 20, backgroundColor: bothPicked ? TERRACOTTA : partnerPick ? '#EBF3F0' : TRAY, borderWidth: 1.5, borderColor: bothPicked ? TERRACOTTA : partnerPick ? EMERALD : HAIRLINE, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
                  {bothPicked && partnerPick ? (
                    <>
                      <SuitHandIcon choice={partnerPick} active size={36} />
                      <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' }}>{partnerPick}</Text>
                    </>
                  ) : partnerPick ? (
                    <>
                      <Text style={{ color: EMERALD, fontSize: 22, fontWeight: '900' }}>✓</Text>
                      <Text style={{ color: EMERALD, fontSize: 10.5, fontWeight: '800' }}>SIAP</Text>
                    </>
                  ) : (
                    <Text style={{ color: MUTED, fontSize: 22, fontWeight: '800' }}>?</Text>
                  )}
                </View>
                <Text style={{ color: INK, fontSize: 12.5, fontWeight: '700' }}>{partnerName}</Text>
              </View>
            </View>

            <View style={{ alignItems: 'center', gap: 8 }}>
              <Text style={{ color: bothPicked ? EMERALD : MUTED, fontSize: 13.5, fontWeight: '700', textAlign: 'center' }}>
                {bothPicked
                  ? (suit.lastSummary || 'Ronde selesai!')
                  : myPick
                    ? `Menunggu pilihan ${partnerName}...`
                    : partnerPick
                      ? `${partnerName} sudah memilih! Giliranmu:`
                      : 'Pilih gerakan rahasiamu di bawah'}
              </Text>
              {myPick && !bothPicked && (
                <Pressable onPress={() => onSendPing(`Aku udah pasang Suit nih, ayo lawan!`)} style={{ paddingHorizontal: 14, paddingVertical: 6, borderRadius: 999, backgroundColor: '#EBF3F0' }}>
                  <Text style={{ color: EMERALD, fontSize: 12, fontWeight: '700' }}>Ajak {partnerName} Suit</Text>
                </Pressable>
              )}
            </View>
            <ConfettiBurst trigger={confetti} />
          </View>

          <View style={{ flexDirection: 'row', gap: 10 }}>
            {(['Batu', 'Gunting', 'Kertas'] as const).map(opt => {
              const selected = myPick === opt;
              return (
                <Pressable
                  key={opt}
                  disabled={Boolean(myPick && !bothPicked)}
                  onPress={() => pickSuit(opt)}
                  style={({ pressed }) => [{
                    flex: 1, paddingVertical: 14, borderRadius: 18,
                    backgroundColor: selected ? EMERALD : pressed ? TRAY : '#FFFFFF',
                    borderWidth: 1.5, borderColor: selected ? EMERALD : HAIRLINE,
                    alignItems: 'center', justifyContent: 'center', gap: 6,
                    opacity: myPick && !bothPicked && !selected ? 0.45 : 1,
                  }]}
                >
                  <SuitHandIcon choice={opt} active={selected} size={32} />
                  <Text style={{ color: selected ? '#FFFFFF' : INK, fontSize: 13, fontWeight: '800' }}>{opt}</Text>
                </Pressable>
              );
            })}
          </View>

          {bothPicked && (
            <Pressable onPress={resetSuitRound} style={{ minHeight: 48, borderRadius: 999, backgroundColor: EMERALD, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ color: '#FFFFFF', fontSize: 14.5, fontWeight: '700' }}>Main Ronde Baru</Text>
            </Pressable>
          )}
        </View>
      )}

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
