import { supabase } from '@/lib/supabase';

export interface Score {
  id: string;
  game_id: string;
  player_name: string;
  score: number;
  created_at: string;
}

const NAME_KEY = 'arcade_player_name';

export function getPlayerName(): string {
  return localStorage.getItem(NAME_KEY) ?? '';
}

export function setPlayerName(name: string): void {
  localStorage.setItem(NAME_KEY, name);
}

export async function submitScore(
  gameId: string,
  playerName: string,
  score: number
): Promise<{ error: string | null }> {
  const name = playerName.trim().slice(0, 24) || 'Anonymous';
  const { error } = await supabase
    .from('scores')
    .insert({ game_id: gameId, player_name: name, score });
  return { error: error ? error.message : null };
}

export async function fetchTopScores(
  gameId: string,
  limit = 20
): Promise<{ data: Score[]; error: string | null }> {
  const { data, error } = await supabase
    .from('scores')
    .select('*')
    .eq('game_id', gameId)
    .order('score', { ascending: false })
    .order('created_at', { ascending: true })
    .limit(limit);
  return { data: data ?? [], error: error ? error.message : null };
}

export async function fetchRecentActivity(
  limit = 12
): Promise<{ data: Score[]; error: string | null }> {
  const { data, error } = await supabase
    .from('scores')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(limit);
  return { data: data ?? [], error: error ? error.message : null };
}

export async function fetchPersonalBest(
  gameId: string,
  playerName: string
): Promise<number | null> {
  const name = playerName.trim();
  if (!name) return null;
  const { data } = await supabase
    .from('scores')
    .select('score')
    .eq('game_id', gameId)
    .eq('player_name', name)
    .order('score', { ascending: false })
    .limit(1)
    .maybeSingle();
  return data ? data.score : null;
}
