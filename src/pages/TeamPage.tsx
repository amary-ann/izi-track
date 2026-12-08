import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, ResultBadge, Segmented, StatList, StatTile } from '../components/ui';
import { getPlayer, season } from '../data';
import { record, squadLeaders, teamSeason } from '../data/stats';
import { clock, dec, int, km, kmh, pct } from '../lib/format';

type Mode = 'total' | 'perMatch';

export function TeamPage() {
  const [mode, setMode] = useState<Mode>('total');
  const t = teamSeason(season);
  const per = mode === 'perMatch';
  const n = per ? t.matches : 1;
  const topPlayer = getPlayer(t.topSpeed.playerId);
  const topMatch = season.matches.find((m) => m.id === t.topSpeed.matchId);
  const leaders = squadLeaders(season, per);
  const matchesDesc = [...season.matches].reverse();

  const leaderValue = (key: string, v: number) =>
    key === 'distance' || key === 'hi' ? km(v) : key === 'topSpeed' ? kmh(v) : key === 'timeOnBall' ? clock(v) : int(v);

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <div className="eyebrow">Team overview · Season {season.label}</div>
          <h1>{season.teamName}</h1>
          <div className="subtle">
            {t.matches} matches tracked · {record(season)}
          </div>
        </div>
        <Segmented
          label="Totals or per-match averages"
          className="on-white"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'total', label: 'Season total' },
            { value: 'perMatch', label: 'Match average' },
          ]}
        />
      </div>

      <div className="grid grid-6">
        <StatTile label="Possession" value={pct(t.possession)} note="Average share of ball time" />
        <StatTile label="Distance" value={km(t.distance / n)} note={per ? 'Whole team, per match' : 'Whole team'} />
        <StatTile label="High-intensity" value={km(t.highIntensity / n)} note="19.8–25 km/h" />
        <StatTile label="Sprints" value={int(t.sprints / n)} note={per ? 'Efforts above 25 km/h, per match' : 'Efforts above 25 km/h'} />
        <StatTile
          label="Top speed"
          value={dec(t.topSpeed.value)}
          note={`km/h · #${topPlayer?.number} ${topPlayer?.name}, MD${topMatch?.matchday}`}
        />
        <StatTile label="Ball possessions" value={int(t.spells / n)} note={per ? 'Separate spells on the ball, per match' : 'Separate spells on the ball'} />
      </div>

      <div className="grid grid-3">
        <Card title="Possession" subtitle="Ball + player tracking">
          <StatList
            rows={[
              ['Average possession', pct(t.possession)],
              ['Ball possessions', int(t.spells / n)],
              ['Avg possession length', `${dec(t.avgSpellLength)} s`],
              ['Ball time in attacking third', pct(t.attackingThirdShare)],
            ]}
          />
        </Card>
        <Card title="Physical" subtitle="Player tracking + pitch keypoints">
          <StatList
            rows={[
              ['Distance covered', km(t.distance / n)],
              ['High-intensity distance', km(t.highIntensity / n)],
              ['Sprints', int(t.sprints / n)],
              ['Sprint distance', km(t.sprintDistance / n)],
            ]}
          />
        </Card>
        <Card title="Team shape" subtitle="Player positions on the pitch">
          <StatList
            rows={[
              ['Average team width', `${Math.round(t.width)} m`],
              ['Average team length', `${Math.round(t.length)} m`],
              ['Defensive line height', `${Math.round(t.defensiveLine)} m`],
              ['Compactness (area)', `${int(t.compactness)} m²`],
            ]}
          />
        </Card>
      </div>

      <div className="grid grid-main-side">
        <Card title="Possession per match" subtitle="Share of ball time · team distance underneath">
          <PossessionChart />
          <div className="card-foot">Dashed line = 50% · select a bar to open the match report</div>
        </Card>
        <Card title="Squad leaders" subtitle={per ? 'Per appearance · min. half the matches' : undefined}>
          <ul className="leaders">
            {leaders.map((l) => (
              <li key={l.key}>
                <div>
                  <div className="eyebrow">{l.label}</div>
                  <Link to={`/players/${l.player.id}`} className="who" style={{ color: 'var(--text)' }}>
                    #{l.player.number} {l.player.name}
                  </Link>
                </div>
                <span className="num">{leaderValue(l.key, l.value)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <section className="card flush">
        <div className="card-head">
          <h2>Matches</h2>
        </div>
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Match</th>
                <th>Opponent</th>
                <th>Result</th>
                <th>Possession</th>
                <th>Distance</th>
                <th>High-intensity</th>
                <th>Sprints</th>
                <th>Top speed</th>
                <th aria-label="Match report" />
              </tr>
            </thead>
            <tbody>
              {matchesDesc.map((m) => (
                <tr key={m.id}>
                  <td>MD{m.matchday}</td>
                  <td>{m.opponent}</td>
                  <td><ResultBadge match={m} /></td>
                  <td>{pct(m.us.possession)}</td>
                  <td>{km(m.us.physical.distance)}</td>
                  <td>{km(m.us.physical.highIntensity)}</td>
                  <td>{m.us.physical.sprints}</td>
                  <td>{kmh(m.us.physical.topSpeed)}</td>
                  <td><Link className="link-underline" to={`/matches/${m.id}`}>Report</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function PossessionChart() {
  // Bars scale from 0 so heights are honest; the top of the plot is at least 75%.
  const max = Math.max(75, ...season.matches.map((m) => m.us.possession + 5));
  return (
    <>
      <div className="poss-chart">
        <div className="fifty" style={{ bottom: `${(50 / max) * 100}%` }} />
        {season.matches.map((m) => {
          const h = (m.us.possession / max) * 100;
          return (
            <Link key={m.id} to={`/matches/${m.id}`} className="poss-col" title={`MD${m.matchday} vs ${m.opponent}: ${m.us.possession}% possession`}>
              <span className="lbl" style={{ bottom: `calc(${h}% + 6px)` }}>{pct(m.us.possession)}</span>
              <div className="bar" style={{ height: `${h}%` }} />
            </Link>
          );
        })}
      </div>
      <div className="poss-axis">
        {season.matches.map((m) => (
          <div key={m.id}>
            MD{m.matchday}
            <br />
            <strong>{km(m.us.physical.distance)}</strong>
          </div>
        ))}
      </div>
    </>
  );
}
