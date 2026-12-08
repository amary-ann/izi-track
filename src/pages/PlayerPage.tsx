import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Heatmap } from '../components/Pitch';
import { Card, Segmented, StatList, StatTile } from '../components/ui';
import { getPlayer, season } from '../data';
import { aggregate, perMatch, playerMatches, sumZones, thirds } from '../data/stats';
import type { SpeedZones } from '../data/types';
import { clock, dec, int, km, kmh, metres, positionNames } from '../lib/format';
import { NotFound } from './NotFound';

type Mode = 'total' | 'avg' | 'single';

const zoneDefs: { key: keyof SpeedZones; label: string; range: string; color: string }[] = [
  { key: 'walking', label: 'Walking', range: '0–7 km/h', color: 'var(--zone-walk)' },
  { key: 'jogging', label: 'Jogging', range: '7–14.4 km/h', color: 'var(--zone-jog)' },
  { key: 'running', label: 'Running', range: '14.4–19.8 km/h', color: 'var(--zone-run)' },
  { key: 'highIntensity', label: 'High-intensity', range: '19.8–25 km/h', color: 'var(--zone-hi)' },
  { key: 'sprinting', label: 'Sprinting', range: 'above 25 km/h', color: 'var(--zone-sprint)' },
];

export function PlayerPage() {
  const { playerId } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const player = getPlayer(playerId);
  if (!player) return <NotFound what="Player" />;

  const history = playerMatches(season, player.id);
  const latest = history[history.length - 1];
  const selectedMatchId = params.get('match');
  const selected = history.find((r) => r.match.id === selectedMatchId);
  const mode: Mode = selected ? 'single' : params.get('view') === 'avg' ? 'avg' : 'total';

  const seasonAgg = aggregate(history.map((r) => r.stats));
  const agg = mode === 'single' ? aggregate([selected!.stats]) : mode === 'avg' ? perMatch(seasonAgg) : seasonAgg;
  const heatSource = mode === 'single' ? aggregate([selected!.stats]) : seasonAgg;
  const third = thirds(heatSource.samples);

  const setMode = (m: Mode) => {
    if (m === 'single') setParams({ match: (selected ?? latest).match.id }, { replace: true });
    else if (m === 'avg') setParams({ view: 'avg' }, { replace: true });
    else setParams({}, { replace: true });
  };
  // Per-90 rates use unaveraged totals (season or the single match).
  const rateSource = mode === 'single' ? heatSource : seasonAgg;
  const per90 = (v: number) => (rateSource.minutes ? (v / rateSource.minutes) * 90 : 0);
  const workRate = per90(rateSource.highIntensity + rateSource.sprintDistance);
  const possPer90 = per90(rateSource.possessions);
  const avgPossLen = agg.possessions ? agg.timeOnBall / agg.possessions : 0;
  const n = seasonAgg.appearances;
  const scopeText =
    mode === 'total' ? `All ${n} matches added together` : mode === 'avg' ? `Average per appearance across ${n} matches` : null;
  const sprintDistM = Math.round(agg.sprintDistance * 1000);

  return (
    <div className="stack">
      <div className="page-head">
        <div className="player-head">
          <div className="avatar" aria-hidden>{player.number}</div>
          <div>
            <div className="eyebrow">{positionNames[player.position]} · {season.teamName}</div>
            <h1>{player.name}</h1>
            <div className="subtle">
              {n} appearance{n === 1 ? '' : 's'} · {int(seasonAgg.minutes)} minutes tracked
            </div>
          </div>
        </div>
        <div className="picker">
          <label className="eyebrow" htmlFor="player-picker">Player</label>
          <select
            id="player-picker"
            value={player.id}
            onChange={(e) => navigate(`/players/${e.target.value}${mode === 'avg' ? '?view=avg' : ''}`)}
          >
            {[...season.players].sort((a, b) => a.number - b.number).map((p) => (
              <option key={p.id} value={p.id}>#{p.number} {p.name}</option>
            ))}
          </select>
        </div>
      </div>

      {n === 0 ? (
        <div className="card empty">No tracked minutes for {player.name} this season yet.</div>
      ) : (
        <>
          <section className="card modebar">
            <Segmented
              label="Stat scope"
              value={mode}
              onChange={setMode}
              options={[
                { value: 'total', label: 'Season total' },
                { value: 'avg', label: 'Match average' },
                { value: 'single', label: 'Single match' },
              ]}
            />
            <div className="right">
              {scopeText ?? (
                <>
                  <select
                    aria-label="Match"
                    value={selected!.match.id}
                    onChange={(e) => setParams({ match: e.target.value }, { replace: true })}
                  >
                    {[...history].reverse().map((r) => (
                      <option key={r.match.id} value={r.match.id}>
                        MD{r.match.matchday} · {r.match.opponent} · {r.stats.minutes} min
                      </option>
                    ))}
                  </select>
                  <Link to={`/matches/${selected!.match.id}`}>Match report →</Link>
                </>
              )}
            </div>
          </section>

          <div className="grid grid-6">
            <StatTile label="Distance" value={km(agg.distance)} note={`${Math.round((agg.distance * 1000) / agg.minutes)} m per minute`} />
            <StatTile label="High-intensity" value={km(agg.highIntensity, 2)} note="19.8–25 km/h" />
            <StatTile label="Sprints" value={dec(agg.sprints, mode === 'avg' ? 1 : 0)} note={`${sprintDistM} m above 25 km/h`} />
            <StatTile label="Top speed" value={dec(agg.topSpeed)} note="km/h" />
            <StatTile label="Possessions" value={dec(agg.possessions, mode === 'avg' ? 1 : 0)} note="Times on the ball" />
            <StatTile label="Time on ball" value={clock(agg.timeOnBall)} note={`${dec(avgPossLen)} s per possession`} />
          </div>

          <div className="grid grid-player">
            <Card title="Physical" subtitle="Player tracking + pitch keypoints">
              <StatList
                rows={[
                  ['Distance covered', km(agg.distance)],
                  ['High-intensity distance', km(agg.highIntensity, 2)],
                  ['Sprints · sprint distance', `${dec(agg.sprints, mode === 'avg' ? 1 : 0)} · ${sprintDistM} m`],
                  ['Top speed', kmh(agg.topSpeed)],
                  ['Work rate (high-speed km per 90)', dec(workRate, 2)],
                ]}
              />
            </Card>
            <Card title="On the ball" subtitle="Ball tracking + player ID">
              <StatList
                rows={[
                  ['Possessions (times on the ball)', dec(agg.possessions, mode === 'avg' ? 1 : 0)],
                  ['Time on ball', clock(agg.timeOnBall)],
                  ['Average possession length', `${dec(avgPossLen)} s`],
                  ['Possessions per 90', dec(possPer90)],
                  [mode === 'avg' ? 'Minutes per appearance' : 'Minutes tracked', int(agg.minutes)],
                ]}
              />
            </Card>
            <Card className="row-span-2" title="Where they played" subtitle={`Position heatmap · attacking left to right${mode === 'single' ? '' : ' · season'}`}>
              <Heatmap samples={heatSource.samples} average={heatSource.averagePosition} />
              <div className="card-foot">White dot = average position</div>
              <div className="thirds">
                <div><div className="eyebrow">Own third</div><div className="num">{third.own}%</div></div>
                <div><div className="eyebrow">Mid third</div><div className="num">{third.mid}%</div></div>
                <div><div className="eyebrow">Final third</div><div className="num">{third.final}%</div></div>
              </div>
            </Card>
            <Card
              className="span-2"
              title="Distance by speed zone"
              subtitle={mode === 'single' ? 'How this match’s distance was covered' : mode === 'avg' ? 'How distance was covered in an average match' : 'How the season’s distance was covered'}
            >
              <SpeedZoneBar zones={agg.zones} />
            </Card>
          </div>

          <section className="card flush">
            <div className="card-head">
              <h2>Match by match</h2>
              <p>Pick a match to see that game on its own</p>
            </div>
            <div className="table-wrap" style={{ marginTop: 12 }}>
              <table className="data">
                <thead>
                  <tr>
                    <th>Match</th>
                    <th>Opponent</th>
                    <th>Min</th>
                    <th>Distance</th>
                    <th>High-intensity</th>
                    <th>Sprints</th>
                    <th>Sprint dist</th>
                    <th>Top speed</th>
                    <th>Possessions</th>
                    <th>Time on ball</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {[...history].reverse().map(({ match, stats }) => {
                    const isSel = selected?.match.id === match.id;
                    return (
                      <tr key={match.id} className={isSel ? 'selected' : ''}>
                        <td className="strong"><Link to={`/matches/${match.id}`} style={{ color: 'inherit' }}>MD{match.matchday}</Link></td>
                        <td>{match.opponent}</td>
                        <td>{stats.minutes}</td>
                        <td>{km(sumZones(stats.zones))}</td>
                        <td>{km(stats.zones.highIntensity, 2)}</td>
                        <td>{stats.sprints}</td>
                        <td>{metres(stats.zones.sprinting)}</td>
                        <td>{kmh(stats.topSpeed)}</td>
                        <td>{stats.possessions}</td>
                        <td>{clock(stats.timeOnBall)}</td>
                        <td>
                          <button
                            type="button"
                            className="btn-outline"
                            aria-pressed={isSel}
                            onClick={() => (isSel ? setMode('total') : setParams({ match: match.id }, { replace: true }))}
                          >
                            {isSel ? 'Show season' : 'View match'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}

function SpeedZoneBar({ zones }: { zones: SpeedZones }) {
  const total = sumZones(zones) || 1;
  return (
    <>
      <div className="zonebar" role="img" aria-label="Distance split by speed zone">
        {zoneDefs.map((z) => (
          <div key={z.key} style={{ width: `${(zones[z.key] / total) * 100}%`, background: z.color }} title={`${z.label}: ${km(zones[z.key], 2)}`} />
        ))}
      </div>
      <div className="zone-legend">
        {zoneDefs.map((z) => (
          <div className="key" key={z.key}>
            <i style={{ background: z.color, outline: z.key === 'walking' ? '1px solid var(--border-strong)' : undefined }} />
            <div>
              <div className="t">{z.label}</div>
              <div className="r">{z.range}</div>
              <div className="num">{km(zones[z.key], 2)}</div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
