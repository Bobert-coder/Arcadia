import { Play } from 'lucide-react';
import type { Game } from '@/data/games';
import { CATEGORIES } from '@/data/games';
import { navigate } from '@/hooks/useRoute';
import GameArt from '@/components/GameArt';

export default function GameCard({ game }: { game: Game }) {
  const category = CATEGORIES.find((c) => c.id === game.category)?.label;

  return (
    <button
      onClick={() => navigate(`/game?id=${game.id}`)}
      className="group flex flex-col overflow-hidden rounded-2xl border border-white/5 bg-slate-900/60 text-left transition duration-300 hover:-translate-y-1 hover:border-brand-400/40 hover:shadow-glow"
    >
      <div className="relative aspect-[16/10]">
        <GameArt game={game} className="h-full w-full" />
        <span className="absolute left-3 top-3 rounded-full bg-slate-950/70 px-2.5 py-1 text-xs font-semibold uppercase tracking-wide text-slate-200 ring-1 ring-white/10">
          {category}
        </span>
        <span className="absolute inset-0 flex items-center justify-center bg-slate-950/60 opacity-0 backdrop-blur-sm transition group-hover:opacity-100">
          <span className="flex items-center gap-2 rounded-full bg-brand-500 px-5 py-2.5 text-sm font-bold text-slate-950">
            <Play className="h-4 w-4 fill-current" /> Play now
          </span>
        </span>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-display text-base font-bold text-white">{game.title}</h3>
        <p className="mt-1 text-sm text-slate-400">{game.tagline}</p>
      </div>
    </button>
  );
}
