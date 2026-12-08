// Pure derivations from the raw season data. No UI code here.
import type { Match, PitchPoint, Player, PlayerMatchStats, Season, SpeedZones } from './types';

export const round = (v: number, dp = 0) => {
  const f = 10 ** dp;
  return Math.round(v * f) / f;
};

export const sumZones = (z: SpeedZones) =>
  z.walking + z.jogging + z.running + z.highIntensity + z.sprinting;

const emptyZones = (): SpeedZones => ({ walking: 0, jogging: 0, running: 0, highIntensity: 0, sprinting: 0 });

export interface PlayerAggregate {
  appearances: number;
  minutes: number;
  zones: SpeedZones;
  distance: number; // km
  highIntensity: number; // km
  sprints: number;
  sprintDistance: number; // km
  topSpeed: number;
  possessions: number;
  timeOnBall: number; // s
  samples: PitchPoint[];
  averagePosition: PitchPoint | null;
}

export function aggregate(list: PlayerMatchStats[]): PlayerAggregate {
  const zones = emptyZones();
  let minutes = 0, sprints = 0, possessions = 0, timeOnBall = 0, topSpeed = 0;
  let ax = 0, ay = 0;
  const samples: PitchPoint[] = [];
  for (const s of list) {
    (Object.keys(zones) as (keyof SpeedZones)[]).forEach((k) => (zones[k] += s.zones[k]));
    minutes += s.minutes;
    sprints += s.sprints;
    possessions += s.possessions;
    timeOnBall += s.timeOnBall;
    topSpeed = Math.max(topSpeed, s.topSpeed);
    ax += s.averagePosition.x * s.minutes;
    ay += s.averagePosition.y * s.minutes;
    samples.push(...s.positionSamples);
  }
  return {
    appearances: list.length,
    minutes,
    zones,
    distance: sumZones(zones),
    highIntensity: zones.highIntensity,
    sprints,
    sprintDistance: zones.sprinting,
    topSpeed,
    possessions,
    timeOnBall,
    samples,
    averagePosition: minutes ? { x: ax / minutes, y: ay / minutes } : null,
  };
}

/** Divide the additive fields of an aggregate by n (for per-match averages). */
export function perMatch(a: PlayerAggregate): PlayerAggregate {
  const n = a.appearances || 1;
  const zones = { ...a.zones };
  (Object.keys(zones) as (keyof SpeedZones)[]).forEach((k) => (zones[k] /= n));
  return {
    ...a,
    minutes: a.minutes / n,
    zones,
    distance: a.distance / n,
    highIntensity: a.highIntensity / n,
    sprints: a.sprints / n,
    sprintDistance: a.sprintDistance / n,
    possessions: a.possessions / n,
    timeOnBall: a.timeOnBall / n,
  };
}

export function playerMatches(season: Season, playerId: string) {
  return season.matches
    .map((match) => ({ match, stats: match.players.find((s) => s.playerId === playerId) }))
    .filter((r): r is { match: Match; stats: PlayerMatchStats } => !!r.stats);
}

export function playerSeason(season: Season, playerId: string) {
  return aggregate(playerMatches(season, playerId).map((r) => r.stats));
}

/** Share of samples in own / middle / final third (attacking left to right). */
export function thirds(samples: PitchPoint[]) {
  const n = samples.length || 1;
  const own = samples.filter((p) => p.x < 35).length;
  const fin = samples.filter((p) => p.x >= 70).length;
  return {
    own: Math.round((own / n) * 100),
    mid: Math.round(((n - own - fin) / n) * 100),
    final: Math.round((fin / n) * 100),
  };
}

export type Result = 'W' | 'D' | 'L';
export const resultOf = (m: Match): Result =>
  m.score.for > m.score.against ? 'W' : m.score.for < m.score.against ? 'L' : 'D';

export function record(season: Season) {
  const r = { W: 0, D: 0, L: 0 };
  season.matches.forEach((m) => r[resultOf(m)]++);
  return `${r.W}W ${r.D}D ${r.L}L`;
}

export function teamSeason(season: Season) {
  const ms = season.matches;
  const n = ms.length || 1;
  const sum = (f: (m: Match) => number) => ms.reduce((a, m) => a + f(m), 0);
  const avg = (f: (m: Match) => number) => sum(f) / n;
  const spells = sum((m) => m.us.possessionSpells);
  let topSpeed = { value: 0, playerId: '', matchId: '' };
  ms.forEach((m) =>
    m.players.forEach((s) => {
      if (s.topSpeed > topSpeed.value) topSpeed = { value: s.topSpeed, playerId: s.playerId, matchId: m.id };
    }),
  );
  return {
    matches: ms.length,
    possession: avg((m) => m.us.possession),
    spells,
    avgSpellLength: sum((m) => m.us.avgSpellLength * m.us.possessionSpells) / (spells || 1),
    attackingThirdShare: avg((m) => m.us.attackingThirdShare),
    distance: sum((m) => m.us.physical.distance),
    highIntensity: sum((m) => m.us.physical.highIntensity),
    sprints: sum((m) => m.us.physical.sprints),
    sprintDistance: sum((m) => m.us.physical.sprintDistance),
    topSpeed,
    width: avg((m) => m.us.shape.width),
    length: avg((m) => m.us.shape.length),
    defensiveLine: avg((m) => m.us.shape.defensiveLine),
    compactness: avg((m) => m.us.shape.compactness),
  };
}

export interface Leader {
  label: string;
  player: Player;
  value: number;
}

/** Season leaders. With `perMatchAvg`, additive stats are averaged per appearance. */
export function squadLeaders(season: Season, perMatchAvg = false) {
  const rows = season.players
    .map((player) => {
      const agg = playerSeason(season, player.id);
      return { player, agg: perMatchAvg ? perMatch(agg) : agg, apps: agg.appearances };
    })
    // For per-match averages, ignore players with very little game time.
    .filter((r) => r.apps > 0 && (!perMatchAvg || r.apps >= Math.ceil(season.matches.length / 2)));
  const top = (f: (a: PlayerAggregate) => number) => rows.reduce((best, r) => (f(r.agg) > f(best.agg) ? r : best));
  const pick = (key: string, label: string, f: (a: PlayerAggregate) => number) => {
    const r = top(f);
    return { key, label, player: r.player, value: f(r.agg) };
  };
  return [
    pick('distance', 'Distance', (a) => a.distance),
    pick('sprints', 'Sprints', (a) => a.sprints),
    pick('topSpeed', 'Top speed', (a) => a.topSpeed),
    pick('hi', 'High-intensity distance', (a) => a.highIntensity),
    pick('possessions', 'Ball possessions', (a) => a.possessions),
    pick('timeOnBall', 'Time on ball', (a) => a.timeOnBall),
  ];
}
