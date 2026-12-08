// Generates a deterministic, internally consistent sample season.
// Scores and possession per match are fixed; all other values come from a seeded generator,
// and every team figure is derived from the per-player records so totals always add up.

import type {
  Match,
  PitchPoint,
  Player,
  PlayerMatchStats,
  Position,
  Season,
  SpeedZones,
  TeamMatchStats,
  TeamShape,
} from './types';
import { round, sumZones } from './stats';

// ---------- seeded randomness ----------
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rand = mulberry32(20262027);
const between = (a: number, b: number) => a + rand() * (b - a);
const jitter = (v: number, pct: number) => v * (1 + between(-pct, pct));
const gauss = () => {
  const u = 1 - rand();
  const v = rand();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

// ---------- squad ----------
const squad: Player[] = (
  [
    [1, 'GK'], [2, 'RB'], [3, 'LB'], [4, 'CB'], [5, 'CB'], [6, 'DM'], [7, 'RW'], [8, 'CM'],
    [9, 'ST'], [10, 'AM'], [11, 'LW'], [12, 'GK'], [14, 'CM'], [15, 'CB'], [17, 'ST'], [19, 'RW'],
  ] as [number, Position][]
).map(([number, position]) => ({ id: `p${number}`, number, name: `Player ${number}`, position }));

/** Base average position for each starting slot (by shirt number). */
const basePositions: Record<number, PitchPoint> = {
  1: { x: 5.5, y: 34 },
  2: { x: 44, y: 57 },
  4: { x: 39, y: 42 },
  5: { x: 39, y: 26 },
  3: { x: 44, y: 11 },
  6: { x: 50, y: 34 },
  8: { x: 58, y: 23 },
  10: { x: 66, y: 39 },
  7: { x: 72, y: 58 },
  11: { x: 72, y: 10 },
  9: { x: 78, y: 33 },
};
const starters = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];

interface RoleProfile {
  distance: number; // km per 90
  walk: number;
  run: number;
  hi: number;
  sprint: number; // shares of distance
  topSpeed: number;
  possessions: number; // per 90
  secsPerPossession: number;
  spread: [number, number]; // heatmap sd in x / y (m)
}
const profiles: Record<Position, RoleProfile> = {
  GK: { distance: 5.4, walk: 0.62, run: 0.02, hi: 0.004, sprint: 0, topSpeed: 24, possessions: 31, secsPerPossession: 1.5, spread: [3, 6] },
  CB: { distance: 9.2, walk: 0.33, run: 0.11, hi: 0.052, sprint: 0.015, topSpeed: 30, possessions: 50, secsPerPossession: 1.15, spread: [8, 6] },
  RB: { distance: 10.3, walk: 0.27, run: 0.13, hi: 0.094, sprint: 0.029, topSpeed: 32.8, possessions: 42, secsPerPossession: 0.95, spread: [12, 6] },
  LB: { distance: 10.2, walk: 0.27, run: 0.13, hi: 0.093, sprint: 0.028, topSpeed: 32.6, possessions: 43, secsPerPossession: 0.95, spread: [12, 6] },
  DM: { distance: 11.6, walk: 0.22, run: 0.15, hi: 0.06, sprint: 0.015, topSpeed: 30.6, possessions: 62, secsPerPossession: 1.1, spread: [9, 9] },
  CM: { distance: 11.6, walk: 0.22, run: 0.16, hi: 0.095, sprint: 0.023, topSpeed: 31.4, possessions: 50, secsPerPossession: 1.05, spread: [11, 10] },
  AM: { distance: 11.2, walk: 0.25, run: 0.17, hi: 0.137, sprint: 0.039, topSpeed: 31.6, possessions: 47, secsPerPossession: 1.15, spread: [11, 11] },
  RW: { distance: 10.4, walk: 0.27, run: 0.14, hi: 0.104, sprint: 0.034, topSpeed: 33.2, possessions: 34, secsPerPossession: 1.15, spread: [13, 7] },
  LW: { distance: 10.5, walk: 0.27, run: 0.14, hi: 0.108, sprint: 0.036, topSpeed: 33.4, possessions: 37, secsPerPossession: 1.2, spread: [13, 7] },
  ST: { distance: 10.6, walk: 0.3, run: 0.13, hi: 0.098, sprint: 0.028, topSpeed: 32.6, possessions: 26, secsPerPossession: 0.9, spread: [10, 9] },
};

