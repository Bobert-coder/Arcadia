import { useEffect, useMemo, useState } from 'react';
import { Trophy, Search, Loader2, Clock, Play, Medal } from 'lucide-react';
import { GAMES, getGame } from '@/data/games';
import { navigate } from '@/hooks/useRoute';
import {
  fetchTopScores,
  fetchRecentActivity,
  type Score,
} from '@/lib/scores';

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

const MEDAL_COLORS = ['text-amber-400', 'text-slate-300', 'text-orange-400'];

export default function Leaderboard({ initialGame }: { initialGame: string | null }) {
  const [gameId, setGameId] = useState(
    initialGame && getGame(initialGame) ? initialGame : GAMES[0].id
  );
  const [scores, setScores] = useState<Score[]>([]);
  const [recent, setRecent] = useState<Score[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(false);
    Promise.all([fetchTopScores(gameId, 25), fetchRecentActivity(10)]).then(
      ([top, activity]) => {
        if (!active) return;
        if (top.error || activity.error) setError(true);
        setScores(top.data);
        setRecent(activity.data);
        setLoading(false);
      }
    );
    return () => {
      active = false;
    };
  }, [gameId]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return scores;
    return scores.filter((s) => s.player_name.toLowerCase().includes(q));
  }, [scores, query]);

  const currentGame = getGame(gameId)!;

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/15 ring-1 ring-amber-400/30">
          <Trophy className="h-6 w-6 text-amber-400" />
        </span>
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Leaderboards</h1>
          <p className="text-slate-400">The best of the best, ranked.</p>
        </div>
      </div>

      {/* Game tabs */}
      <div className="mt-8 flex flex-wrap gap-2">
        {GAMES.map((g) => (
          <button
            key={g.id}
            onClick={() => {
              setGameId(g.id);
              setQuery('');
            }}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              gameId === g.id
                ? 'bg-brand-500 text-slate-950'
                : 'bg-white/5 text-slate-300 ring-1 ring-white/10 hover:bg-white/10'
            }`}
          >
            {g.title}
          </button>
        ))}
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_300px]">
        {/* Rankings */}
        <div className="rounded-2xl border border-white/5 bg-slate-900/40">
          <div className="flex flex-col gap-3 border-b border-white/5 p-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-display font-bold text-white">
              {currentGame.title} — Top Scores
            </h2>
            <div className="relative w-full sm:w-56">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search players..."
                className="w-full rounded-full border border-white/10 bg-slate-950/60 py-2 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none focus:border-brand-400/50"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 p-16 text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin" /> Loading rankings...
            </div>
          ) : error ? (
            <div className="p-16 text-center text-slate-400">
              Could not load the leaderboard. Please try again later.
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-4 p-16 text-center">
              <p className="text-slate-400">
                {query ? 'No players match your search.' : 'No scores yet — be the first!'}
              </p>
              {!query && (
                <button
                  onClick={() => navigate(`/game?id=${gameId}`)}
                  className="flex items-center gap-2 rounded-full bg-brand-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-brand-400"
                >
                  <Play className="h-4 w-4 fill-current" /> Play {currentGame.title}
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-white/5">
              {filtered.map((s, i) => {
                const rank = scores.indexOf(s) + 1;
                return (
                  <li
                    key={s.id}
                    className="flex items-center gap-4 px-4 py-3 transition hover:bg-white/[0.03]"
                    style={{ animationDelay: `${i * 20}ms` }}
                  >
                    <span className="flex w-8 shrink-0 justify-center">
                      {rank <= 3 ? (
                        <Medal className={`h-5 w-5 ${MEDAL_COLORS[rank - 1]}`} />
                      ) : (
                        <span className="font-display text-sm text-slate-500">{rank}</span>
                      )}
                    </span>
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 font-display text-sm font-bold text-brand-300 ring-1 ring-white/10">
                      {s.player_name.charAt(0).toUpperCase()}
                    </span>
                    <span className="flex-1 truncate font-medium text-white">
                      {s.player_name}
                    </span>
                    <span className="text-xs text-slate-500">{timeAgo(s.created_at)}</span>
                    <span className="w-20 text-right font-display font-bold text-brand-400">
                      {s.score.toLocaleString()}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Recent activity */}
        <aside className="rounded-2xl border border-white/5 bg-slate-900/40 p-5">
          <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-slate-400">
            <Clock className="h-4 w-4" /> Recent activity
          </h2>
          {loading ? (
            <div className="flex justify-center p-8">
              <Loader2 className="h-5 w-5 animate-spin text-slate-500" />
            </div>
          ) : recent.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No activity yet.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {recent.map((s) => {
                const g = getGame(s.game_id);
                return (
                  <li key={s.id} className="flex items-start gap-3 text-sm">
                    <span
                      className="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: g?.accent ?? '#64748b' }}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-slate-200">
                        <span className="font-semibold text-white">{s.player_name}</span>{' '}
                        scored{' '}
                        <span className="font-semibold text-brand-400">
                          {s.score.toLocaleString()}
                        </span>
                      </p>
                      <p className="text-xs text-slate-500">
                        {g?.title ?? s.game_id} · {timeAgo(s.created_at)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
