import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { DARES, DEFAULT_BINGO, DEFAULT_WHEEL, TOD_PROMPTS, type TodMode } from '../components/sheet/games/data';

export type SuitChoice = 'Batu' | 'Gunting' | 'Kertas';

export type BingoTile = { id: string; label: string; done: boolean; doneBy?: string };

export type GuessChallenge = {
  id: string;
  senderId: string;
  senderName: string;
  photoDataUrl: string;
  hint: string;
  secretAnswer: string;
  solvedBy?: string;
  lastGuess?: { by: string; text: string; correct: boolean };
};

export type CoupleGamesState = {
  rev: number;
  wheelItems: string[];
  wheelLast?: { item: string; by: string; at: string } | null;
  ttt: {
    board: (null | 'O' | 'X')[];
    turn: 'O' | 'X';
    score: { o: number; x: number };
    dare: string;
  };
  suit: {
    picks: Record<string, SuitChoice>;
    score: Record<string, number>;
    lastSummary?: string | null;
  };
  tod: {
    mode: TodMode;
    kind: 'truth' | 'dare';
    prompt: string;
    by?: string;
  };
  guess?: GuessChallenge | null;
  bingo: BingoTile[];
};

export function createInitialGamesState(): CoupleGamesState {
  return {
    rev: 0,
    wheelItems: DEFAULT_WHEEL,
    wheelLast: null,
    ttt: { board: Array(9).fill(null), turn: 'O', score: { o: 0, x: 0 }, dare: DARES[0] },
    suit: { picks: {}, score: {}, lastSummary: null },
    tod: { mode: 'santai', kind: 'truth', prompt: TOD_PROMPTS.santai.truth[0] },
    guess: null,
    bingo: DEFAULT_BINGO,
  };
}

function mergeWithDefaults(raw: unknown): CoupleGamesState {
  const base = createInitialGamesState();
  if (!raw || typeof raw !== 'object') return base;
  const r = raw as Partial<CoupleGamesState>;
  return {
    rev: typeof r.rev === 'number' ? r.rev : 0,
    wheelItems: Array.isArray(r.wheelItems) && r.wheelItems.length >= 2 ? r.wheelItems.slice(0, 16) : base.wheelItems,
    wheelLast: r.wheelLast ?? null,
    ttt: r.ttt && Array.isArray(r.ttt.board) && r.ttt.board.length === 9
      ? {
        board: r.ttt.board,
        turn: r.ttt.turn === 'X' ? 'X' : 'O',
        score: { o: Number(r.ttt.score?.o || 0), x: Number(r.ttt.score?.x || 0) },
        dare: typeof r.ttt.dare === 'string' ? r.ttt.dare : base.ttt.dare,
      }
      : base.ttt,
    suit: r.suit && typeof r.suit === 'object'
      ? {
        picks: r.suit.picks && typeof r.suit.picks === 'object' ? r.suit.picks : {},
        score: r.suit.score && typeof r.suit.score === 'object' ? r.suit.score : {},
        lastSummary: r.suit.lastSummary ?? null,
      }
      : base.suit,
    tod: r.tod && typeof r.tod.prompt === 'string' ? r.tod : base.tod,
    guess: r.guess && typeof r.guess === 'object' && typeof r.guess.photoDataUrl === 'string' && r.guess.photoDataUrl.length <= 580_000
      ? r.guess
      : null,
    bingo: Array.isArray(r.bingo) && r.bingo.length === 9 ? r.bingo : base.bingo,
  };
}

export function useCoupleGames(groupId: string, userId: string) {
  const cacheKey = `soulmaps:games-sync:${groupId}`;
  const [state, setState] = useState<CoupleGamesState>(() => {
    try {
      const cached = localStorage.getItem(cacheKey);
      if (cached) return mergeWithDefaults(JSON.parse(cached));
    } catch {}
    return createInitialGamesState();
  });
  const stateRef = useRef(state);
  stateRef.current = state;
  const channelRef = useRef<RealtimeChannel | null>(null);

  const applyRemote = useCallback((incoming: unknown) => {
    const next = mergeWithDefaults(incoming);
    setState(curr => {
      if (next.rev < curr.rev) return curr;
      try { localStorage.setItem(cacheKey, JSON.stringify(next)); } catch {}
      return next;
    });
  }, [cacheKey]);

  const fetchLatest = useCallback(async () => {
    const { data, error } = await supabase
      .from('couple_games')
      .select('state')
      .eq('group_id', groupId)
      .maybeSingle();
    if (!error && data?.state) applyRemote(data.state);
  }, [groupId, applyRemote]);

  useEffect(() => {
    try {
      const cached = localStorage.getItem(cacheKey);
      setState(cached ? mergeWithDefaults(JSON.parse(cached)) : createInitialGamesState());
    } catch {
      setState(createInitialGamesState());
    }
    fetchLatest();

    const ch = supabase
      .channel(`couple-games-${groupId}`, { config: { broadcast: { self: false } } })
      .on('broadcast', { event: 'game-state' }, payload => {
        if (payload?.payload) applyRemote(payload.payload);
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'couple_games', filter: `group_id=eq.${groupId}` },
        payload => {
          const row = payload.new as { state?: unknown } | undefined;
          if (row?.state) applyRemote(row.state);
        },
      )
      .subscribe();
    channelRef.current = ch;

    const appSub = AppState.addEventListener('change', s => { if (s === 'active') fetchLatest(); });
    return () => {
      channelRef.current = null;
      supabase.removeChannel(ch);
      appSub.remove();
    };
  }, [groupId, cacheKey, fetchLatest, applyRemote]);

  const updateGames = useCallback(async (updater: (prev: CoupleGamesState) => CoupleGamesState) => {
    const next = updater(stateRef.current);
    const stamped: CoupleGamesState = { ...next, rev: Math.max(Date.now(), stateRef.current.rev + 1) };
    stateRef.current = stamped;
    setState(stamped);
    try { localStorage.setItem(cacheKey, JSON.stringify(stamped)); } catch {}

    // 1. Instant <100ms sync via Supabase Realtime Broadcast
    channelRef.current?.send({ type: 'broadcast', event: 'game-state', payload: stamped }).catch(() => {});

    // 2. Durable persistence in public.couple_games
    await supabase.from('couple_games').upsert({
      group_id: groupId,
      state: stamped,
      updated_by: userId,
      updated_at: new Date().toISOString(),
    }).then(() => {}, () => {});
  }, [groupId, userId, cacheKey]);

  return { state, updateGames };
}
