import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw, Zap, Bomb, Snowflake } from 'lucide-react';
import type { GameProps } from '@/games/Snake';

type Status = 'idle' | 'build' | 'wave' | 'over';
type TurretType = 'laser' | 'splash' | 'slow';

interface Turret {
  id: number;
  type: TurretType;
  row: number;
  col: number;
  cooldown: number;
}

interface Bug {
  id: number;
  pathIdx: number;
  hp: number;
  maxHp: number;
  slow: number;
  x: number;
  y: number;
}

interface Projectile {
  id: number;
  x: number;
  y: number;
  tx: number;
  ty: number;
  targetId: number;
  type: TurretType;
  speed: number;
}

const COLS = 11;
const ROWS = 7;
const CELL = 38;
const W = COLS * CELL;
const H = ROWS * CELL;

const PATH: { row: number; col: number }[] = [
  { row: 0, col: 0 }, { row: 0, col: 1 }, { row: 0, col: 2 }, { row: 0, col: 3 },
  { row: 1, col: 3 }, { row: 2, col: 3 }, { row: 2, col: 4 }, { row: 2, col: 5 },
  { row: 1, col: 5 }, { row: 0, col: 5 }, { row: 0, col: 6 }, { row: 0, col: 7 },
  { row: 0, col: 8 }, { row: 1, col: 8 }, { row: 2, col: 8 }, { row: 3, col: 8 },
  { row: 4, col: 8 }, { row: 4, col: 9 }, { row: 4, col: 10 },
];

const PATH_SET = new Set(PATH.map((p) => `${p.row},${p.col}`));

const TURRET_INFO: Record<
  TurretType,
  { icon: typeof Zap; label: string; cost: number; color: string; range: number; dmg: number; rate: number }
> = {
  laser: { icon: Zap, label: 'Laser', cost: 50, color: '#22d3ee', range: 3, dmg: 8, rate: 400 },
  splash: { icon: Bomb, label: 'Splash', cost: 80, color: '#f97316', range: 2.2, dmg: 15, rate: 700 },
  slow: { icon: Snowflake, label: 'Slow', cost: 60, color: '#a78bfa', range: 2.5, dmg: 3, rate: 500 },
};

function isPath(row: number, col: number) {
  return PATH_SET.has(`${row},${col}`);
}

function cellCenter(row: number, col: number) {
  return { x: col * CELL + CELL / 2, y: row * CELL + CELL / 2 };
}

