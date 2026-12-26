import { useState } from 'react';
import { Image, Modal, Pressable, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import type { CoupleGamesState, SuitChoice } from '../../../lib/useCoupleGames';
import { AppIcon } from '../../AppIcon';
import { ConfettiBurst } from '../../MotionPrimitives';
import { BINGO_LINES, EMERALD, GOLD, HAIRLINE, INK, MUTED, TERRACOTTA } from './data';

const BOARD_BG = '#0B3A33';
const BOARD_INNER = '#124D44';
const TILE_BG = '#FCFBF8';
const TILE_LIP = '#DDD8CC';
const STAGE_BG = '#0D332D';
const STAGE_CARD = '#14473F';

function getWinInfo(board: (null | 'O' | 'X')[]): { winner: 'O' | 'X'; line: number[] } | null {
  for (const line of BINGO_LINES) {
    const [a, b, c] = line;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a]!, line };
    }
  }
  return null;
}

function beats(a: SuitChoice, b: SuitChoice) {
  return (a === 'Batu' && b === 'Gunting') || (a === 'Gunting' && b === 'Kertas') || (a === 'Kertas' && b === 'Batu');
}

function MarkSvg({ mark, winning }: { mark: 'O' | 'X'; winning?: boolean }) {
  if (mark === 'O') {
    const stroke = winning ? '#FFFFFF' : '#0E7A69';
    return (
      <Svg width={48} height={48} viewBox="0 0 48 48" fill="none">
        <Circle cx={24} cy={26} r={14.5} stroke="rgba(0,0,0,0.10)" strokeWidth={6} />
        <Circle cx={24} cy={24} r={14.5} stroke={stroke} strokeWidth={6} />
      </Svg>
    );
  }
  const stroke = winning ? '#FFFFFF' : '#E05A47';
  return (
    <Svg width={48} height={48} viewBox="0 0 48 48" fill="none">
      <Path d="M13 15L35 37M35 15L13 37" stroke="rgba(0,0,0,0.10)" strokeWidth={6.5} strokeLinecap="round" />
      <Path d="M13 13L35 35M35 13L13 35" stroke={stroke} strokeWidth={6.5} strokeLinecap="round" />
    </Svg>
  );
}

/** Bold illustrated vector icons for Batu / Gunting / Kertas */
function SuitArt({ choice, size = 44, light = false }: { choice: SuitChoice; size?: number; light?: boolean }) {
  const fill = light ? '#FFFFFF' : choice === 'Batu' ? '#0E5A4F' : choice === 'Gunting' ? '#D9534F' : '#C98A2E';
  const accent = light ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.35)';
  if (choice === 'Batu') {
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
        <Rect x={9} y={14} width={30} height={24} rx={11} fill={fill} />
        <Path d="M15 14V23M22 14V23M29 14V23" stroke={accent} strokeWidth={2.6} strokeLinecap="round" />
        <Rect x={11} y={24} width={16} height={7} rx={3.5} fill={accent} />
      </Svg>
    );
  }
  if (choice === 'Gunting') {
    return (
      <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
        <Path d="M18 9C16.2 9 15 10.5 15.5 12.2L19.5 26H24.5L20.5 11.4C20.1 10 19.1 9 18 9Z" fill={fill} />
        <Path d="M30 9C31.8 9 33 10.5 32.5 12.2L28.5 26H23.5L27.5 11.4C27.9 10 28.9 9 30 9Z" fill={fill} />
        <Rect x={13} y={23} width={22} height={17} rx={8.5} fill={fill} />
        <Circle cx={20} cy={31.5} r={2.5} fill={accent} />
        <Circle cx={28} cy={31.5} r={2.5} fill={accent} />
      </Svg>
    );
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48" fill="none">
      <Rect x={11} y={18} width={26} height={22} rx={9} fill={fill} />
      <Rect x={13} y={9} width={4.8} height={16} rx={2.4} fill={fill} />
      <Rect x={19.2} y={7} width={4.8} height={18} rx={2.4} fill={fill} />
      <Rect x={25.4} y={8} width={4.8} height={17} rx={2.4} fill={fill} />
      <Rect x={31.4} y={11} width={4.6} height={14} rx={2.3} fill={fill} />
      <Rect x={16} y={26} width={16} height={4} rx={2} fill={accent} />
    </Svg>
  );
}

