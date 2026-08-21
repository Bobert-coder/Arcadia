import { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import type { GameProps } from '@/games/Snake';

type Board = number[];
type Dir = 'up' | 'down' | 'left' | 'right';
type Status = 'idle' | 'playing' | 'over';

const TILE_COLORS: Record<number, string> = {
  2: 'bg-slate-700 text-slate-100',
  4: 'bg-slate-600 text-slate-100',
  8: 'bg-amber-600 text-white',
  16: 'bg-amber-500 text-white',
  32: 'bg-orange-500 text-white',
  64: 'bg-orange-600 text-white',
  128: 'bg-yellow-500 text-slate-900',
  256: 'bg-yellow-400 text-slate-900',
  512: 'bg-lime-400 text-slate-900',
  1024: 'bg-emerald-400 text-slate-900',
  2048: 'bg-cyan-400 text-slate-900',
};

function emptyBoard(): Board {
  return Array(16).fill(0);
}

function spawn(board: Board): Board {
  const empty = board.map((v, i) => (v === 0 ? i : -1)).filter((i) => i >= 0);
  if (empty.length === 0) return board;
  const i = empty[Math.floor(Math.random() * empty.length)];
  const next = [...board];
  next[i] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function slideRow(row: number[]): { row: number[]; gained: number } {
  const filtered = row.filter((v) => v !== 0);
  const merged: number[] = [];
  let gained = 0;
  for (let i = 0; i < filtered.length; i++) {
    if (filtered[i] === filtered[i + 1]) {
      const val = filtered[i] * 2;
      merged.push(val);
      gained += val;
      i++;
    } else {
      merged.push(filtered[i]);
    }
  }
  while (merged.length < 4) merged.push(0);
  return { row: merged, gained };
}

function getRows(board: Board, dir: Dir): number[][] {
  const rows: number[][] = [];
  for (let i = 0; i < 4; i++) {
    const row: number[] = [];
    for (let j = 0; j < 4; j++) {
      if (dir === 'left') row.push(board[i * 4 + j]);
      else if (dir === 'right') row.push(board[i * 4 + (3 - j)]);
      else if (dir === 'up') row.push(board[j * 4 + i]);
      else row.push(board[(3 - j) * 4 + i]);
    }
    rows.push(row);
  }
  return rows;
}

function setRows(rows: number[][], dir: Dir): Board {
  const board = emptyBoard();
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      const v = rows[i][j];
      if (dir === 'left') board[i * 4 + j] = v;
      else if (dir === 'right') board[i * 4 + (3 - j)] = v;
      else if (dir === 'up') board[j * 4 + i] = v;
      else board[(3 - j) * 4 + i] = v;
    }
  }
  return board;
}

function move(board: Board, dir: Dir): { board: Board; gained: number; moved: boolean } {
  const rows = getRows(board, dir);
  let gained = 0;
  const newRows = rows.map((r) => {
    const res = slideRow(r);
    gained += res.gained;
    return res.row;
  });
  const newBoard = setRows(newRows, dir);
  const moved = newBoard.some((v, i) => v !== board[i]);
  return { board: newBoard, gained, moved };
}

function hasMoves(board: Board): boolean {
  if (board.some((v) => v === 0)) return true;
  return (['up', 'down', 'left', 'right'] as Dir[]).some((d) => move(board, d).moved);
}

export default function Game2048({ onGameOver }: GameProps) {
  const [board, setBoard] = useState<Board>(emptyBoard);
  const [score, setScore] = useState(0);
  const [status, setStatus] = useState<Status>('idle');
  const statusRef = useRef<Status>('idle');
  const boardRef = useRef<Board>(board);
  const scoreRef = useRef(0);
  const touchRef = useRef<{ x: number; y: number } | null>(null);

  const start = useCallback(() => {
    const b = spawn(spawn(emptyBoard()));
    boardRef.current = b;
    scoreRef.current = 0;
    setBoard(b);
    setScore(0);
    statusRef.current = 'playing';
    setStatus('playing');
  }, []);

  const doMove = useCallback(
    (dir: Dir) => {
      if (statusRef.current !== 'playing') return;
      const { board: moved, gained, moved: didMove } = move(boardRef.current, dir);
      if (!didMove) return;
      const next = spawn(moved);
      boardRef.current = next;
      setBoard(next);
      if (gained) {
        scoreRef.current += gained;
        setScore(scoreRef.current);
      }
      if (!hasMoves(next)) {
        statusRef.current = 'over';
        setStatus('over');
        onGameOver(scoreRef.current);
      }
    },
    [onGameOver]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      const map: Record<string, Dir> = {
        arrowup: 'up', w: 'up',
        arrowdown: 'down', s: 'down',
        arrowleft: 'left', a: 'left',
        arrowright: 'right', d: 'right',
      };
      if (map[k]) {
        e.preventDefault();
        doMove(map[k]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [doMove]);

  const onTouchStart = (e: React.TouchEvent) => {
    const t = e.touches[0];
    touchRef.current = { x: t.clientX, y: t.clientY };
  };
  const onTouchEnd = (e: React.TouchEvent) => {
    const start = touchRef.current;
    if (!start) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    if (Math.abs(dx) > Math.abs(dy)) doMove(dx > 0 ? 'right' : 'left');
    else doMove(dy > 0 ? 'down' : 'up');
    touchRef.current = null;
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex w-full items-center justify-between">
        <span className="font-display text-sm text-slate-400">
          SCORE <span className="text-amber-400">{score}</span>
        </span>
      </div>

      <div className="relative w-full max-w-[440px]">
        <div
          className="grid grid-cols-4 gap-2.5 rounded-xl bg-slate-900/80 p-2.5 ring-1 ring-white/10 touch-none select-none"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {board.map((v, i) => (
            <div
              key={i}
              className={`flex aspect-square items-center justify-center rounded-lg font-display font-bold transition-all duration-100 ${
                v === 0
                  ? 'bg-white/5'
                  : `${TILE_COLORS[v] ?? 'bg-cyan-500 text-slate-900'} animate-pop-in shadow-lg`
              } ${v >= 1000 ? 'text-lg' : 'text-2xl'}`}
            >
              {v !== 0 && v}
            </div>
          ))}
        </div>

        {status !== 'playing' && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 rounded-xl bg-slate-950/80 backdrop-blur-sm">
            {status === 'over' && (
              <div className="text-center">
                <p className="font-display text-lg font-bold text-white">Game Over</p>
                <p className="mt-1 text-3xl font-black text-amber-400">{score}</p>
              </div>
            )}
            <button
              onClick={start}
              className="flex items-center gap-2 rounded-full bg-amber-500 px-6 py-3 font-bold text-slate-950 transition hover:bg-amber-400"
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
      <p className="text-sm text-slate-500">Use arrow keys or swipe to merge tiles.</p>
    </div>
  );
}