// ---------- fixtures (scores entered manually) ----------
const fixtures = [
  { opponent: 'Opponent A', date: '2026-08-15', venue: 'Home', score: [1, 1], possession: 54 },
  { opponent: 'Opponent B', date: '2026-08-22', venue: 'Away', score: [2, 2], possession: 52 },
  { opponent: 'Opponent C', date: '2026-08-29', venue: 'Home', score: [0, 2], possession: 44 },
  { opponent: 'Opponent D', date: '2026-09-12', venue: 'Away', score: [3, 0], possession: 61 },
  { opponent: 'Opponent E', date: '2026-09-19', venue: 'Home', score: [3, 0], possession: 55 },
  { opponent: 'Opponent F', date: '2026-09-26', venue: 'Away', score: [2, 1], possession: 58 },
] as const;

/** Substitutions per matchday: [player off, minute, player on]. */
const substitutions: [number, number, number][][] = [
  [[9, 70, 17], [7, 80, 19]],
  [[11, 75, 19]],
  [[10, 72, 14], [9, 65, 17]],
  [[8, 82, 14], [7, 70, 19]],
  [[9, 76, 17]],
  [[10, 85, 14], [9, 78, 17]],
];

// ---------- generation ----------
function playerMatch(player: Player, slot: number, minutes: number, possession: number): PlayerMatchStats {
  const prof = profiles[player.position];
  const scale = (minutes / 90) * jitter(1, 0.04);
  const distance = prof.distance * scale;
  const hi = distance * jitter(prof.hi, 0.12);
  const sprinting = distance * jitter(prof.sprint, 0.15);
  const running = distance * jitter(prof.run, 0.08);
  const walking = distance * jitter(prof.walk, 0.06);
  const zones: SpeedZones = {
    walking: round(walking, 3),
    jogging: round(distance - walking - running - hi - sprinting, 3),
    running: round(running, 3),
    highIntensity: round(hi, 3),
    sprinting: round(sprinting, 3),
  };
  const possessions = Math.round(prof.possessions * (minutes / 90) * jitter(1, 0.15) * (0.75 + possession / 200));
  const base = basePositions[slot];
  const shift = (possession - 50) * 0.18;
  const averagePosition = {
    x: round(clamp(base.x + shift + gauss() * 1.8, 3, 100), 1),
    y: round(clamp(base.y + gauss() * 1.8, 3, 65), 1),
  };
  const nSamples = Math.max(4, Math.round((minutes / 90) * 30));
  const positionSamples = Array.from({ length: nSamples }, () => ({
    x: round(clamp(averagePosition.x + gauss() * prof.spread[0], 1, 104), 1),
    y: round(clamp(averagePosition.y + gauss() * prof.spread[1], 1, 67), 1),
  }));
  return {
    playerId: player.id,
    minutes,
    zones,
    sprints: Math.round((sprinting * 1000) / between(17, 21)),
    topSpeed: round(prof.topSpeed + between(-1.3, 1.1), 1),
    possessions,
    timeOnBall: Math.round(possessions * jitter(prof.secsPerPossession, 0.12)),
    averagePosition,
    positionSamples,
  };
}

