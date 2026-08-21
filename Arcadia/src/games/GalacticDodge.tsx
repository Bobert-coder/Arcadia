import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import type { GameProps } from '@/games/Snake';

type Status = 'idle' | 'playing' | 'over';

const W = 440;
const H = 320;
const SHIP_W = 36;
const SHIP_H = 22;

interface Obstacle { id: number; x: number; y: number; r: number; kind: 'rock' | 'fuel'; vy: number; counted: boolean }
interface Star { x: number; y: number; z: number }

export default function GalacticDodge({ onGameOver }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [score, setScore] = useState(0);

  const statusRef = useRef<Status>('idle');
  const scoreRef = useRef(0);
  const shipYRef = useRef(H / 2);
  const targetYRef = useRef(H / 2);
  const obstaclesRef = useRef<Obstacle[]>([]);
  const starsRef = useRef<Star[]>([]);
  const idRef = useRef(0);
  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const spawnAccRef = useRef(0);
  const elapsedRef = useRef(0);
  const keysRef = useRef<Set<string>>(new Set());
  const speedRef = useRef(120);

  const initStars = () => {
    starsRef.current = Array.from({ length: 50 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      z: Math.random() * 2 + 0.3,
    }));
  };

  const setS = (s: Status) => { statusRef.current = s; setStatus(s); };

  const start = useCallback(() => {
    shipYRef.current = H / 2;
    targetYRef.current = H / 2;
    obstaclesRef.current = [];
    scoreRef.current = 0; setScore(0);
    elapsedRef.current = 0;
    spawnAccRef.current = 0;
    speedRef.current = 120;
    initStars();
    setS('playing');
  }, []);

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, W, H);
    // stars
    starsRef.current.forEach((s) => {
      ctx.fillStyle = `rgba(255,255,255,${s.z / 3})`;
      ctx.fillRect(s.x, s.y, s.z, s.z);
    });
    // obstacles
    obstaclesRef.current.forEach((o) => {
      if (o.kind === 'fuel') {
        ctx.fillStyle = '#fbbf24';
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 10;
        ctx.fillRect(o.x - 6, o.y - 8, 12, 16);
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = '#78716c';
        ctx.beginPath();
        ctx.arc(o.x, o.y, o.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#a8a29e';
        ctx.beginPath();
        ctx.arc(o.x - o.r * 0.3, o.y - o.r * 0.3, o.r * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    });
    // ship
    const sy = shipYRef.current;
    ctx.fillStyle = '#60a5fa';
    ctx.shadowColor = '#60a5fa';
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(20, sy);
    ctx.lineTo(20 + SHIP_W, sy - SHIP_H / 2);
    ctx.lineTo(20 + SHIP_W, sy + SHIP_H / 2);
    ctx.closePath();
    ctx.fill();
    // engine flame
    ctx.fillStyle = '#fb923c';
    ctx.shadowColor = '#fb923c';
    ctx.beginPath();
    ctx.moveTo(20, sy - 5);
    ctx.lineTo(20 - 8 - Math.random() * 6, sy);
    ctx.lineTo(20, sy + 5);
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
  }, []);

  const update = useCallback(
    (dt: number) => {
      if (statusRef.current !== 'playing') return;
      const dts = dt / 1000;
      elapsedRef.current += dt;
      speedRef.current = 120 + Math.min(200, elapsedRef.current / 200);

      // keyboard control
      const ks = keysRef.current;
      if (ks.has('arrowup') || ks.has('w')) targetYRef.current -= 200 * dts;
      if (ks.has('arrowdown') || ks.has('s')) targetYRef.current += 200 * dts;
      targetYRef.current = Math.max(SHIP_H / 2, Math.min(H - SHIP_H / 2, targetYRef.current));
      // ease ship toward target
      shipYRef.current += (targetYRef.current - shipYRef.current) * Math.min(1, dts * 8);

      // stars
      starsRef.current.forEach((s) => {
        s.x -= s.z * speedRef.current * dts * 0.4;
        if (s.x < 0) { s.x = W; s.y = Math.random() * H; }
      });

      // spawn
      spawnAccRef.current += dt;
      const spawnInterval = Math.max(500, 1100 - elapsedRef.current / 20);
      if (spawnAccRef.current >= spawnInterval) {
        spawnAccRef.current = 0;
        const isFuel = Math.random() < 0.2;
        obstaclesRef.current.push({
          id: idRef.current++,
          x: W + 20,
          y: 20 + Math.random() * (H - 40),
          r: isFuel ? 10 : 14 + Math.random() * 14,
          kind: isFuel ? 'fuel' : 'rock',
          vy: (Math.random() - 0.5) * 40,
          counted: false,
        });
      }

      // move obstacles
      obstaclesRef.current.forEach((o) => {
        o.x -= speedRef.current * dts;
        o.y += o.vy * dts;
        if (o.y < o.r || o.y > H - o.r) o.vy *= -1;
      });

      // collision + scoring
      const shipX = 20 + SHIP_W * 0.6;
      const shipR = 14;
      obstaclesRef.current.forEach((o) => {
        const d = Math.hypot(o.x - shipX, o.y - shipYRef.current);
        if (d < o.r + shipR) {
          if (o.kind === 'fuel') {
            if (!o.counted) {
              o.counted = true;
              scoreRef.current += 25;
              setScore(scoreRef.current);
              o.x = -100;
            }
          } else {
            setS('over');
            onGameOver(scoreRef.current);
          }
        }
        if (!o.counted && o.x < shipX - 30) {
          o.counted = true;
          scoreRef.current += 5;
          setScore(scoreRef.current);
        }
      });
      obstaclesRef.current = obstaclesRef.current.filter((o) => o.x > -40);
    },
    [onGameOver]
  );

  const loop = useCallback(
    (ts: number) => {
      if (!lastRef.current) lastRef.current = ts;
      const dt = Math.min(50, ts - lastRef.current);
      lastRef.current = ts;
      if (statusRef.current === 'playing') update(dt);
      draw();
      rafRef.current = requestAnimationFrame(loop);
    },
    [update, draw]
  );

  useEffect(() => {
    initStars();
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [loop]);

  useEffect(() => {
    const onDown = (e: KeyboardEvent) => {
      keysRef.current.add(e.key.toLowerCase());
      if (['arrowup', 'arrowdown'].includes(e.key.toLowerCase())) e.preventDefault();
    };
    const onUp = (e: KeyboardEvent) => keysRef.current.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    return () => {
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
    };
  }, []);

  const onPointer = (e: React.PointerEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    targetYRef.current = ((e.clientY - rect.top) / rect.height) * H;
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full max-w-[460px] items-center justify-between">
        <span className="font-display text-sm text-slate-400">
          SCORE <span className="text-blue-400">{score}</span>
        </span>
      </div>
      <div className="relative w-full max-w-[460px]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full rounded-xl ring-1 ring-white/10 touch-none"
          onPointerMove={onPointer}
          onPointerDown={onPointer}
        />
        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl bg-slate-950/80 backdrop-blur-sm">
            {status === 'over' && (
              <div className="text-center">
                <p className="font-display text-lg font-bold text-white">Game Over</p>
                <p className="mt-1 text-3xl font-black text-blue-400">{score}</p>
              </div>
            )}
            <button
              onClick={start}
              className="flex items-center gap-2 rounded-full bg-blue-500 px-6 py-3 font-bold text-white transition hover:bg-blue-400"
            >
              {status === 'idle' ? <><Play className="h-5 w-5 fill-current" /> Start Game</> : <><RotateCcw className="h-5 w-5" /> Play Again</>}
            </button>
          </div>
        )}
      </div>
      <p className="text-sm text-slate-500">Move with arrow keys, or move your pointer over the field.</p>
    </div>
  );
}
