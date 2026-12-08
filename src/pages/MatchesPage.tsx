import { Link } from 'react-router-dom';
import { ResultBadge } from '../components/ui';
import { season } from '../data';
import { record } from '../data/stats';
import { date, km, kmh, pct } from '../lib/format';

export function MatchesPage() {
  const matches = [...season.matches].reverse();
  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <div className="eyebrow">Season {season.label}</div>
          <h1>Matches</h1>
          <div className="subtle">{season.matches.length} matches tracked · {record(season)}</div>
        </div>
      </div>
      <section className="card flush">
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Match</th>
                <th>Date</th>
                <th>Venue</th>
                <th>Opponent</th>
                <th>Result</th>
                <th>Possession</th>
                <th>Distance</th>
                <th>Sprints</th>
                <th>Top speed</th>
                <th aria-label="Match report" />
              </tr>
            </thead>
            <tbody>
              {matches.map((m) => (
                <tr key={m.id}>
                  <td className="strong">MD{m.matchday}</td>
                  <td>{date(m.date)}</td>
                  <td>{m.venue}</td>
                  <td>{m.opponent}</td>
                  <td><ResultBadge match={m} /></td>
                  <td>{pct(m.us.possession)}</td>
                  <td>{km(m.us.physical.distance)}</td>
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