function shapeFrom(players: PlayerMatchStats[]): TeamShape {
  const byId = new Map(squad.map((p) => [p.id, p]));
  // Use the outfield players with the most minutes in each starting slot (the 10 starters).
  const outfield = players.filter((s) => byId.get(s.playerId)!.position !== 'GK' && s.minutes >= 45);
  const defenders = outfield.filter((s) => ['CB', 'RB', 'LB'].includes(byId.get(s.playerId)!.position));
  const xs = outfield.map((s) => s.averagePosition.x);
  const ys = outfield.map((s) => s.averagePosition.y);
  const defensiveLine = defenders.reduce((a, s) => a + s.averagePosition.x, 0) / defenders.length;
  const width = Math.max(...ys) - Math.min(...ys);
  const length = Math.max(...xs) - defensiveLine;
  return {
    width: Math.round(width),
    length: Math.round(length),
    defensiveLine: Math.round(defensiveLine),
    compactness: Math.round((width * length * 0.8) / 10) * 10,
  };
}

function buildMatch(index: number): Match {
  const fx = fixtures[index];
  const p = fx.possession;
  const players: PlayerMatchStats[] = [];
  const subs = substitutions[index];
  for (const n of starters) {
    const off = subs.find(([o]) => o === n);
    const player = squad.find((pl) => pl.number === n)!;
    players.push(playerMatch(player, n, off ? off[1] : 90, p));
    if (off) {
      const sub = squad.find((pl) => pl.number === off[2])!;
      players.push(playerMatch(sub, n, 90 - off[1], p));
    }
  }

  const sum = (f: (s: PlayerMatchStats) => number) => players.reduce((a, s) => a + f(s), 0);
  const usPhysical = {
    distance: round(sum((s) => sumZones(s.zones)), 1),
    highIntensity: round(sum((s) => s.zones.highIntensity), 2),
    sprints: sum((s) => s.sprints),
    sprintDistance: round(sum((s) => s.zones.sprinting), 2),
    topSpeed: Math.max(...players.map((s) => s.topSpeed)),
  };

  const ballInPlay = between(2350, 2550); // seconds
  const usSpells = Math.round(between(100, 116));
  const themSpells = Math.round(usSpells * between(0.84, 0.98));
  const us: TeamMatchStats = {
    possession: p,
    possessionSpells: usSpells,
    avgSpellLength: round(((p / 100) * ballInPlay) / usSpells, 1),
    attackingThirdShare: Math.round(31 + (p - 50) * 1.1 + between(-3, 4)),
    physical: usPhysical,
    shape: shapeFrom(players),
  };
  const oppWidth = Math.round(between(37, 44));
  const oppLength = Math.round(between(32, 37));
  const them: TeamMatchStats = {
    possession: 100 - p,
    possessionSpells: themSpells,
    avgSpellLength: round((((100 - p) / 100) * ballInPlay) / themSpells, 1),
    attackingThirdShare: Math.round(27 - (p - 50) * 0.6 + between(-3, 3)),
    physical: {
      distance: round(usPhysical.distance * between(0.95, 1.0), 1),
      highIntensity: round(usPhysical.highIntensity * between(0.88, 0.98), 1),
      sprints: Math.round(usPhysical.sprints * between(0.86, 0.97)),
      sprintDistance: round(usPhysical.sprintDistance * between(0.86, 0.97), 1),
      topSpeed: round(usPhysical.topSpeed - between(-0.4, 1.0), 1),
    },
    shape: {
      width: oppWidth,
      length: oppLength,
      defensiveLine: Math.round(between(31, 39)),
      compactness: Math.round((oppWidth * oppLength * 0.8) / 10) * 10,
    },
  };

  // Possession in 15-minute blocks, nudged so the average matches the full-match figure.
  const raw = Array.from({ length: 6 }, () => p + between(-8, 8));
  const offset = p - raw.reduce((a, b) => a + b, 0) / 6;
  const possessionBy15 = raw.map((v) => Math.round(clamp(v + offset, 25, 80)));

  return {
    id: `md${index + 1}`,
    matchday: index + 1,
    date: fx.date,
    venue: fx.venue,
    opponent: fx.opponent,
    score: { for: fx.score[0], against: fx.score[1] },
    us,
    them,
    possessionBy15,
    players,
  };
}

export const sampleSeason: Season = {
  label: '2026/27',
  teamName: 'Your Team FC',
  teamShortName: 'Your Team',
  players: squad,
  matches: fixtures.map((_, i) => buildMatch(i)),
};
