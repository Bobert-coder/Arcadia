import { useMemo, useState } from 'react';
import { Search, Play, Trophy, Sparkles } from 'lucide-react';
import { GAMES, CATEGORIES, type CategoryId } from '@/data/games';
import { navigate } from '@/hooks/useRoute';
import GameCard from '@/components/GameCard';
import GameArt from '@/components/GameArt';

export default function Home() {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<CategoryId | 'all'>('all');

  const featured = GAMES.find((g) => g.featured) ?? GAMES[0];

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return GAMES.filter((g) => {
      const matchCat = category === 'all' || g.category === category;
      const matchQ =
        !q ||
        g.title.toLowerCase().includes(q) ||
        g.tagline.toLowerCase().includes(q);
      return matchCat && matchQ;
    });
  }, [query, category]);

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-white/5">
        <div className="absolute inset-0 grid-bg opacity-40" />
        <div className="absolute -left-32 top-0 h-96 w-96 rounded-full bg-brand-500/20 blur-3xl" />
        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:grid lg:grid-cols-2 lg:gap-10 lg:py-20 lg:px-8">
          <div className="flex flex-col justify-center animate-fade-up">
            <span className="mb-4 inline-flex w-fit items-center gap-2 rounded-full bg-brand-500/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-brand-300 ring-1 ring-brand-400/30">
              <Sparkles className="h-3.5 w-3.5" /> Featured game
            </span>
            <h1 className="font-display text-4xl font-black leading-tight text-white sm:text-5xl">
              {featured.title}
            </h1>
            <p className="mt-4 max-w-md text-lg text-slate-300">{featured.description}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button
                onClick={() => navigate(`/game?id=${featured.id}`)}
                className="flex items-center gap-2 rounded-full bg-brand-500 px-6 py-3 font-bold text-slate-950 transition hover:bg-brand-400 hover:shadow-glow"
              >
                <Play className="h-5 w-5 fill-current" /> Play now
              </button>
              <button
                onClick={() => navigate('/leaderboard')}
                className="flex items-center gap-2 rounded-full bg-white/5 px-6 py-3 font-semibold text-slate-200 ring-1 ring-white/10 transition hover:bg-white/10"
              >
                <Trophy className="h-5 w-5" /> Leaderboards
              </button>
            </div>
          </div>
          <div className="mt-10 lg:mt-0">
            <button
              onClick={() => navigate(`/game?id=${featured.id}`)}
              className="block w-full"
            >
              <GameArt
                game={featured}
                className="aspect-[16/10] w-full rounded-2xl ring-1 ring-white/10 shadow-glow"
              />
            </button>
          </div>
        </div>
      </section>

      {/* Library */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-white">Game Library</h2>
            <p className="mt-1 text-slate-400">Pick a game and chase the high score.</p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search games..."
              className="w-full rounded-full border border-white/10 bg-slate-900/60 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-brand-400/50 focus:ring-1 focus:ring-brand-400/40"
            />
          </div>
        </div>

        <div className="mt-6 flex flex-wrap gap-2">
          <FilterChip active={category === 'all'} onClick={() => setCategory('all')}>
            All
          </FilterChip>
          {CATEGORIES.map((c) => (
            <FilterChip
              key={c.id}
              active={category === c.id}
              onClick={() => setCategory(c.id)}
            >
              {c.label}
            </FilterChip>
          ))}
        </div>

        {filtered.length === 0 ? (
          <p className="mt-16 text-center text-slate-500">
            No games match your search.
          </p>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((g) => (
              <GameCard key={g.id} game={g} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
        active
          ? 'bg-brand-500 text-slate-950'
          : 'bg-white/5 text-slate-300 ring-1 ring-white/10 hover:bg-white/10'
      }`}
    >
      {children}
    </button>
  );
}