function PlayerAvatar({ uri, name, ring, active }: { uri?: string; name: string; ring: string; active?: boolean }) {
  return (
    <View style={{
      width: 40, height: 40, borderRadius: 20,
      borderWidth: active ? 2.5 : 2, borderColor: active ? ring : '#D5D2C9',
      backgroundColor: '#EBF3F0', alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
    }}>
      {uri ? (
        <Image source={{ uri }} style={{ width: 40, height: 40 }} />
      ) : (
        <Text style={{ color: ring, fontSize: 15, fontWeight: '800' }}>{name.slice(0, 1).toUpperCase()}</Text>
      )}
    </View>
  );
}

const SUIT_META: Record<SuitChoice, { bg: string; lip: string; tint: string }> = {
  Batu: { bg: '#0E5A4F', lip: '#07362F', tint: '#E7F4F1' },
  Gunting: { bg: '#D9534F', lip: '#9E312E', tint: '#FCECEB' },
  Kertas: { bg: '#C98A2E', lip: '#8F5E17', tint: '#FDF4E3' },
};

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
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const cellSize = Math.floor((Math.min(width, 400) - 40 - 28 - 20) / 3);
  const [mode, setMode] = useState<'ttt' | 'suit'>('ttt');
  const [confetti, setConfetti] = useState(0);

  const myMark: 'O' | 'X' = !partnerId || userId < partnerId ? 'O' : 'X';
  const oName = myMark === 'O' ? myName : partnerName;
  const xName = myMark === 'X' ? myName : partnerName;
  const oAvatar = myMark === 'O' ? myAvatar : partnerAvatar;
  const xAvatar = myMark === 'X' ? myAvatar : partnerAvatar;

  const winInfo = getWinInfo(ttt.board);
  const winner = winInfo?.winner ?? null;
  const winLine = winInfo?.line ?? [];
  const full = ttt.board.every(Boolean);
  const isMyTurn = !partnerId || ttt.turn === myMark;

  const tapCell = (idx: number) => {
    if (ttt.board[idx] || winner || !isMyTurn) return;
    const nextBoard = [...ttt.board];
    nextBoard[idx] = myMark;
    const win = getWinInfo(nextBoard)?.winner ?? null;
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
  const leftActive = mode === 'ttt' ? (!winner && !full && ttt.turn === 'O') : Boolean(myMark === 'O' ? myPick : partnerPick);
  const rightActive = mode === 'ttt' ? (!winner && !full && ttt.turn === 'X') : Boolean(myMark === 'X' ? myPick : partnerPick);

  return (
    <Modal visible animationType="slide" onRequestClose={onBack}>
      <View style={{ flex: 1, backgroundColor: '#F5F3EE', paddingTop: Math.max(insets.top + 8, 20), paddingBottom: Math.max(insets.bottom + 12, 20) }}>
        {/* Compact Game Top Bar with Integrated Mode Switcher */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 18, paddingBottom: 12, gap: 12 }}>
          <Pressable
            accessibilityRole="button"
            onPress={onBack}
            hitSlop={10}
            style={({ pressed }) => [{
              width: 40, height: 40, borderRadius: 20,
              backgroundColor: pressed ? '#E4E0D8' : '#FFFFFF',
              borderWidth: 1, borderColor: '#E5E1D8',
              alignItems: 'center', justifyContent: 'center',
            }]}
          >
            <AppIcon name="arrow-back" size={18} color={INK} />
          </Pressable>

          <View style={{ flex: 1, flexDirection: 'row', backgroundColor: '#E7E4DC', borderRadius: 999, padding: 3 }}>
            {([
              { id: 'ttt', label: 'Tic-Tac-Toe' },
              { id: 'suit', label: 'Suit' },
            ] as const).map(tab => {
              const active = mode === tab.id;
              return (
                <Pressable
                  key={tab.id}
                  onPress={() => setMode(tab.id)}
                  style={{
                    flex: 1, paddingVertical: 8, borderRadius: 999,
                    backgroundColor: active ? BOARD_BG : 'transparent',
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ color: active ? '#FFFFFF' : '#6A7572', fontSize: 13, fontWeight: '800' }}>{tab.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ width: 40 }} />
        </View>

        <ScrollView contentContainerStyle={{ paddingHorizontal: 18, paddingBottom: 28, gap: 16 }} showsVerticalScrollIndicator={false}>
          {/* Live Versus Scoreboard */}
          <View style={{
            flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
            padding: 12, borderRadius: 22, backgroundColor: '#FFFFFF',
            borderWidth: 1, borderColor: '#E6E2D9',
            shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 2,
          }}>
            {/* Left Player */}
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 9 }}>
              <PlayerAvatar uri={oAvatar} name={oName} ring={EMERALD} active={leftActive} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: INK, fontSize: 13.5, fontWeight: '800' }}>{oName}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                  {mode === 'ttt' ? (
                    <View style={{ paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, backgroundColor: leftActive ? '#0E7A69' : '#EBF4F2' }}>
                      <Text style={{ color: leftActive ? '#FFFFFF' : '#0E7A69', fontSize: 10, fontWeight: '900' }}>O</Text>
                    </View>
                  ) : (
                    <Text style={{ color: leftActive ? '#0E7A69' : MUTED, fontSize: 10.5, fontWeight: '700' }}>
                      {leftActive ? 'Siap' : 'Menunggu'}
                    </Text>
                  )}
                </View>
              </View>
            </View>

            {/* Center Score Pill */}
            <View style={{
              flexDirection: 'row', alignItems: 'center', gap: 6,
              paddingHorizontal: 14, paddingVertical: 7, borderRadius: 14,
              backgroundColor: '#F3F1EC', borderWidth: 1, borderColor: '#E5E1D8',
            }}>
              <Text style={{ color: '#0E7A69', fontSize: 20, fontWeight: '900', fontVariant: ['tabular-nums'] }}>{scoreLeft}</Text>
              <Text style={{ color: '#B0ABA0', fontSize: 14, fontWeight: '800' }}>:</Text>
              <Text style={{ color: TERRACOTTA, fontSize: 20, fontWeight: '900', fontVariant: ['tabular-nums'] }}>{scoreRight}</Text>
            </View>

            {/* Right Player */}
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 9 }}>
              <View style={{ flex: 1, alignItems: 'flex-end' }}>
                <Text numberOfLines={1} style={{ color: INK, fontSize: 13.5, fontWeight: '800' }}>{xName}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 }}>
                  {mode === 'ttt' ? (
                    <View style={{ paddingHorizontal: 6, paddingVertical: 1, borderRadius: 6, backgroundColor: rightActive ? TERRACOTTA : '#FCECEB' }}>
                      <Text style={{ color: rightActive ? '#FFFFFF' : TERRACOTTA, fontSize: 10, fontWeight: '900' }}>X</Text>
                    </View>
                  ) : (
                    <Text style={{ color: rightActive ? TERRACOTTA : MUTED, fontSize: 10.5, fontWeight: '700' }}>
                      {rightActive ? 'Siap' : 'Menunggu'}
                    </Text>
                  )}
                </View>
              </View>
              <PlayerAvatar uri={xAvatar} name={xName} ring={TERRACOTTA} active={rightActive} />
            </View>
          </View>

          {mode === 'ttt' ? (
            <View style={{ gap: 14 }}>
              {/* Status Strip */}
              <View style={{
                flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
                paddingHorizontal: 14, paddingVertical: 10, borderRadius: 16,
                backgroundColor: winner ? '#0E5A4F' : isMyTurn && !full ? '#E8F5F1' : '#ECEAE3',
              }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                  <View style={{
                    width: 8, height: 8, borderRadius: 4,
                    backgroundColor: winner ? GOLD : isMyTurn && !full ? '#0E7A69' : '#9AA3A0',
                  }} />
                  <Text style={{ color: winner ? '#FFFFFF' : isMyTurn && !full ? '#0B4D43' : '#5F6A67', fontSize: 13.5, fontWeight: '800' }}>
                    {winner
                      ? `${winner === 'O' ? oName : xName} Menang!`
                      : full
                        ? 'Seri! Papan penuh'
                        : isMyTurn
                          ? `Giliran kamu (${myMark})`
                          : `Menunggu ${partnerName}...`}
                  </Text>
                </View>
                {!isMyTurn && !winner && !full && (
                  <Pressable
                    onPress={() => onSendPing(`Ayo giliranmu di Tic-Tac-Toe!`)}
                    style={({ pressed }) => [{
                      paddingHorizontal: 12, paddingVertical: 6, borderRadius: 999,
                      backgroundColor: pressed ? '#0A443C' : '#0E5A4F',
                    }]}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' }}>Colek {partnerName}</Text>
                  </Pressable>
                )}
              </View>

              {/* Tactile Deep-Teal Tabletop 3x3 Board */}
              <View style={{
                position: 'relative', alignSelf: 'center',
                padding: 14, borderRadius: 28,
                backgroundColor: BOARD_BG,
                borderWidth: 2, borderColor: BOARD_INNER,
                borderBottomWidth: 6, borderBottomColor: '#06241F',
                gap: 10,
                shadowColor: '#06241F', shadowOpacity: 0.22, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6,
              }}>
                {[0, 1, 2].map(row => (
                  <View key={row} style={{ flexDirection: 'row', gap: 10 }}>
                    {[0, 1, 2].map(col => {
                      const idx = row * 3 + col;
                      const cell = ttt.board[idx];
                      const isWinCell = winLine.includes(idx);
                      const winBg = winner === 'O' ? '#0E7A69' : TERRACOTTA;
                      const winLip = winner === 'O' ? '#084D42' : '#A63A2B';
                      return (
                        <Pressable
                          key={idx}
                          disabled={!isMyTurn || Boolean(cell) || Boolean(winner)}
                          onPress={() => tapCell(idx)}
                          style={({ pressed }) => [{
                            width: cellSize, height: cellSize, borderRadius: 18,
                            backgroundColor: isWinCell ? winBg : pressed ? '#EFECE4' : TILE_BG,
                            borderBottomWidth: pressed ? 1 : 4,
                            borderBottomColor: isWinCell ? winLip : TILE_LIP,
                            alignItems: 'center', justifyContent: 'center',
                            opacity: !isMyTurn && !cell && !winner ? 0.82 : 1,
                            transform: [{ translateY: pressed ? 2 : 0 }],
                          }]}
                        >
                          {cell ? <MarkSvg mark={cell} winning={isWinCell} /> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
                <ConfettiBurst trigger={confetti} />
              </View>

              {(winner || full) && (
                <Pressable
                  onPress={resetTtt}
                  style={({ pressed }) => [{
                    minHeight: 52, borderRadius: 18,
                    backgroundColor: pressed ? '#0A463E' : EMERALD,
                    borderBottomWidth: 4, borderBottomColor: '#062E28',
                    alignItems: 'center', justifyContent: 'center',
                  }]}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '900', letterSpacing: 0.2 }}>Main Ronde Baru</Text>
                </Pressable>
              )}
            </View>
          ) : (
            /* Dark Emerald Duel Stage for Suit */
            <View style={{ gap: 16 }}>
              <View style={{
                position: 'relative', padding: 18, borderRadius: 28,
                backgroundColor: STAGE_BG,
                borderWidth: 2, borderColor: '#19584E',
                borderBottomWidth: 6, borderBottomColor: '#061D19',
                gap: 18,
                shadowColor: '#061D19', shadowOpacity: 0.22, shadowRadius: 16, shadowOffset: { width: 0, height: 8 }, elevation: 6,
              }}>
                {/* Subtle Arena Header */}
                <View style={{ alignItems: 'center' }}>
                  <Text style={{ color: '#8CC4B8', fontSize: 11, fontWeight: '800', letterSpacing: 1.4, textTransform: 'uppercase' }}>
                    {bothPicked ? 'HASIL RONDE' : 'ARENA SUIT'}
                  </Text>
                </View>

                {/* Duel Cards Row */}
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                  {/* My Duel Card */}
                  <View style={{ flex: 1, alignItems: 'center', gap: 8 }}>
                    <View style={{
                      width: '100%', height: 122, borderRadius: 22,
                      backgroundColor: myPick ? SUIT_META[myPick].bg : STAGE_CARD,
                      borderWidth: 2, borderColor: myPick ? 'rgba(255,255,255,0.28)' : '#216359',
                      borderBottomWidth: 5, borderBottomColor: myPick ? SUIT_META[myPick].lip : '#0B2C27',
                      alignItems: 'center', justifyContent: 'center', gap: 6,
                    }}>
                      {myPick ? (
                        <>
                          <SuitArt choice={myPick} size={46} light />
                          <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900' }}>{myPick}</Text>
                        </>
                      ) : (
                        <>
                          <Text style={{ color: 'rgba(255,255,255,0.35)', fontSize: 32, fontWeight: '900' }}>?</Text>
                          <Text style={{ color: '#8CC4B8', fontSize: 11, fontWeight: '700' }}>Pilih dulu</Text>
                        </>
                      )}
                    </View>
                    <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' }}>{myName}</Text>
                  </View>

                  {/* Gold VS Emblem */}
                  <View style={{
                    width: 42, height: 42, borderRadius: 21,
                    backgroundColor: '#C99A49',
                    borderWidth: 2, borderColor: '#F3D89B',
                    alignItems: 'center', justifyContent: 'center',
                    marginBottom: 22,
                  }}>
                    <Text style={{ color: '#1A1408', fontSize: 13, fontWeight: '900', letterSpacing: 0.5 }}>VS</Text>
                  </View>

                  {/* Partner Duel Card */}
                  <View style={{ flex: 1, alignItems: 'center', gap: 8 }}>
                    <View style={{
                      width: '100%', height: 122, borderRadius: 22,
                      backgroundColor: bothPicked && partnerPick ? SUIT_META[partnerPick].bg : partnerPick ? '#1A5E52' : STAGE_CARD,
                      borderWidth: 2, borderColor: bothPicked ? 'rgba(255,255,255,0.28)' : partnerPick ? '#5DD3BC' : '#216359',
                      borderBottomWidth: 5, borderBottomColor: bothPicked && partnerPick ? SUIT_META[partnerPick].lip : '#0B2C27',
                      alignItems: 'center', justifyContent: 'center', gap: 6,
                    }}>
                      {bothPicked && partnerPick ? (
                        <>
                          <SuitArt choice={partnerPick} size={46} light />
                          <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '900' }}>{partnerPick}</Text>
                        </>
                      ) : partnerPick ? (
                        <>
                          <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: 'rgba(93,211,188,0.2)', alignItems: 'center', justifyContent: 'center' }}>
                            <Text style={{ color: '#5DD3BC', fontSize: 20, fontWeight: '900' }}>✓</Text>
                          </View>
                          <Text style={{ color: '#5DD3BC', fontSize: 11.5, fontWeight: '900', letterSpacing: 0.8 }}>TERKUNCI</Text>
                        </>
                      ) : (
                        <>
                          <Text style={{ color: 'rgba(255,255,255,0.35)', fontSize: 32, fontWeight: '900' }}>?</Text>
                          <Text style={{ color: '#8CC4B8', fontSize: 11, fontWeight: '700' }}>Menunggu</Text>
                        </>
                      )}
                    </View>
                    <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' }}>{partnerName}</Text>
                  </View>
                </View>

                {/* Status / Result Bar inside Stage */}
                <View style={{
                  alignItems: 'center', gap: 10,
                  paddingVertical: 10, paddingHorizontal: 14, borderRadius: 16,
                  backgroundColor: bothPicked ? 'rgba(201,154,73,0.18)' : 'rgba(255,255,255,0.06)',
                }}>
                  <Text style={{ color: bothPicked ? '#F5D693' : '#CBE5DF', fontSize: 13.5, fontWeight: '800', textAlign: 'center' }}>
                    {bothPicked
                      ? (suit.lastSummary || 'Ronde selesai!')
                      : myPick
                        ? `Menunggu pilihan ${partnerName}...`
                        : partnerPick
                          ? `${partnerName} sudah siap! Pilih gerakanmu:`
                          : 'Pilih Batu, Gunting, atau Kertas di bawah'}
                  </Text>
                  {myPick && !bothPicked && (
                    <Pressable
                      onPress={() => onSendPing(`Aku udah pasang Suit nih, ayo lawan!`)}
                      style={({ pressed }) => [{
                        paddingHorizontal: 16, paddingVertical: 7, borderRadius: 999,
                        backgroundColor: pressed ? '#B48436' : '#C99A49',
                      }]}
                    >
                      <Text style={{ color: '#1A1408', fontSize: 12, fontWeight: '900' }}>Ajak {partnerName} Suit</Text>
                    </Pressable>
                  )}
                </View>

                <ConfettiBurst trigger={confetti} />
              </View>

              {/* Tactile 3D Arcade Action Dock */}
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {(['Batu', 'Gunting', 'Kertas'] as const).map(opt => {
                  const selected = myPick === opt;
                  const meta = SUIT_META[opt];
                  const disabled = Boolean(myPick && !bothPicked);
                  return (
                    <Pressable
                      key={opt}
                      disabled={disabled}
                      onPress={() => pickSuit(opt)}
                      style={({ pressed }) => [{
                        flex: 1, paddingVertical: 14, borderRadius: 20,
                        backgroundColor: selected ? meta.bg : pressed ? meta.tint : '#FFFFFF',
                        borderWidth: 1.5, borderColor: selected ? meta.bg : '#E4E0D7',
                        borderBottomWidth: pressed ? 2 : 5,
                        borderBottomColor: selected ? meta.lip : '#D5D0C5',
                        alignItems: 'center', justifyContent: 'center', gap: 6,
                        opacity: disabled && !selected ? 0.42 : 1,
                        transform: [{ translateY: pressed ? 2 : 0 }],
                      }]}
                    >
                      <SuitArt choice={opt} size={38} light={selected} />
                      <Text style={{ color: selected ? '#FFFFFF' : INK, fontSize: 13, fontWeight: '900' }}>{opt}</Text>
                    </Pressable>
                  );
                })}
              </View>

              {bothPicked && (
                <Pressable
                  onPress={resetSuitRound}
                  style={({ pressed }) => [{
                    minHeight: 52, borderRadius: 18,
                    backgroundColor: pressed ? '#0A463E' : EMERALD,
                    borderBottomWidth: 4, borderBottomColor: '#062E28',
                    alignItems: 'center', justifyContent: 'center',
                  }]}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '900', letterSpacing: 0.2 }}>Main Ronde Baru</Text>
                </Pressable>
              )}
            </View>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
}
