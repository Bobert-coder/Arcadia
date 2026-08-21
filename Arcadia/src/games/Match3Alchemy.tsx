import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Clock, FlaskConical } from 'lucide-react';
import type { GameProps } from '@/games/Snake';

type Status = 'idle' | 'playing' | 'over';
type El = 'water' | 'fire' | 'earth' | 'air' | 'ice' | 'lava' | 'mud';

const ELEMENTS: El[] = ['water', 'fire', 'earth', 'air'];
const COLORS: Record<El, string> = {
  water: '#3b82f6', fire: '#ef4444', earth: '#84cc16', air: '#a855f7',
  ice: '#7dd3fc', lava: '#f97316', mud: '#a16207',
};
const LABELS: Record<El, string> = {
  water: 'W', fire: 'F', earth: 'E', air: 'A',
  ice: 'I', lava: 'L', mud: 'M',
};
const UPGRADE: Record<string, El> = {
  'water|water|water': 'ice',
  'fire|fire|fire': 'lava',
  'earth|earth|earth': 'mud',
};

const COLS = 7;
const ROWS = 8;
const TIER_POINTS: Record<El, number> = {
  water: 10, fire: 10, earth: 10, air: 10,
  ice: 30, lava: 30, mud: 30,
};

function randomBoard(): El[] {
  const b: El[] = [];
  for (let i = 0; i < COLS * ROWS; i++) b.push(ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)]);
  return b;
}

function idx(r: number, c: number) { return r * COLS + c; }

function findMatches(board: El[]): Set<number> {
  const matched = new Set<number>();
  // horizontal
  for (let r = 0; r < ROWS; r++) {
    let run = 1;
    for (let c = 1; c <= COLS; c++) {
      if (c < COLS && board[idx(r, c)] === board[idx(r, c - 1)] && board[idx(r, c)] !== null) {
        run++;
      } else {
        if (run >= 3) for (let k = c - run; k < c; k++) matched.add(idx(r, k));
        run = 1;
      }
    }
  }
  // vertical
  for (let c = 0; c < COLS; c++) {
    let run = 1;
    for (let r = 1; r <= ROWS; r++) {
      if (r < ROWS && board[idx(r, c)] === board[idx(r - 1, c)] && board[idx(r, c)] !== null) {
        run++;
      } else {
        if (run >= 3) for (let k = r - run; k < r; k++) matched.add(idx(k, c));
        run = 1;
      }
    }
  }
  return matched;
}

function resolveMatches(board: El[]): { board: El[]; gained: number; upgraded: number[] } {
  let current = [...board];
  let gained = 0;
  const upgraded: number[] = [];
  let iterations = 0;
  while (iterations < 6) {
    iterations++;
    const matched = findMatches(current);
    if (matched.size === 0) break;
    // group horizontal runs for upgrade
    const sorted = [...matched].sort((a, b) => a - b);
    // check for 3-in-a-row upgrade opportunities
    const upgradeSet = new Set<number>();
    for (const m of sorted) {
      const r = Math.floor(m / COLS);
      const c = m % COLS;
      const el = current[m];
      // horizontal triple
      if (c + 2 < COLS && current[idx(r, c + 1)] === el && current[idx(r, c + 2)] === el) {
        const key = [el, el, el].join('|');
        if (UPGRADE[key]) {
          upgradeSet.add(m); upgradeSet.add(idx(r, c + 1)); upgradeSet.add(idx(r, c + 2));
          // upgrade the middle one
          upgraded.push(idx(r, c + 1));
        }
      }
      // vertical triple
      if (r + 2 < ROWS && current[idx(r + 1, c)] === el && current[idx(r + 2, c)] === el) {
        const key = [el, el, el].join('|');
        if (UPGRADE[key]) {
          upgradeSet.add(m); upgradeSet.add(idx(r + 1, c)); upgradeSet.add(idx(r + 2, c));
          upgraded.push(idx(r + 1, c));
        }
      }
    }
    // score + clear
    matched.forEach((m) => {
      if (!upgradeSet.has(m)) {
        gained += TIER_POINTS[current[m]] ?? 10;
        current[m] = null as unknown as El;
      }
    });
    // apply upgrades
    upgraded.forEach((m) => {
      const r = Math.floor(m / COLS);
      const c = m % COLS;
      const el = current[m];
      const key = [el, el, el].join('|');
      current[m] = UPGRADE[key] ?? el;
      gained += TIER_POINTS[current[m]];
    });
    // clear upgrade group members except the upgraded cell
    upgradeSet.forEach((m) => {
      if (!upgraded.includes(m)) current[m] = null as unknown as El;
    });
    // gravity
    current = applyGravity(current);
  }
  return { board: current, gained, upgraded };
}

