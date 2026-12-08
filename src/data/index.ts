// Single entry point for app data. Swap `sampleSeason` for real tracking output here.
import { sampleSeason } from './sampleSeason';
import type { Season } from './types';

export const season: Season = sampleSeason;
export const IS_SAMPLE_DATA = true;

export const getPlayer = (id: string | undefined) => season.players.find((p) => p.id === id);
export const getMatch = (id: string | undefined) => season.matches.find((m) => m.id === id);
