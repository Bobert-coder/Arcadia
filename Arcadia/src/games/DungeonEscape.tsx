import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Key, Flame, Heart } from 'lucide-react';
import type { GameProps } from '@/games/Snake';

type Status = 'idle' | 'playing' | 'over';
type Tile = 'wall' | 'floor' | 'door' | 'stairs' | 'trap' | 'key';

const COLS = 12;
const ROWS = 9;
const CELL = 36;
const W = COLS * CELL;
const H = ROWS * CELL;

interface GameState {
  grid: Tile[][];
  hero: { x: number; y: number };
  keys: number;
  torch: number;
  hp: number;
  floor: number;
  exit: { x: number; y: number };
}

function generateFloor(floorNum: number): GameState {
  const grid: Tile[][] = Array.from({ length: ROWS }, () => Array(COLS).fill('wall'));
  // carve rooms via random walk
  let cx = 1 + Math.floor(Math.random() * (COLS - 2));
  let cy = 1 + Math.floor(Math.random() * (ROWS - 2));
  const visited = new Set<string>();
  const floors: { x: number; y: number }[] = [];
  const steps = 60 + floorNum * 5;
  const dirs = [[0,1],[0,-1],[1,0],[-1,0]];
  for (let i = 0; i < steps; i++) {
    grid[cy][cx] = 'floor';
    floors.push({ x: cx, y: cy });
    visited.add(`${cx},${cy}`);
    const [dx, dy] = dirs[Math.floor(Math.random() * 4)];
    cx = Math.max(1, Math.min(COLS - 2, cx + dx));
    cy = Math.max(1, Math.min(ROWS - 2, cy + dy));
  }
  // place hero
  const hero = floors[0];
  // place stairs far from hero
  let exit = floors[floors.length - 1];
  let maxDist = 0;
  for (const f of floors) {
    const d = Math.abs(f.x - hero.x) + Math.abs(f.y - hero.y);
    if (d > maxDist) { maxDist = d; exit = f; }
  }
  grid[exit.y][exit.x] = 'stairs';
  // place 1-2 keys
  const keySpots = floors.filter((f) => !(f.x === hero.x && f.y === hero.y) && !(f.x === exit.x && f.y === exit.y));
  const shuffled = [...keySpots].sort(() => Math.random() - 0.5);
  const keyCount = 1 + Math.floor(Math.random() * 2);
  const placedKeys: { x: number; y: number }[] = [];
  for (let i = 0; i < Math.min(keyCount, shuffled.length); i++) {
    const k = shuffled[i];
    grid[k.y][k.x] = 'key';
    placedKeys.push(k);
  }
  // place doors near stairs
  const doorCount = Math.min(placedKeys.length, 2);
  const doorSpots = floors.filter((f) => {
    const dExit = Math.abs(f.x - exit.x) + Math.abs(f.y - exit.y);
    return dExit <= 3 && grid[f.y][f.x] === 'floor';
  }).sort(() => Math.random() - 0.5);
  for (let i = 0; i < Math.min(doorCount, doorSpots.length); i++) {
    grid[doorSpots[i].y][doorSpots[i].x] = 'door';
  }
  // place traps
  const trapSpots = floors.filter((f) =>
    grid[f.y][f.x] === 'floor' && Math.abs(f.x - hero.x) + Math.abs(f.y - hero.y) > 2
  ).sort(() => Math.random() - 0.5);
  const trapCount = 3 + floorNum;
  for (let i = 0; i < Math.min(trapCount, trapSpots.length); i++) {
    grid[trapSpots[i].y][trapSpots[i].x] = 'trap';
  }
  return {
    grid, hero, keys: 0, torch: 100, hp: 5, floor: floorNum, exit,
  };
}

const VIS_RADIUS = 3;

