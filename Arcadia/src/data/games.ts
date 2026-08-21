export type CategoryId = 'arcade' | 'puzzle' | 'action' | 'memory' | 'strategy';

export interface Game {
  id: string;
  title: string;
  tagline: string;
  description: string;
  category: CategoryId;
  accent: string;
  gradient: string;
  controls: { keys: string; action: string }[];
  scoreLabel: string;
  featured?: boolean;
}

export const CATEGORIES: { id: CategoryId; label: string }[] = [
  { id: 'arcade', label: 'Arcade' },
  { id: 'puzzle', label: 'Puzzle' },
  { id: 'action', label: 'Action' },
  { id: 'memory', label: 'Memory' },
  { id: 'strategy', label: 'Strategy' },
];

export const GAMES: Game[] = [
  {
    id: 'snake',
    title: 'Neon Snake',
    tagline: 'Slither, feast, survive.',
    description:
      'The timeless classic reimagined in glowing neon. Devour orbs to grow longer, but watch your tail — one wrong turn and it is game over. Speed ramps up with every bite.',
    category: 'arcade',
    accent: '#22d3ee',
    gradient: 'from-cyan-500/30 via-slate-900 to-slate-950',
    controls: [
      { keys: 'Arrow Keys / WASD', action: 'Steer the snake' },
      { keys: 'On-screen pad', action: 'Steer on touch devices' },
      { keys: 'Space', action: 'Pause / resume' },
    ],
    scoreLabel: 'points',
    featured: true,
  },
  {
    id: '2048',
    title: '2048 Fusion',
    tagline: 'Merge your way to greatness.',
    description:
      'Slide the tiles and merge matching numbers to climb toward the elusive 2048 tile. A pure test of foresight and planning — every move counts.',
    category: 'puzzle',
    accent: '#f59e0b',
    gradient: 'from-amber-500/30 via-slate-900 to-slate-950',
    controls: [
      { keys: 'Arrow Keys / WASD', action: 'Slide all tiles' },
      { keys: 'Swipe', action: 'Slide on touch devices' },
    ],
    scoreLabel: 'points',
  },
  {
    id: 'memory',
    title: 'Circuit Match',
    tagline: 'A game of pairs and patience.',
    description:
      'Flip the tiles to reveal glowing symbols and match every pair. Fewer moves means a higher score — sharpen your memory and clear the board fast.',
    category: 'memory',
    accent: '#34d399',
    gradient: 'from-emerald-500/30 via-slate-900 to-slate-950',
    controls: [
      { keys: 'Click / Tap', action: 'Flip a tile' },
      { keys: 'Match pairs', action: 'Clear the board' },
    ],
    scoreLabel: 'points',
  },
  {
    id: 'grid-defense',
    title: 'Grid Defense',
    tagline: 'Place turrets. Stop the swarm.',
    description:
      'A single-screen tower defense. Place Laser, Splash, and Slow turrets on the grid to vaporize waves of pixel bugs before they reach your core. Survive every wave to maximize your score.',
    category: 'strategy',
    accent: '#a78bfa',
    gradient: 'from-violet-500/30 via-slate-900 to-slate-950',
    controls: [
      { keys: 'Click cell', action: 'Place selected turret' },
      { keys: '1 / 2 / 3', action: 'Select turret type' },
      { keys: 'Start Wave', action: 'Begin the next wave' },
    ],
    scoreLabel: 'points',
  },
  {
    id: 'galactic-dodge',
    title: 'Galactic Dodge',
    tagline: 'Dodge debris. Grab fuel. Survive.',
    description:
      'An endless side-scroller through hostile space. Pilot your ship past meteor fields and scoop up fuel canisters to keep your engines running. The longer you last, the higher your score.',
    category: 'action',
    accent: '#60a5fa',
    gradient: 'from-blue-500/30 via-slate-900 to-slate-950',
    controls: [
      { keys: 'Arrow Up / Down', action: 'Steer the ship' },
      { keys: 'Mouse / Touch', action: 'Follow pointer vertically' },
    ],
    scoreLabel: 'points',
  },
  {
    id: 'dungeon-escape',
    title: 'Dungeon Escape',
    tagline: 'Find the exit. Mind the dark.',
    description:
      'A turn-based grid crawler with procedurally generated rooms. Collect keys, avoid traps, and manage your dwindling torchlight to find the stairs down. Descend as deep as you dare.',
    category: 'strategy',
    accent: '#fb923c',
    gradient: 'from-orange-500/30 via-slate-900 to-slate-950',
    controls: [
      { keys: 'Arrow Keys / WASD', action: 'Move one tile' },
      { keys: 'Collect keys', action: 'Open locked doors' },
      { keys: 'Reach stairs', action: 'Descend to next floor' },
    ],
    scoreLabel: 'points',
  },
  {
    id: 'gravity-runner',
    title: 'Gravity Runner',
    tagline: 'Flip gravity. Outrun the void.',
    description:
      'A relentless auto-runner. Press space to flip your personal gravity upside-down, soaring to the ceiling or slamming back to the floor to dodge hazards. Reflexes are everything.',
    category: 'action',
    accent: '#f472b6',
    gradient: 'from-pink-500/30 via-slate-900 to-slate-950',
    controls: [
      { keys: 'Space / Click', action: 'Flip gravity' },
      { keys: 'Tap', action: 'Flip on touch devices' },
    ],
    scoreLabel: 'points',
  },
  {
    id: 'match3-alchemy',
    title: 'Match-3 Alchemy',
    tagline: 'Brew potions. Beat the clock.',
    description:
      'A match-3 puzzle with a twist. Match three or more elements to synthesize higher-tier reagents — three Water become Ice, three Fire become Lava. Fill potion orders before the timer runs out.',
    category: 'puzzle',
    accent: '#2dd4bf',
    gradient: 'from-teal-500/30 via-slate-900 to-slate-950',
    controls: [
      { keys: 'Click / Drag', action: 'Swap adjacent elements' },
      { keys: 'Match 3+', action: 'Synthesize reagents' },
    ],
    scoreLabel: 'points',
  },
];

export function getGame(id: string | null): Game | undefined {
  return GAMES.find((g) => g.id === id);
}