export default function GridDefense({ onGameOver }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [score, setScore] = useState(0);
  const [credits, setCredits] = useState(150);
  const [wave, setWave] = useState(0);
  const [lives, setLives] = useState(10);
  const [selectedType, setSelectedType] = useState<TurretType>('laser');

  const statusRef = useRef<Status>('idle');
  const scoreRef = useRef(0);
  const creditsRef = useRef(150);
  const livesRef = useRef(10);
  const waveRef = useRef(0);
  const turretsRef = useRef<Turret[]>([]);
  const bugsRef = useRef<Bug[]>([]);
  const projectilesRef = useRef<Projectile[]>([]);
  const idRef = useRef(0);
  const rafRef = useRef(0);
  const lastRef = useRef(0);
  const spawnQueueRef = useRef<{ hp: number; delay: number }[]>([]);
  const spawnTimerRef = useRef(0);
  const hoverRef = useRef<{ row: number; col: number } | null>(null);

  const setS = (s: Status) => { statusRef.current = s; setStatus(s); };

  const start = useCallback(() => {
    turretsRef.current = [];
    bugsRef.current = [];
    projectilesRef.current = [];
    spawnQueueRef.current = [];
    scoreRef.current = 0; setScore(0);
    creditsRef.current = 150; setCredits(150);
    livesRef.current = 10; setLives(10);
    waveRef.current = 0; setWave(0);
    setS('build');
  }, []);

  const beginWave = useCallback(() => {
    if (statusRef.current !== 'build') return;
    const w = waveRef.current + 1;
    waveRef.current = w; setWave(w);
    const count = 5 + w * 2;
    const hp = 20 + w * 8;
    const queue: { hp: number; delay: number }[] = [];
    for (let i = 0; i < count; i++) queue.push({ hp, delay: 700 - Math.min(400, w * 30) });
    spawnQueueRef.current = queue;
    spawnTimerRef.current = 0;
    setS('wave');
  }, []);

  const draw = useCallback(() => {
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#020617';
    ctx.fillRect(0, 0, W, H);
    // grid
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        if (isPath(r, c)) {
          ctx.fillStyle = 'rgba(167,139,250,0.08)';
          ctx.fillRect(c * CELL, r * CELL, CELL, CELL);
        } else {
          ctx.strokeStyle = 'rgba(148,163,184,0.05)';
          ctx.lineWidth = 1;
          ctx.strokeRect(c * CELL, r * CELL, CELL, CELL);
        }
      }
    }
    // path line
    ctx.strokeStyle = 'rgba(167,139,250,0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    PATH.forEach((p, i) => {
      const { x, y } = cellCenter(p.row, p.col);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    });
    ctx.stroke();
    // exit marker
    const last = PATH[PATH.length - 1];
    const lc = cellCenter(last.row, last.col);
    ctx.fillStyle = '#ef4444';
    ctx.fillRect(lc.x - 6, lc.y - 6, 12, 12);

    // hover preview
    const h = hoverRef.current;
    if (h && statusRef.current === 'build' && !isPath(h.row, h.col)) {
      const occupied = turretsRef.current.some((t) => t.row === h.row && t.col === h.col);
      const info = TURRET_INFO[selectedType];
      ctx.fillStyle = occupied ? 'rgba(239,68,68,0.2)' : `${info.color}33`;
      ctx.fillRect(h.col * CELL, h.row * CELL, CELL, CELL);
      if (!occupied) {
        ctx.strokeStyle = info.color;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(h.col * CELL + CELL / 2, h.row * CELL + CELL / 2, info.range * CELL, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // turrets
    turretsRef.current.forEach((t) => {
      const info = TURRET_INFO[t.type];
      const { x, y } = cellCenter(t.row, t.col);
      ctx.fillStyle = info.color;
      ctx.shadowColor = info.color;
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(x, y, CELL * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#020617';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const sym = t.type === 'laser' ? 'L' : t.type === 'splash' ? 'S' : 'F';
      ctx.fillText(sym, x, y + 1);
    });

    // bugs
    bugsRef.current.forEach((b) => {
      ctx.fillStyle = b.slow > 0 ? '#93c5fd' : '#f87171';
      ctx.shadowColor = '#f87171';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(b.x, b.y, CELL * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
      // hp bar
      const w = CELL * 0.5;
      ctx.fillStyle = '#334155';
      ctx.fillRect(b.x - w / 2, b.y - CELL * 0.4, w, 3);
      ctx.fillStyle = '#22c55e';
      ctx.fillRect(b.x - w / 2, b.y - CELL * 0.4, w * (b.hp / b.maxHp), 3);
    });

    // projectiles
    projectilesRef.current.forEach((p) => {
      ctx.fillStyle = TURRET_INFO[p.type].color;
      ctx.shadowColor = TURRET_INFO[p.type].color;
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    });
  }, [selectedType]);

  const update = useCallback(
    (dt: number) => {
      if (statusRef.current !== 'wave') return;
      // spawn
      if (spawnQueueRef.current.length > 0) {
        spawnTimerRef.current += dt;
        if (spawnTimerRef.current >= spawnQueueRef.current[0].delay) {
          spawnTimerRef.current = 0;
          const spec = spawnQueueRef.current.shift()!;
          const start = cellCenter(PATH[0].row, PATH[0].col);
          bugsRef.current.push({
            id: idRef.current++,
            pathIdx: 0,
            hp: spec.hp,
            maxHp: spec.hp,
            slow: 0,
            x: start.x,
            y: start.y,
          });
        }
      }

      // move bugs
      const speedBase = 0.04;
      bugsRef.current.forEach((b) => {
        if (b.pathIdx >= PATH.length - 1) return;
        const speed = speedBase * (b.slow > 0 ? 0.4 : 1) * dt;
        b.slow = Math.max(0, b.slow - dt);
        const next = cellCenter(PATH[b.pathIdx + 1].row, PATH[b.pathIdx + 1].col);
        const dx = next.x - b.x;
        const dy = next.y - b.y;
        const dist = Math.hypot(dx, dy);
        if (dist < speed) {
          b.x = next.x; b.y = next.y;
          b.pathIdx++;
          if (b.pathIdx >= PATH.length - 1) {
            livesRef.current -= 1;
            setLives(livesRef.current);
          }
        } else {
          b.x += (dx / dist) * speed;
          b.y += (dy / dist) * speed;
        }
      });
      bugsRef.current = bugsRef.current.filter((b) => b.pathIdx < PATH.length - 1);

      // turret fire
      turretsRef.current.forEach((t) => {
        t.cooldown -= dt;
        if (t.cooldown > 0) return;
        const info = TURRET_INFO[t.type];
        const tp = cellCenter(t.row, t.col);
        let target: Bug | null = null;
        let bestIdx = -1;
        for (const b of bugsRef.current) {
          const d = Math.hypot(b.x - tp.x, b.y - tp.y) / CELL;
          if (d <= info.range && b.pathIdx > bestIdx) {
            bestIdx = b.pathIdx;
            target = b;
          }
        }
        if (target) {
          t.cooldown = info.rate;
          projectilesRef.current.push({
            id: idRef.current++,
            x: tp.x, y: tp.y,
            tx: target.x, ty: target.y,
            targetId: target.id,
            type: t.type,
            speed: 0.6,
          });
        }
      });

      // move projectiles + deal damage
      projectilesRef.current.forEach((p) => {
        const target = bugsRef.current.find((b) => b.id === p.targetId);
        if (target) { p.tx = target.x; p.ty = target.y; }
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const dist = Math.hypot(dx, dy);
        const step = p.speed * dt;
        if (dist < step) {
          p.x = p.tx; p.y = p.ty;
          // hit
          if (target) {
            const info = TURRET_INFO[p.type];
            target.hp -= info.dmg;
            if (p.type === 'slow') target.slow = 1500;
            if (p.type === 'splash') {
              bugsRef.current.forEach((b) => {
                if (b.id !== target.id) {
                  const d = Math.hypot(b.x - p.x, b.y - p.y) / CELL;
                  if (d < 1.5) b.hp -= info.dmg * 0.5;
                }
              });
            }
            if (target.hp <= 0) {
              scoreRef.current += 15;
              setScore(scoreRef.current);
              creditsRef.current += 10;
              setCredits(creditsRef.current);
            }
          }
        } else {
          p.x += (dx / dist) * step;
          p.y += (dy / dist) * step;
        }
      });
      projectilesRef.current = projectilesRef.current.filter((p) => {
        const dist = Math.hypot(p.tx - p.x, p.ty - p.y);
        return dist > 2 && bugsRef.current.some((b) => b.id === p.targetId);
      });
      bugsRef.current = bugsRef.current.filter((b) => b.hp > 0);

      // check wave end
      if (spawnQueueRef.current.length === 0 && bugsRef.current.length === 0) {
        creditsRef.current += 30;
        setCredits(creditsRef.current);
        setS('build');
      }
      // check loss
      if (livesRef.current <= 0) {
        setS('over');
        onGameOver(scoreRef.current);
      }
    },
    [onGameOver]
  );

  const loop = useCallback(
    (ts: number) => {
      if (!lastRef.current) lastRef.current = ts;
      const dt = Math.min(50, ts - lastRef.current);
      lastRef.current = ts;
      if (statusRef.current === 'wave') update(dt);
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
      const k = e.key;
      if (k === '1') setSelectedType('laser');
      else if (k === '2') setSelectedType('splash');
      else if (k === '3') setSelectedType('slow');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const placeTurret = (row: number, col: number) => {
    if (statusRef.current !== 'build') return;
    if (isPath(row, col)) return;
    if (turretsRef.current.some((t) => t.row === row && t.col === col)) return;
    const info = TURRET_INFO[selectedType];
    if (creditsRef.current < info.cost) return;
    creditsRef.current -= info.cost;
    setCredits(creditsRef.current);
    turretsRef.current.push({
      id: idRef.current++,
      type: selectedType,
      row, col,
      cooldown: 0,
    });
  };

  const onCanvasMove = (e: React.MouseEvent) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * W;
    const y = ((e.clientY - rect.top) / rect.height) * H;
    hoverRef.current = { col: Math.floor(x / CELL), row: Math.floor(y / CELL) };
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full max-w-[460px] flex-wrap items-center justify-between gap-3">
        <Stat label="Score" value={score} color="text-brand-400" />
        <Stat label="Credits" value={credits} color="text-amber-400" />
        <Stat label="Wave" value={wave} color="text-violet-400" />
        <Stat label="Lives" value={lives} color="text-red-400" />
      </div>

      {status === 'build' && (
        <div className="flex flex-wrap items-center gap-2">
          {(Object.keys(TURRET_INFO) as TurretType[]).map((t) => {
            const info = TURRET_INFO[t];
            const Icon = info.icon;
            const can = credits >= info.cost;
            return (
              <button
                key={t}
                onClick={() => setSelectedType(t)}
                disabled={!can}
                className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold ring-1 transition ${
                  selectedType === t
                    ? 'bg-white/15 text-white ring-white/30'
                    : 'bg-white/5 text-slate-300 ring-white/10 hover:bg-white/10'
                } ${!can ? 'opacity-40' : ''}`}
              >
                <Icon className="h-4 w-4" style={{ color: info.color }} />
                {info.label}
                <span className="text-amber-400">{info.cost}</span>
              </button>
            );
          })}
          <button
            onClick={beginWave}
            className="rounded-lg bg-violet-500 px-4 py-2 text-sm font-bold text-white transition hover:bg-violet-400"
          >
            Start Wave {wave + 1}
          </button>
        </div>
      )}

      <div className="relative w-full max-w-[460px]">
        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="w-full rounded-xl ring-1 ring-white/10"
          onMouseMove={onCanvasMove}
          onMouseLeave={() => (hoverRef.current = null)}
          onClick={(e) => {
            const rect = canvasRef.current!.getBoundingClientRect();
            const x = ((e.clientX - rect.left) / rect.width) * W;
            const y = ((e.clientY - rect.top) / rect.height) * H;
            placeTurret(Math.floor(y / CELL), Math.floor(x / CELL));
          }}
        />
        {status !== 'build' && status !== 'wave' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl bg-slate-950/80 backdrop-blur-sm">
            {status === 'over' && (
              <div className="text-center">
                <p className="font-display text-lg font-bold text-white">Game Over</p>
                <p className="mt-1 text-3xl font-black text-violet-400">{score}</p>
                <p className="text-sm text-slate-400">Survived {wave} waves</p>
              </div>
            )}
            <button
              onClick={start}
              className="flex items-center gap-2 rounded-full bg-violet-500 px-6 py-3 font-bold text-white transition hover:bg-violet-400"
            >
              {status === 'idle' ? <><Play className="h-5 w-5 fill-current" /> Start</> : <><RotateCcw className="h-5 w-5" /> Play Again</>}
            </button>
          </div>
        )}
      </div>
      {status === 'build' && (
        <p className="text-sm text-slate-500">Place turrets on empty cells, then start the wave.</p>
      )}
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="flex flex-col items-center">
      <span className="text-xs uppercase tracking-wide text-slate-500">{label}</span>
      <span className={`font-display text-lg font-bold ${color}`}>{value}</span>
    </div>
  );
}
