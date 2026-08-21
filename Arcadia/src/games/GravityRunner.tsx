import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import type { GameProps } from '@/games/Snake';

type Status = 'idle' | 'playing' | 'over';

const W = 460;
const H = 300;
const PLAYER_W = 26;
const PLAYER_H = 26;
const FLOOR_H = 16;
const CEIL_H = 16;
const PLAY_H = H - FLOOR_H - CEIL_H;
const GRAVITY = 1800;

interface Obstacle { id: number; x: number; gapY: number; gapH: number; passed: boolean }

export default function GravityRunner({ onGameOver }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [score, setScore] = useState(0);

  const statusRef = useRef<Status>('idle');
  const scoreRef = useRef(0);
  const yRef = useRef(CEIL_H + PLAY_H / 2);
  const vyRef = useRef(0);
  const gravDirRef = useRef(1); // 1 = gravity pulls down, -1 = up
  const obstaclesRef = useRef<Obstacle[]>([]);
  const idRef = useRef(0);
  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const elapsedRef = useRef(0);
  const spawnAccRef = useRef(0);
  const speedRef = useRef(200);

  const setS = (s: Status) => { statusRef.current = s; setStatus(s); };

  const start = useCallback(() => {
    yRef.current = CEIL_H + PLAY_H / 2;
    vyRef.current = 0;
    gravDirRef.current = 1;
    obstaclesRef.current = [];
    scoreRef.current = 0; setScore(0);
    elapsedRef.current = 0;
    spawnAccRef.current = 0;
    speedRef.current = 200;
    setS('playing');
  }, []);

  const flip = useCallback(() => {
    if (statusRef.current !== 'playing') return;
    gravDirRef.current *= -1;
    vyRef.current = 0;
  }, []);

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, W, H);
    // floor + ceiling
    ctx.fillStyle = '#f472b6';
    ctx.shadowColor = '#f472b6';
    ctx.shadowBlur = 8;
    ctx.fillRect(0, H - FLOOR_H, W, FLOOR_H);
    ctx.fillRect(0, 0, W, CEIL_H);
    ctx.shadowBlur = 0;

    // obstacles
    obstaclesRef.current.forEach((o) => {
      ctx.fillStyle = '#64748b';
      // top pillar
      ctx.fillRect(o.x, CEIL_H, 20, o.gapY - CEIL_H);
      // bottom pillar
      ctx.fillRect(o.x, o.gapY + o.gapH, 20, H - FLOOR_H - (o.gapY + o.gapH));
    });

    // player
    const py = yRef.current;
    ctx.fillStyle = '#f472b6';
    ctx.shadowColor = '#f472b6';
    ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.roundRect(50, py - PLAYER_H / 2, PLAYER_W, PLAYER_H, 5);
    ctx.fill();
    ctx.shadowBlur = 0;
    // direction indicator
    ctx.fillStyle = '#020617';
    ctx.beginPath();
    ctx.arc(50 + PLAYER_W * 0.6, py, 3, 0, Math.PI * 2);
    ctx.fill();
  }, []);

  const update = useCallback(
    (dt: number) => {
      if (statusRef.current !== 'playing') return;
      const dts = dt / 1000;
      elapsedRef.current += dt;
      speedRef.current = 200 + Math.min(180, elapsedRef.current / 30);

      // gravity
      vyRef.current += GRAVITY * gravDirRef.current * dts;
      yRef.current += vyRef.current * dts;

      // bounds: hitting floor or ceiling kills
      const minY = CEIL_H + PLAYER_H / 2;
      const maxY = H - FLOOR_H - PLAYER_H / 2;
      if (yRef.current < minY || yRef.current > maxY) {
        setS('over');
        onGameOver(scoreRef.current);
        return;
      }

      // spawn
      spawnAccRef.current += dt;
      const spawnInterval = Math.max(1100, 1800 - elapsedRef.current / 15);
      if (spawnAccRef.current >= spawnInterval) {
        spawnAccRef.current = 0;
        const gapH = Math.max(90, 140 - elapsedRef.current / 200);
        const gapY = CEIL_H + 20 + Math.random() * (PLAY_H - gapH - 40);
        obstaclesRef.current.push({
          id: idRef.current++,
          x: W + 20,
          gapY,
          gapH,
          passed: false,
        });
      }

      // move obstacles
      obstaclesRef.current.forEach((o) => {
        o.x -= speedRef.current * dts;
        if (!o.passed && o.x + 20 < 50) {
          o.passed = true;
          scoreRef.current += 10;
          setScore(scoreRef.current);
        }
      });

      // collision
      const px = 50;
      const pRight = px + PLAYER_W;
      for (const o of obstaclesRef.current) {
        if (pRight > o.x && px < o.x + 20) {
          const top = o.gapY;
          const bottom = o.gapY + o.gapH;
          if (yRef.current - PLAYER_H / 2 < top || yRef.current + PLAYER_H / 2 > bottom) {
            setS('over');
            onGameOver(scoreRef.current);
            return;
          }
        }
      }
      obstaclesRef.current = obstaclesRef.current.filter((o) => o.x > -30);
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
    rafRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafRef.current);
  }, [loop]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.code === 'Space') {
        e.preventDefault();
        flip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [flip]);

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full max-w-[480px] items-center justify-between">
        <span className="font-display text-sm text-slate-400">
          SCORE <span className="text-pink-400">{score}</span>
        </span>
      </div>
      <div className="relative w-full max-w-[480px]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full rounded-xl ring-1 ring-white/10 touch-none"
          onClick={flip}
          onPointerDown={flip}
        />
        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl bg-slate-950/80 backdrop-blur-sm">
            {status === 'over' && (
              <div className="text-center">
                <p className="font-display text-lg font-bold text-white">Game Over</p>
                <p className="mt-1 text-3xl font-black text-pink-400">{score}</p>
              </div>
            )}
            <button
              onClick={start}
              className="flex items-center gap-2 rounded-full bg-pink-500 px-6 py-3 font-bold text-white transition hover:bg-pink-400"
            >
              {status === 'idle' ? <><Play className="h-5 w-5 fill-current" /> Start Game</> : <><RotateCcw className="h-5 w-5" /> Play Again</>}
            </button>
          </div>
        )}
      </div>
      <p className="text-sm text-slate-500">Press space, click, or tap to flip gravity. Avoid the pillars.</p>
    </div>
  );
}
