import { Gamepad2, Trophy, LibraryBig } from 'lucide-react';
import { navigate, useRoute } from '@/hooks/useRoute';

const links = [
  { path: '/', label: 'Library', icon: LibraryBig },
  { path: '/leaderboard', label: 'Leaderboard', icon: Trophy },
];

export default function Header() {
  const route = useRoute();

  return (
    <header className="sticky top-0 z-40 border-b border-white/5 bg-slate-950/80 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <button
          onClick={() => navigate('/')}
          className="group flex items-center gap-2.5"
          aria-label="Arcadia home"
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500/15 ring-1 ring-brand-400/30 transition group-hover:bg-brand-500/25">
            <Gamepad2 className="h-5 w-5 text-brand-400" />
          </span>
          <span className="font-display text-lg font-black tracking-wider text-white">
            ARCAD<span className="text-brand-400 text-glow">IA</span>
          </span>
        </button>

        <nav className="flex items-center gap-1">
          {links.map(({ path, label, icon: Icon }) => {
            const active =
              path === '/' ? route.path === '/' : route.path.startsWith(path);
            return (
              <button
                key={path}
                onClick={() => navigate(path)}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  active
                    ? 'bg-white/10 text-white'
                    : 'text-slate-400 hover:bg-white/5 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="hidden sm:inline">{label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
