# Football tracking analytics (front end)

Team, player and match views over tracking data: player tracking + pitch keypoints, and ball tracking + player ID. The match score is the only manual input.

## Run

```
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
```

## Pages

| Route | Page |
|---|---|
| `/` | Team overview (season total / match average) |
| `/players` | Squad list |
| `/players/:id` | Player page. `?view=avg` = match average, `?match=md3` = single match |
| `/matches` | All matches |
| `/matches/:id` | Match report |

## Data

- `src/data/types.ts`: the data contract (`Season` → `Match` → `PlayerMatchStats`).
- `src/data/sampleSeason.ts`: seeded sample season generator. Scores and possession per match are fixed; everything else is generated.
- `src/data/stats.ts`: all derived figures (season totals, per-match averages, leaders, per-90 rates, thirds). Team physical totals are summed from player records.
- `src/data/index.ts`: swap `sampleSeason` for real tracking output and set `IS_SAMPLE_DATA = false`.

Product name: `src/config.ts`.
