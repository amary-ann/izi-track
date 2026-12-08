// Data contract for the app. When real tracking output is available,
// produce a `Season` object in this shape and everything else derives from it.

export type Position = 'GK' | 'RB' | 'CB' | 'LB' | 'DM' | 'CM' | 'AM' | 'RW' | 'LW' | 'ST';

export interface Player {
  id: string;
  number: number;
  name: string;
  position: Position;
}

/** A point on the pitch in metres. x: 0 = own goal line, 105 = opponent goal line (attacking left to right). y: 0–68. */
export interface PitchPoint {
  x: number;
  y: number;
}

/** Distances in km per speed zone. */
export interface SpeedZones {
  walking: number; // 0–7 km/h
  jogging: number; // 7–14.4 km/h
  running: number; // 14.4–19.8 km/h
  highIntensity: number; // 19.8–25 km/h
  sprinting: number; // above 25 km/h
}

/** One player's tracking output for one match. Source: player tracking + pitch keypoints, ball tracking + player ID. */
export interface PlayerMatchStats {
  playerId: string;
  minutes: number;
  zones: SpeedZones;
  sprints: number; // efforts above 25 km/h
  topSpeed: number; // km/h
  possessions: number; // times on the ball
  timeOnBall: number; // seconds
  averagePosition: PitchPoint;
  /** Sampled positions used for the heatmap. */
  positionSamples: PitchPoint[];
}

export interface TeamPhysical {
  distance: number; // km
  highIntensity: number; // km
  sprints: number;
  sprintDistance: number; // km
  topSpeed: number; // km/h
}

export interface TeamShape {
  width: number; // m
  length: number; // m
  defensiveLine: number; // m from own goal
  compactness: number; // m²
}

export interface TeamMatchStats {
  possession: number; // % share of ball time
  possessionSpells: number;
  avgSpellLength: number; // seconds
  attackingThirdShare: number; // % of own ball time spent in attacking third
  physical: TeamPhysical;
  shape: TeamShape;
}

export interface Match {
  id: string;
  matchday: number;
  date: string; // ISO date
  venue: 'Home' | 'Away';
  opponent: string;
  /** Entered manually; everything else comes from tracking. */
  score: { for: number; against: number };
  us: TeamMatchStats;
  them: TeamMatchStats;
  /** Our share of possession per 15-minute block (6 values). */
  possessionBy15: number[];
  players: PlayerMatchStats[];
}

export interface Season {
  label: string;
  teamName: string;
  teamShortName: string;
  players: Player[];
  matches: Match[]; // ordered by matchday ascending
}
