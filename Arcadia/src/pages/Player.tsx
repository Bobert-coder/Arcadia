import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Gamepad2,
  Maximize,
  Minimize,
  Trophy,
  Send,
  Check,
  Loader2,
} from 'lucide-react';
import { getGame } from '@/data/games';
import { navigate } from '@/hooks/useRoute';
import {
  getPlayerName,
  setPlayerName,
  submitScore,
  fetchPersonalBest,
} from '@/lib/scores';
import Snake, { type GameProps } from '@/games/Snake';
import Game2048 from '@/games/Game2048';
import MemoryMatch from '@/games/MemoryMatch';
import GridDefense from '@/games/GridDefense';
import GalacticDodge from '@/games/GalacticDodge';
import DungeonEscape from '@/games/DungeonEscape';
import GravityRunner from '@/games/GravityRunner';
import Match3Alchemy from '@/games/Match3Alchemy';

const REGISTRY: Record<string, React.ComponentType<GameProps>> = {
  snake: Snake,
  '2048': Game2048,
  memory: MemoryMatch,
  'grid-defense': GridDefense,
  'galactic-dodge': GalacticDodge,
  'dungeon-escape': DungeonEscape,
  'gravity-runner': GravityRunner,
  'match3-alchemy': Match3Alchemy,
};

export default function Player({ id }: { id: string | null }) {
  const game = getGame(id);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [best, setBest] = useState<number | null>(null);
  const [name, setName] = useState(getPlayerName());
  const [submitState, setSubmitState] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState('');
  const stageRef = useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    if (game) {
      fetchPersonalBest(game.id, getPlayerName()).then(setBest);
    }
  }, [game]);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const handleGameOver = useCallback((score: number) => {
    setLastScore(score);
    setSubmitState('idle');
  }, []);

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else stageRef.current?.requestFullscreen?.();
  };

  const handleSubmit = async () => {
    if (!game || lastScore === null) return;
    setSubmitState('saving');
    setErrorMsg('');
    setPlayerName(name);
    const { error } = await submitScore(game.id, name, lastScore);
    if (error) {
      setSubmitState('error');
      setErrorMsg('Could not save your score. Please try again.');
      return;
    }
    setSubmitState('done');
    const b = await fetchPersonalBest(game.id, name);
    setBest(b);
  };

  if (!game) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <Gamepad2 className="mx-auto h-12 w-12 text-slate-600" />
        <h1 className="mt-4 font-display text-2xl font-bold text-white">Game not found</h1>
        <p className="mt-2 text-slate-400">This game does not exist in our library.</p>
        <button
          onClick={() => navigate('/')}
          className="mt-6 rounded-full bg-brand-500 px-6 py-2.5 font-bold text-slate-950 hover:bg-brand-400"
        >
          Back to library
        </button>
      </div>
    );
  }

  const GameComponent = REGISTRY[game.id];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <button
        onClick={() => navigate('/')}
        className="mb-6 inline-flex items-center gap-2 text-sm text-slate-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" /> Back to library
      </button>

      <div className="grid gap-8 lg:grid-cols-[1fr_320px]">
        {/* Stage */}
        <div>
          <div className="mb-4 flex items-center justify-between">
            <h1 className="font-display text-2xl font-bold text-white">{game.title}</h1>
            <button
              onClick={toggleFullscreen}
              className="flex items-center gap-1.5 rounded-lg bg-white/5 px-3 py-1.5 text-sm text-slate-300 ring-1 ring-white/10 hover:bg-white/10"
            >
              {fullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
              <span className="hidden sm:inline">
                {fullscreen ? 'Exit' : 'Fullscreen'}
              </span>
            </button>
          </div>
          <div
            ref={stageRef}
            className="flex items-center justify-center rounded-2xl border border-white/5 bg-slate-900/40 p-4 sm:p-8"
          >
            {GameComponent && <GameComponent onGameOver={handleGameOver} />}
          </div>
        </div>

        {/* Sidebar */}
        <aside className="space-y-5">
          <div className="rounded-2xl border border-white/5 bg-slate-900/40 p-5">
            <h2 className="font-display text-sm font-bold uppercase tracking-wider text-slate-400">
              About
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">{game.description}</p>
          </div>

          <div className="rounded-2xl border border-white/5 bg-slate-900/40 p-5">
            <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-slate-400">
              <Gamepad2 className="h-4 w-4" /> Controls
            </h2>
            <ul className="mt-3 space-y-2.5">
              {game.controls.map((c) => (
                <li key={c.keys} className="flex items-center justify-between gap-3 text-sm">
                  <span className="rounded-md bg-white/5 px-2 py-1 font-mono text-xs text-brand-300 ring-1 ring-white/10">
                    {c.keys}
                  </span>
                  <span className="text-right text-slate-400">{c.action}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-white/5 bg-slate-900/40 p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-slate-400">
                <Trophy className="h-4 w-4" /> Your best
              </h2>
              <span className="font-display text-xl font-black text-brand-400">
                {best ?? '—'}
              </span>
            </div>
            <button
              onClick={() => navigate(`/leaderboard?game=${game.id}`)}
              className="mt-4 w-full rounded-lg bg-white/5 py-2.5 text-sm font-semibold text-slate-200 ring-1 ring-white/10 transition hover:bg-white/10"
            >
              View leaderboard
            </button>
          </div>
        </aside>
      </div>

      {/* Score submission */}
      {lastScore !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm animate-pop-in rounded-2xl border border-white/10 bg-slate-900 p-6 shadow-glow">
            <div className="text-center">
              <p className="font-display text-sm uppercase tracking-wider text-slate-400">
                Final score
              </p>
              <p className="mt-1 font-display text-5xl font-black text-brand-400">
                {lastScore}
              </p>
              <p className="mt-1 text-sm text-slate-400">{game.scoreLabel}</p>
            </div>

            {submitState === 'done' ? (
              <div className="mt-6 space-y-4 text-center">
                <p className="flex items-center justify-center gap-2 font-semibold text-emerald-400">
                  <Check className="h-5 w-5" /> Score saved!
                </p>
                <div className="flex gap-2">
                  <button
                    onClick={() => setLastScore(null)}
                    className="flex-1 rounded-lg bg-white/5 py-2.5 text-sm font-semibold text-slate-200 ring-1 ring-white/10 hover:bg-white/10"
                  >
                    Play again
                  </button>
                  <button
                    onClick={() => navigate(`/leaderboard?game=${game.id}`)}
                    className="flex-1 rounded-lg bg-brand-500 py-2.5 text-sm font-bold text-slate-950 hover:bg-brand-400"
                  >
                    Leaderboard
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-6 space-y-3">
                <input
                  type="text"
                  value={name}
                  maxLength={24}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name"
                  className="w-full rounded-lg border border-white/10 bg-slate-950/60 px-4 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-brand-400/50 focus:ring-1 focus:ring-brand-400/40"
                />
                {submitState === 'error' && (
                  <p className="text-sm text-red-400">{errorMsg}</p>
                )}
                <button
                  onClick={handleSubmit}
                  disabled={submitState === 'saving' || !name.trim()}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-brand-400 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {submitState === 'saving' ? (
                    <><Loader2 className="h-4 w-4 animate-spin" /> Saving...</>
                  ) : (
                    <><Send className="h-4 w-4" /> Submit score</>
                  )}
                </button>
                <button
                  onClick={() => setLastScore(null)}
                  className="w-full py-1 text-sm text-slate-500 hover:text-slate-300"
                >
                  Skip
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