function applyGravity(board: El[]): El[] {
  const next = [...board];
  for (let c = 0; c < COLS; c++) {
    const col: (El | null)[] = [];
    for (let r = ROWS - 1; r >= 0; r--) {
      if (next[idx(r, c)]) col.push(next[idx(r, c)]);
    }
    for (let r = ROWS - 1; r >= 0; r--) {
      if (col.length > 0) {
        next[idx(r, c)] = col.shift() as El;
      } else {
        next[idx(r, c)] = ELEMENTS[Math.floor(Math.random() * ELEMENTS.length)];
      }
    }
  }
  return next;
}

export default function Match3Alchemy({ onGameOver }: GameProps) {
  const [board, setBoard] = useState<El[]>(randomBoard);
  const [status, setStatus] = useState<Status>('idle');
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(60);
  const [order, setOrder] = useState<El>('ice');

  const boardRef = useRef<El[]>(board);
  const statusRef = useRef<Status>('idle');
  const scoreRef = useRef(0);
  const timeRef = useRef(60);
  const selectedRef = useRef<number | null>(null);
  const resolvingRef = useRef(false);
  const orderRef = useRef<El>('ice');
  const ordersFulfilledRef = useRef(0);
  const [, forceTick] = useState(0);

  const setB = (b: El[]) => { boardRef.current = b; setBoard(b); };
  const setS = (s: Status) => { statusRef.current = s; setStatus(s); };

  const pickOrder = useCallback(() => {
    const tiers: El[] = ['ice', 'lava', 'mud'];
    const o = tiers[Math.floor(Math.random() * tiers.length)];
    orderRef.current = o;
    setOrder(o);
  }, []);

  const start = useCallback(() => {
    let b = randomBoard();
    // ensure no initial matches
    let safety = 0;
    while (findMatches(b).size > 0 && safety < 10) { b = randomBoard(); safety++; }
    setB(b);
    scoreRef.current = 0; setScore(0);
    timeRef.current = 60; setTime(60);
    ordersFulfilledRef.current = 0;
    resolvingRef.current = false;
    selectedRef.current = null;
    pickOrder();
    setS('playing');
  }, [pickOrder]);

  // timer
  useEffect(() => {
    if (statusRef.current !== 'playing') return;
    const interval = setInterval(() => {
      if (statusRef.current !== 'playing') return;
      timeRef.current -= 1;
      setTime(timeRef.current);
      if (timeRef.current <= 0) {
        setS('over');
        onGameOver(scoreRef.current);
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [status, onGameOver]);

  const trySwap = useCallback(
    (i: number, j: number) => {
      if (statusRef.current !== 'playing' || resolvingRef.current) return;
      const b = [...boardRef.current];
      [b[i], b[j]] = [b[j], b[i]];
      const matched = findMatches(b);
      if (matched.size === 0) return; // invalid swap, revert silently
      resolvingRef.current = true;
      setB(b);
      // resolve cascade
      setTimeout(() => {
        const { board: resolved, gained } = resolveMatches(boardRef.current);
        // check order fulfillment
        let bonus = 0;
        if (resolved.some((el) => el === orderRef.current)) {
          bonus = 50;
          ordersFulfilledRef.current += 1;
          timeRef.current += 5;
          setTime(timeRef.current);
          pickOrder();
        }
        scoreRef.current += gained + bonus;
        setScore(scoreRef.current);
        setB(resolved);
        resolvingRef.current = false;
        forceTick((n) => n + 1);
      }, 200);
    },
    [pickOrder]
  );

  const handleClick = (i: number) => {
    if (statusRef.current !== 'playing' || resolvingRef.current) return;
    const sel = selectedRef.current;
    if (sel === null) {
      selectedRef.current = i;
      forceTick((n) => n + 1);
      return;
    }
    if (sel === i) {
      selectedRef.current = null;
      forceTick((n) => n + 1);
      return;
    }
    // check adjacency
    const r1 = Math.floor(sel / COLS), c1 = sel % COLS;
    const r2 = Math.floor(i / COLS), c2 = i % COLS;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) === 1) {
      trySwap(sel, i);
    }
    selectedRef.current = null;
    forceTick((n) => n + 1);
  };

  // cleanup board on unmount
  useEffect(() => () => { selectedRef.current = null; }, []);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full max-w-[420px] flex-wrap items-center justify-between gap-3">
        <span className="font-display text-sm text-slate-400">
          SCORE <span className="text-teal-400">{score}</span>
        </span>
        <span className="flex items-center gap-1.5 text-sm text-slate-400">
          <Clock className="h-4 w-4" /> <span className={time <= 10 ? 'text-red-400 font-bold' : 'text-slate-200'}>{time}s</span>
        </span>
      </div>

      {/* current order */}
      {status === 'playing' && (
        <div className="flex items-center gap-2 rounded-lg bg-slate-900/60 px-4 py-2 ring-1 ring-white/10">
          <FlaskConical className="h-4 w-4 text-teal-400" />
          <span className="text-sm text-slate-300">Brew:</span>
          <span
            className="flex h-7 w-7 items-center justify-center rounded-md font-bold text-slate-900"
            style={{ backgroundColor: COLORS[order], boxShadow: `0 0 10px ${COLORS[order]}` }}
          >
            {LABELS[order]}
          </span>
          <span className="text-xs text-slate-500">match 3 of the same to upgrade</span>
        </div>
      )}

      <div className="relative w-full max-w-[420px]">
        <div className="grid gap-1.5 rounded-xl bg-slate-900/80 p-2 ring-1 ring-white/10" style={{ gridTemplateColumns: `repeat(${COLS}, 1fr)` }}>
          {board.map((el, i) => {
            const sel = selectedRef.current === i;
            return (
              <button
                key={i}
                onClick={() => handleClick(i)}
                disabled={status !== 'playing'}
                className={`aspect-square rounded-md font-display text-sm font-bold transition-all duration-150 ${
                  sel ? 'ring-2 ring-white scale-95' : 'ring-1 ring-white/5'
                }`}
                style={{
                  backgroundColor: COLORS[el],
                  color: '#020617',
                  boxShadow: sel ? `0 0 14px ${COLORS[el]}` : 'none',
                }}
              >
                {LABELS[el]}
              </button>
            );
          })}
        </div>

        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl bg-slate-950/80 backdrop-blur-sm">
            {status === 'over' && (
              <div className="text-center">
                <p className="font-display text-lg font-bold text-white">Time's Up!</p>
                <p className="mt-1 text-3xl font-black text-teal-400">{score}</p>
                <p className="text-sm text-slate-400">{ordersFulfilledRef.current} orders fulfilled</p>
              </div>
            )}
            <button
              onClick={start}
              className="flex items-center gap-2 rounded-full bg-teal-500 px-6 py-3 font-bold text-slate-950 transition hover:bg-teal-400"
            >
              {status === 'idle' ? <><Play className="h-5 w-5 fill-current" /> Start Game</> : <><RotateCcw className="h-5 w-5" /> Play Again</>}
            </button>
          </div>
        )}
      </div>
      <p className="text-sm text-slate-500">Swap adjacent tiles to match 3+. Match 3 of the same element to synthesize a higher reagent.</p>
    </div>
  );
}
