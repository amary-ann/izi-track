import type { Position } from '../data/types';

export const km = (v: number, dp = 1) => `${v.toFixed(dp)} km`;
export const kmh = (v: number) => `${v.toFixed(1)} km/h`;
export const pct = (v: number) => `${Math.round(v)}%`;
export const metres = (km: number) => `${Math.round(km * 1000)} m`;
export const int = (v: number) => Math.round(v).toLocaleString('en-GB');
export const dec = (v: number, dp = 1) => v.toFixed(dp);

/** Seconds → m:ss */
export const clock = (s: number) => {
  const r = Math.round(s);
  return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`;
};

export const date = (iso: string) =>
  new Date(iso + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

export const positionNames: Record<Position, string> = {
  GK: 'Goalkeeper',
  RB: 'Right back',
  LB: 'Left back',
  CB: 'Centre back',
  DM: 'Defensive midfielder',
  CM: 'Central midfielder',
  AM: 'Attacking midfielder',
  RW: 'Right winger',
  LW: 'Left winger',
  ST: 'Striker',
};