export default function DungeonEscape({ onGameOver }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [state, setState] = useState<GameState | null>(null);
  const stateRef = useRef<GameState | null>(null);
  const statusRef = useRef<Status>('idle');
  const scoreRef = useRef(0);
  const [score, setScore] = useState(0);

  const setS = (s: Status) => { statusRef.current = s; setStatus(s); };
  const setSt = (s: GameState) => { stateRef.current = s; setState(s); };

  const start = useCallback(() => {
    const gs = generateFloor(1);
    scoreRef.current = 0; setScore(0);
    setSt(gs);
    setS('playing');
  }, []);

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    const gs = stateRef.current;
    if (!ctx || !gs) return;
    ctx.fillStyle = '#0c0a09';
    ctx.fillRect(0, 0, W, H);
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const d = Math.hypot(x - gs.hero.x, y - gs.hero.y);
        const visible = d <= VIS_RADIUS + 0.5;
        const dim = d <= VIS_RADIUS + 2;
        if (!dim) continue;
        const alpha = visible ? 1 : 0.15;
        const t = gs.grid[y][x];
        let color = '#1c1917';
        if (t === 'wall') color = '#292524';
        else if (t === 'floor') color = '#1c1917';
        else if (t === 'stairs') color = '#fb923c';
        else if (t === 'key') color = '#fbbf24';
        else if (t === 'door') color = '#7c2d12';
        else if (t === 'trap') color = visible ? '#dc2626' : '#1c1917';
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.fillRect(x * CELL, y * CELL, CELL, CELL);
        if (t === 'wall') {
          ctx.strokeStyle = 'rgba(0,0,0,0.4)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x * CELL, y * CELL, CELL, CELL);
        }
        if (visible && t === 'stairs') {
          ctx.fillStyle = '#fff';
          ctx.font = 'bold 18px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('>', x * CELL + CELL / 2, y * CELL + CELL / 2);
        }
        if (visible && t === 'key') {
          ctx.fillStyle = '#fbbf24';
          ctx.font = 'bold 16px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('K', x * CELL + CELL / 2, y * CELL + CELL / 2);
        }
        if (visible && t === 'door') {
          ctx.fillStyle = '#fbbf24';
          ctx.font = 'bold 14px sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('D', x * CELL + CELL / 2, y * CELL + CELL / 2);
        }
      }
    }
    ctx.globalAlpha = 1;
    // hero
    ctx.fillStyle = '#60a5fa';
    ctx.shadowColor = '#60a5fa';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(gs.hero.x * CELL + CELL / 2, gs.hero.y * CELL + CELL / 2, CELL * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    // torchlight vignette
    const grd = ctx.createRadialGradient(
      gs.hero.x * CELL + CELL / 2, gs.hero.y * CELL + CELL / 2, VIS_RADIUS * CELL * 0.5,
      gs.hero.x * CELL + CELL / 2, gs.hero.y * CELL + CELL / 2, VIS_RADIUS * CELL
    );
    grd.addColorStop(0, 'rgba(0,0,0,0)');
    grd.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, W, H);
  }, []);

  const move = useCallback(
    (dx: number, dy: number) => {
      const gs = stateRef.current;
      if (!gs || statusRef.current !== 'playing') return;
      const nx = gs.hero.x + dx;
      const ny = gs.hero.y + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) return;
      const tile = gs.grid[ny][nx];
      if (tile === 'wall') return;
      if (tile === 'door') {
        if (gs.keys <= 0) return;
        gs.keys -= 1;
        gs.grid[ny][nx] = 'floor';
      }
      const next = { ...gs, hero: { x: nx, y: ny } };
      if (tile === 'key') {
        next.keys = gs.keys + 1;
        next.grid = gs.grid.map((row) => [...row]);
        next.grid[ny][nx] = 'floor';
      }
      if (tile === 'trap') {
        next.hp = gs.hp - 1;
        next.grid = gs.grid.map((row) => [...row]);
        next.grid[ny][nx] = 'floor';
      }
      next.torch = Math.max(0, gs.torch - 3);
      if (next.torch <= 0) next.hp -= 1;
      if (tile === 'stairs') {
        const gained = 100 + next.floor * 50 + next.hp * 20 + next.keys * 30;
        scoreRef.current += gained;
        setScore(scoreRef.current);
        const newFloor = generateFloor(next.floor + 1);
        newFloor.hp = next.hp;
        newFloor.keys = next.keys;
        newFloor.torch = 100;
        setSt(newFloor);
        return;
      }
      if (next.hp <= 0) {
        setSt(next);
        setS('over');
        onGameOver(scoreRef.current);
        return;
      }
      setSt(next);
    },
    [onGameOver]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (statusRef.current !== 'playing') return;
      const k = e.key.toLowerCase();
      const map: Record<string, [number, number]> = {
        arrowup: [0, -1], w: [0, -1],
        arrowdown: [0, 1], s: [0, 1],
        arrowleft: [-1, 0], a: [-1, 0],
        arrowright: [1, 0], d: [1, 0],
      };
      if (map[k]) {
        e.preventDefault();
        move(...map[k]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [move]);

  useEffect(() => {
    draw();
  });

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full max-w-[460px] flex-wrap items-center justify-between gap-3">
        <Stat icon={Heart} label="HP" value={state?.hp ?? 5} color="text-red-400" />
        <Stat icon={Key} label="Keys" value={state?.keys ?? 0} color="text-amber-400" />
        <Stat icon={Flame} label="Torch" value={state?.torch ?? 100} color="text-orange-400" />
        <Stat icon={null} label="Floor" value={state?.floor ?? 1} color="text-blue-400" />
        <Stat icon={null} label="Score" value={score} color="text-brand-400" />
      </div>

      <div className="relative w-full max-w-[460px]">
        <canvas ref={canvasRef} width={W} height={H} className="w-full rounded-xl ring-1 ring-white/10" />
        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl bg-slate-950/80 backdrop-blur-sm">
            {status === 'over' && (
              <div className="text-center">
                <p className="font-display text-lg font-bold text-white">You Died</p>
                <p className="mt-1 text-3xl font-black text-orange-400">{score}</p>
                <p className="text-sm text-slate-400">Reached floor {state?.floor}</p>
              </div>
            )}
            <button
              onClick={start}
              className="flex items-center gap-2 rounded-full bg-orange-500 px-6 py-3 font-bold text-white transition hover:bg-orange-400"
            >
              {status === 'idle' ? <><Play className="h-5 w-5 fill-current" /> Enter Dungeon</> : <><RotateCcw className="h-5 w-5" /> Try Again</>}
            </button>
          </div>
        )}
      </div>
      <p className="text-sm text-slate-500">Move with arrow keys. Find keys, open doors, reach the stairs.</p>
    </div>
  );
}

function Stat({ icon: Icon, label, value, color }: { icon: typeof Heart | null; label: string; value: number; color: string }) {
  return (
    <div className="flex items-center gap-1.5">
      {Icon && <Icon className={`h-4 w-4 ${color}`} />}
      <span className="text-xs uppercase tracking-wide text-slate-500">{label}</span>
      <span className={`font-display text-sm font-bold ${color}`}>{value}</span>
    </div>
  );
}
