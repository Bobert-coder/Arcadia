import { Gamepad2 } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-white/5">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-10 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 text-slate-400">
          <Gamepad2 className="h-5 w-5 text-brand-400" />
          <span className="font-display text-sm font-bold tracking-wider text-white">
            ARCADIA
          </span>
        </div>
        <p className="text-sm text-slate-500">
          Free browser games. Built for play, tuned for high scores.
        </p>
      </div>
    </footer>
  );
}
