import type { Game } from '@/data/games';

export default function GameArt({
  game,
  className = '',
}: {
  game: Game;
  className?: string;
}) {
  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${game.gradient} ${className}`}
    >
      <div className="absolute inset-0 grid-bg opacity-60" />
      <div
        className="absolute -right-8 -top-8 h-32 w-32 rounded-full blur-3xl"
        style={{ backgroundColor: `${game.accent}44` }}
      />
      <div className="absolute inset-0 flex items-center justify-center">
        <Preview game={game} />
      </div>
    </div>
  );
}

function Preview({ game }: { game: Game }) {
  if (game.id === 'snake') {
    return (
      <div className="flex items-center gap-1.5">
        {[0, 1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="h-5 w-5 rounded-sm animate-float"
            style={{
              backgroundColor: game.accent,
              opacity: 1 - i * 0.15,
              animationDelay: `${i * 0.2}s`,
              boxShadow: `0 0 12px ${game.accent}`,
            }}
          />
        ))}
        <span
          className="ml-2 h-4 w-4 rounded-full"
          style={{ backgroundColor: '#fff', boxShadow: `0 0 14px ${game.accent}` }}
        />
      </div>
    );
  }
  if (game.id === '2048') {
    return (
      <div className="grid grid-cols-2 gap-2">
        {[2, 4, 8, 16].map((n, i) => (
          <span
            key={n}
            className="flex h-12 w-12 items-center justify-center rounded-lg font-display text-sm font-bold text-slate-900 animate-pop-in"
            style={{
              backgroundColor: game.accent,
              opacity: 0.55 + i * 0.15,
              animationDelay: `${i * 0.1}s`,
            }}
          >
            {n}
          </span>
        ))}
      </div>
    );
  }
  if (game.id === 'grid-defense') {
    return (
      <div className="grid grid-cols-4 gap-1.5">
        {Array.from({ length: 16 }).map((_, i) => {
          const turret = i === 5 || i === 10 || i === 6;
          const bug = i === 11 || i === 15;
          return (
            <span
              key={i}
              className={`h-6 w-6 rounded ${
                turret ? 'animate-pop-in' : bug ? 'animate-float' : ''
              }`}
              style={{
                backgroundColor: turret
                  ? game.accent
                  : bug
                    ? '#f87171'
                    : 'rgba(255,255,255,0.05)',
                boxShadow: turret ? `0 0 10px ${game.accent}` : 'none',
                animationDelay: `${i * 0.06}s`,
              }}
            />
          );
        })}
      </div>
    );
  }
  if (game.id === 'galactic-dodge') {
    return (
      <div className="flex items-end gap-2">
        <span
          className="h-4 w-6 rounded-sm"
          style={{ backgroundColor: game.accent, boxShadow: `0 0 12px ${game.accent}` }}
        />
        <span className="h-8 w-8 rounded-full bg-red-500/80" />
        <span className="h-5 w-5 rounded-full bg-amber-400/80 animate-float" />
        <span className="h-10 w-10 rounded-full bg-slate-600/80" />
        <span className="h-3 w-3 rounded-full bg-amber-400/60 animate-float" style={{ animationDelay: '0.3s' }} />
      </div>
    );
  }
  if (game.id === 'dungeon-escape') {
    return (
      <div className="grid grid-cols-4 gap-1.5">
        {Array.from({ length: 16 }).map((_, i) => {
          const wall = [0, 3, 5, 8, 12, 15].includes(i);
          const key = i === 6;
          const hero = i === 10;
          return (
            <span
              key={i}
              className="h-7 w-7 rounded-sm"
              style={{
                backgroundColor: wall
                  ? 'rgba(255,255,255,0.08)'
                  : key
                    ? '#fbbf24'
                    : hero
                      ? game.accent
                      : 'rgba(0,0,0,0.3)',
                boxShadow: key ? '0 0 10px #fbbf24' : hero ? `0 0 10px ${game.accent}` : 'none',
              }}
            />
          );
        })}
      </div>
    );
  }
  if (game.id === 'gravity-runner') {
    return (
      <div className="relative h-20 w-32 rounded-lg ring-1 ring-white/10 overflow-hidden bg-slate-950/40">
        <span className="absolute bottom-0 h-1.5 w-full bg-pink-400/40" />
        <span className="absolute top-0 h-1.5 w-full bg-pink-400/40" />
        <span
          className="absolute left-3 top-2 h-4 w-4 rounded-sm animate-float"
          style={{ backgroundColor: game.accent, boxShadow: `0 0 12px ${game.accent}` }}
        />
        <span className="absolute left-10 bottom-1.5 h-6 w-2 bg-slate-600" />
        <span className="absolute left-20 top-1.5 h-6 w-2 bg-slate-600" />
      </div>
    );
  }
  if (game.id === 'match3-alchemy') {
    const gemColors = ['#3b82f6', '#ef4444', '#22c55e', '#eab308', '#a855f7'];
    return (
      <div className="grid grid-cols-4 gap-1.5">
        {Array.from({ length: 12 }).map((_, i) => (
          <span
            key={i}
            className="h-7 w-7 rounded-md animate-pop-in"
            style={{
              backgroundColor: gemColors[i % gemColors.length],
              opacity: 0.4 + (i % 3) * 0.25,
              animationDelay: `${i * 0.05}s`,
              boxShadow: `0 0 8px ${gemColors[i % gemColors.length]}`,
            }}
          />
        ))}
      </div>
    );
  }
  return (
    <div className="grid grid-cols-3 gap-2">
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <span
          key={i}
          className="h-9 w-9 rounded-md ring-1 ring-white/10 animate-pop-in"
          style={{
            backgroundColor: i % 3 === 0 ? game.accent : 'rgba(255,255,255,0.06)',
            boxShadow: i % 3 === 0 ? `0 0 12px ${game.accent}` : 'none',
            animationDelay: `${i * 0.08}s`,
          }}
        />
      ))}
    </div>
  );
}
