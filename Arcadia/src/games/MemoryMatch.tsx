import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Play,
  RotateCcw,
  Cpu,
  Zap,
  Battery,
  Radio,
  Wifi,
  Bluetooth,
  Cast,
  Plug,
} from 'lucide-react';
import type { GameProps } from '@/games/Snake';

type Status = 'idle' | 'playing' | 'over';
interface Card {
  id: number;
  icon: number;
  flipped: boolean;
  matched: boolean;
}

const ICONS = [Cpu, Zap, Battery, Radio, Wifi, Bluetooth, Cast, Plug];

function buildDeck(): Card[] {
  const pairs = [...Array(8).keys(), ...Array(8).keys()];
  for (let i = pairs.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
  }
  return pairs.map((icon, id) => ({ id, icon, flipped: false, matched: false }));
}

export default function MemoryMatch({ onGameOver }: GameProps) {
  const [cards, setCards] = useState<Card[]>(buildDeck);
  const [moves, setMoves] = useState(0);
  const [status, setStatus] = useState<Status>('idle');
  const [score, setScore] = useState(0);
  const cardsRef = useRef<Card[]>(cards);
  const movesRef = useRef(0);
  const statusRef = useRef<Status>('idle');
  const selectedRef = useRef<number[]>([]);
  const lockRef = useRef(false);
  const timeoutRef = useRef<number>();

  const applyCards = useCallback((next: Card[]) => {
    cardsRef.current = next;
    setCards(next);
  }, []);

  const start = useCallback(() => {
    applyCards(buildDeck());
    movesRef.current = 0;
    setMoves(0);
    setScore(0);
    selectedRef.current = [];
    lockRef.current = false;
    statusRef.current = 'playing';
    setStatus('playing');
  }, [applyCards]);

  const flip = useCallback(
    (id: number) => {
      if (statusRef.current !== 'playing' || lockRef.current) return;
      const cur = cardsRef.current;
      const card = cur.find((c) => c.id === id);
      if (!card || card.flipped || card.matched) return;

      const next = cur.map((c) => (c.id === id ? { ...c, flipped: true } : c));
      applyCards(next);
      selectedRef.current = [...selectedRef.current, id];

      if (selectedRef.current.length < 2) return;

      const moveCount = movesRef.current + 1;
      movesRef.current = moveCount;
      setMoves(moveCount);
      const [a, b] = selectedRef.current;
      const cardA = next.find((c) => c.id === a)!;
      const cardB = next.find((c) => c.id === b)!;

      if (cardA.icon === cardB.icon) {
        selectedRef.current = [];
        const matched = next.map((c) =>
          c.id === a || c.id === b ? { ...c, matched: true } : c
        );
        applyCards(matched);
        if (matched.every((c) => c.matched)) {
          const final = Math.max(100, 2000 - moveCount * 60);
          setScore(final);
          statusRef.current = 'over';
          setStatus('over');
          onGameOver(final);
        }
        return;
      }

      lockRef.current = true;
      timeoutRef.current = window.setTimeout(() => {
        const reset = cardsRef.current.map((c) =>
          c.id === a || c.id === b ? { ...c, flipped: false } : c
        );
        applyCards(reset);
        selectedRef.current = [];
        lockRef.current = false;
      }, 750);
    },
    [applyCards, onGameOver]
  );

  useEffect(() => () => window.clearTimeout(timeoutRef.current), []);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full items-center justify-between">
        <span className="font-display text-sm text-slate-400">
          MOVES <span className="text-emerald-400">{moves}</span>
        </span>
        <span className="font-display text-sm text-slate-400">
          MATCHED{' '}
          <span className="text-emerald-400">
            {cards.filter((c) => c.matched).length / 2}/8
          </span>
        </span>
      </div>

      <div className="relative w-full max-w-[440px]">
        <div className="grid grid-cols-4 gap-2.5">
          {cards.map((card) => {
            const Icon = ICONS[card.icon];
            const revealed = card.flipped || card.matched;
            return (
              <button
                key={card.id}
                onClick={() => flip(card.id)}
                disabled={status !== 'playing'}
                className="group relative aspect-square"
                style={{ perspective: '600px' }}
              >
                <span
                  className="absolute inset-0 rounded-lg transition-transform duration-300"
                  style={{
                    transformStyle: 'preserve-3d',
                    transform: revealed ? 'rotateY(180deg)' : 'rotateY(0deg)',
                  }}
                >
                  <span
                    className="absolute inset-0 flex items-center justify-center rounded-lg bg-slate-800 ring-1 ring-white/10 group-hover:bg-slate-700"
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    <Zap className="h-5 w-5 text-slate-600" />
                  </span>
                  <span
                    className={`absolute inset-0 flex items-center justify-center rounded-lg ring-1 ${
                      card.matched
                        ? 'bg-emerald-500/20 ring-emerald-400/50'
                        : 'bg-slate-900 ring-emerald-400/30'
                    }`}
                    style={{
                      backfaceVisibility: 'hidden',
                      transform: 'rotateY(180deg)',
                    }}
                  >
                    <Icon className="h-6 w-6 text-emerald-300" />
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl bg-slate-950/80 backdrop-blur-sm">
            {status === 'over' && (
              <div className="text-center">
                <p className="font-display text-lg font-bold text-white">Board Cleared!</p>
                <p className="mt-1 text-3xl font-black text-emerald-400">{score}</p>
                <p className="text-sm text-slate-400">in {moves} moves</p>
              </div>
            )}
            <button
              onClick={start}
              className="flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 font-bold text-slate-950 transition hover:bg-emerald-400"
            >
              {status === 'idle' ? (
                <><Play className="h-5 w-5 fill-current" /> Start Game</>
              ) : (
                <><RotateCcw className="h-5 w-5" /> Play Again</>
              )}
            </button>
          </div>
        )}
      </div>
      <p className="text-sm text-slate-500">Match all pairs in as few moves as possible.</p>
    </div>
  );
}
