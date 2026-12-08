import { Link } from 'react-router-dom';
import { season } from '../data';
import { playerSeason } from '../data/stats';
import { clock, int, km, kmh, positionNames } from '../lib/format';

const positionOrder = ['GK', 'RB', 'CB', 'LB', 'DM', 'CM', 'AM', 'RW', 'LW', 'ST'];

export function PlayersPage() {
  const rows = season.players
    .map((player) => ({ player, agg: playerSeason(season, player.id) }))
    .sort((a, b) => positionOrder.indexOf(a.player.position) - positionOrder.indexOf(b.player.position) || a.player.number - b.player.number);

  return (
    <div className="stack">
      <div className="page-head">
        <div>
          <div className="eyebrow">Squad · Season {season.label}</div>
          <h1>Players</h1>
          <div className="subtle">{season.players.length} players · season totals from tracking</div>
        </div>
      </div>
      <section className="card flush">
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr>
                <th>Player</th>
                <th>Position</th>
                <th>Apps</th>
                <th>Min</th>
                <th>Distance</th>
                <th>High-intensity</th>
                <th>Sprints</th>
                <th>Top speed</th>
                <th>Possessions</th>
                <th>Time on ball</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ player, agg }) => (
                <tr key={player.id}>
                  <td><Link className="strong" to={`/players/${player.id}`}>#{player.number} {player.name}</Link></td>
                  <td>{positionNames[player.position]}</td>
                  <td>{agg.appearances}</td>
                  <td>{int(agg.minutes)}</td>
                  <td>{agg.appearances ? km(agg.distance) : '–'}</td>
                  <td>{agg.appearances ? km(agg.highIntensity, 2) : '–'}</td>
                  <td>{agg.appearances ? agg.sprints : '–'}</td>
                  <td>{agg.appearances ? kmh(agg.topSpeed) : '–'}</td>
                  <td>{agg.appearances ? agg.possessions : '–'}</td>
                  <td>{agg.appearances ? clock(agg.timeOnBall) : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
