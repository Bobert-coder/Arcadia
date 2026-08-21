import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Pause } from 'lucide-react';
import {
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';

export interface GameProps {
  onGameOver: (score: number) => void;
}

const GRID = 20;
const CELL = 22;
const SIZE = GRID * CELL;

type Point = { x: number; y: number };
type Dir = 'up' | 'down' | 'left' | 'right';
type Status = 'idle' | 'playing' | 'paused' | 'over';

const DIRS: Record<Dir, Point> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
const OPPOSITE: Record<Dir, Dir> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

function randomFood(snake: Point[]): Point {
  let p: Point;
  do {
    p = { x: Math.floor(Math.random() * GRID), y: Math.floor(Math.random() * GRID) };
  } while (snake.some((s) => s.x === p.x && s.y === p.y));
  return p;
}

export default function Snake({ onGameOver }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [score, setScore] = useState(0);

  const snakeRef = useRef<Point[]>([]);
  const dirRef = useRef<Dir>('right');
  const nextDirRef = useRef<Dir>('right');
  const foodRef = useRef<Point>({ x: 10, y: 10 });
  const scoreRef = useRef(0);
  const accRef = useRef(0);
  const lastRef = useRef(0);
  const rafRef = useRef(0);
  const statusRef = useRef<Status>('idle');

  const setStatusSync = (s: Status) => {
    statusRef.current = s;
    setStatus(s);
  };

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, SIZE, SIZE);
    ctx.strokeStyle = 'rgba(148,163,184,0.06)';
    ctx.lineWidth = 1;
    for (let i = 1; i < GRID; i++) {
      ctx.beginPath();
      ctx.moveTo(i * CELL, 0);
      ctx.lineTo(i * CELL, SIZE);
      ctx.moveTo(0, i * CELL);
      ctx.lineTo(SIZE, i * CELL);
      ctx.stroke();
    }
    const food = foodRef.current;
    ctx.fillStyle = '#ffffff';
    ctx.shadowColor = '#22d3ee';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(food.x * CELL + CELL / 2, food.y * CELL + CELL / 2, CELL / 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    snakeRef.current.forEach((seg, i) => {
      const head = i === 0;
      ctx.fillStyle = head ? '#67e8f9' : '#22d3ee';
      ctx.shadowColor = '#22d3ee';
      ctx.shadowBlur = head ? 18 : 8;
      const pad = head ? 1 : 3;
      const r = 5;
      const x = seg.x * CELL + pad;
      const y = seg.y * CELL + pad;
      const w = CELL - pad * 2;
      ctx.beginPath();
      ctx.roundRect(x, y, w, w, r);
      ctx.fill();
    });
    ctx.shadowBlur = 0;
  }, []);

  const step = useCallback(() => {
    const dir = nextDirRef.current;
    dirRef.current = dir;
    const delta = DIRS[dir];
    const snake = snakeRef.current;
    const head = { x: snake[0].x + delta.x, y: snake[0].y + delta.y };

    if (
      head.x < 0 ||
      head.y < 0 ||
      head.x >= GRID ||
      head.y >= GRID ||
      snake.some((s) => s.x === head.x && s.y === head.y)
    ) {
      cancelAnimationFrame(rafRef.current);
      setStatusSync('over');
      onGameOver(scoreRef.current);
      return;
    }

    const newSnake = [head, ...snake];
    if (head.x === foodRef.current.x && head.y === foodRef.current.y) {
      scoreRef.current += 10;
      setScore(scoreRef.current);
      foodRef.current = randomFood(newSnake);
    } else {
      newSnake.pop();
    }
    snakeRef.current = newSnake;
    draw();
  }, [draw, onGameOver]);

  const loop = useCallback(
    (ts: number) => {
      if (statusRef.current !== 'playing') return;
      const speed = Math.max(70, 150 - Math.floor(scoreRef.current / 50) * 12);
      if (!lastRef.current) lastRef.current = ts;
      accRef.current += ts - lastRef.current;
      lastRef.current = ts;
      while (accRef.current >= speed) {
        accRef.current -= speed;
        step();
        if (statusRef.current !== 'playing') return;
      }
      rafRef.current = requestAnimationFrame(loop);
    },
    [step]
  );

  const start = useCallback(() => {
    const mid = Math.floor(GRID / 2);
    snakeRef.current = [
      { x: mid, y: mid },
      { x: mid - 1, y: mid },
      { x: mid - 2, y: mid },
    ];
    dirRef.current = 'right';
    nextDirRef.current = 'right';
    foodRef.current = randomFood(snakeRef.current);
    scoreRef.current = 0;
    accRef.current = 0;
    lastRef.current = 0;
    setScore(0);
    setStatusSync('playing');
    draw();
    rafRef.current = requestAnimationFrame(loop);
  }, [draw, loop]);

  const turn = useCallback((dir: Dir) => {
    if (statusRef.current !== 'playing') return;
    if (dirRef.current === OPPOSITE[dir]) return;
    nextDirRef.current = dir;
  }, []);

  const togglePause = useCallback(() => {
    if (statusRef.current === 'playing') {
      setStatusSync('paused');
      cancelAnimationFrame(rafRef.current);
    } else if (statusRef.current === 'paused') {
      setStatusSync('playing');
      lastRef.current = 0;
      rafRef.current = requestAnimationFrame(loop);
    }
  }, [loop]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'w', 'arrowdown', 's', 'arrowleft', 'a', 'arrowright', 'd', ' '].includes(k)) {
        e.preventDefault();
      }
      if (k === 'arrowup' || k === 'w') turn('up');
      else if (k === 'arrowdown' || k === 's') turn('down');
      else if (k === 'arrowleft' || k === 'a') turn('left');
      else if (k === 'arrowright' || k === 'd') turn('right');
      else if (k === ' ') togglePause();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [turn, togglePause]);

  useEffect(() => {
    draw();
    return () => cancelAnimationFrame(rafRef.current);
  }, [draw]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full items-center justify-between">
        <span className="font-display text-sm text-slate-400">
          SCORE <span className="text-brand-400">{score}</span>
        </span>
        {status === 'playing' && (
          <button
            onClick={togglePause}
            className="flex items-center gap-1.5 rounded-lg bg-white/5 px-3 py-1.5 text-sm text-slate-300 hover:bg-white/10"
          >
            <Pause className="h-4 w-4" /> Pause
          </button>
        )}
      </div>

      <div className="relative w-full max-w-[440px]">
        <canvas
          ref={canvasRef}
          width={SIZE}
          height={SIZE}
          className="w-full rounded-xl ring-1 ring-white/10"
        />
        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl bg-slate-950/80 backdrop-blur-sm">
            {status === 'over' && (
              <div className="text-center">
                <p className="font-display text-lg font-bold text-white">Game Over</p>
                <p className="mt-1 text-3xl font-black text-brand-400">{score}</p>
              </div>
            )}
            {status === 'paused' && (
              <p className="font-display text-lg font-bold text-white">Paused</p>
            )}
            <button
              onClick={status === 'paused' ? togglePause : start}
              className="flex items-center gap-2 rounded-full bg-brand-500 px-6 py-3 font-bold text-slate-950 transition hover:bg-brand-400"
            >
              {status === 'idle' && <><Play className="h-5 w-5 fill-current" /> Start Game</>}
              {status === 'over' && <><RotateCcw className="h-5 w-5" /> Play Again</>}
              {status === 'paused' && <><Play className="h-5 w-5 fill-current" /> Resume</>}
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 sm:hidden">
        <span />
        <PadButton onClick={() => turn('up')}><ArrowUp className="h-5 w-5" /></PadButton>
        <span />
        <PadButton onClick={() => turn('left')}><ArrowLeft className="h-5 w-5" /></PadButton>
        <PadButton onClick={() => turn('down')}><ArrowDown className="h-5 w-5" /></PadButton>
        <PadButton onClick={() => turn('right')}><ArrowRight className="h-5 w-5" /></PadButton>
      </div>
    </div>
  );
}

function PadButton({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="flex h-14 w-14 items-center justify-center rounded-xl bg-white/5 text-slate-200 ring-1 ring-white/10 active:bg-brand-500/30"
    >
      {children}
    </button>
  );
}
