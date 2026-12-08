import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AveragePositions } from '../components/Pitch';
import { Card } from '../components/ui';
import { getMatch, getPlayer, season } from '../data';
import { sumZones } from '../data/stats';
import type { Player, PlayerMatchStats } from '../data/types';
import { clock, date, dec, int, km, kmh, metres, pct } from '../lib/format';
import { NotFound } from './NotFound';

type SortKey = 'distance' | 'hi' | 'sprints' | 'topSpeed' | 'possessions';
const sorts: { key: SortKey; label: string; get: (s: PlayerMatchStats) => number }[] = [
  { key: 'distance', label: 'Distance', get: (s) => sumZones(s.zones) },
  { key: 'hi', label: 'High-intensity', get: (s) => s.zones.highIntensity },
  { key: 'sprints', label: 'Sprints', get: (s) => s.sprints },
  { key: 'topSpeed', label: 'Top speed', get: (s) => s.topSpeed },
  { key: 'possessions', label: 'Possessions', get: (s) => s.possessions },
];

interface CmpRow {
  label: string;
  us: number;
  them: number;
  fmt: (v: number) => string;
}

export function MatchPage() {
  const { matchId } = useParams();
  const match = getMatch(matchId);
  const [sort, setSort] = useState<SortKey>('distance');
  if (!match) return <NotFound what="Match" />;

  const { us, them } = match;
  const s = (v: number) => `${dec(v)} s`;
  const m = (v: number) => `${Math.round(v)} m`;
  const groups: { title: string; rows: CmpRow[] }[] = [
    {
      title: 'Possession',
      rows: [
        { label: 'Possession', us: us.possession, them: them.possession, fmt: pct },
        { label: 'Possession spells', us: us.possessionSpells, them: them.possessionSpells, fmt: int },
        { label: 'Avg spell length', us: us.avgSpellLength, them: them.avgSpellLength, fmt: s },
        { label: 'Ball time in attacking third', us: us.attackingThirdShare, them: them.attackingThirdShare, fmt: pct },
      ],
    },
    {
      title: 'Physical',
      rows: [
        { label: 'Distance', us: us.physical.distance, them: them.physical.distance, fmt: (v) => km(v) },
        { label: 'High-intensity distance', us: us.physical.highIntensity, them: them.physical.highIntensity, fmt: (v) => km(v) },
        { label: 'Sprints', us: us.physical.sprints, them: them.physical.sprints, fmt: int },
        { label: 'Sprint distance', us: us.physical.sprintDistance, them: them.physical.sprintDistance, fmt: (v) => km(v) },
        { label: 'Top speed', us: us.physical.topSpeed, them: them.physical.topSpeed, fmt: kmh },
      ],
    },
    {
      title: 'Team shape',
      rows: [
        { label: 'Average width', us: us.shape.width, them: them.shape.width, fmt: m },
        { label: 'Average length', us: us.shape.length, them: them.shape.length, fmt: m },
        { label: 'Defensive line height', us: us.shape.defensiveLine, them: them.shape.defensiveLine, fmt: m },
      ],
    },
  ];

  const sorter = sorts.find((x) => x.key === sort)!;
  const rows = match.players
    .map((stats) => ({ stats, player: getPlayer(stats.playerId) as Player }))
    .sort((a, b) => sorter.get(b.stats) - sorter.get(a.stats));
  const positions = rows
    .filter((r) => r.stats.minutes >= 45)
    .map((r) => ({ player: r.player, point: r.stats.averagePosition }));
  const short = season.teamShortName;

  return (
    <div className="stack">
      <Link to="/matches" className="back">← All matches</Link>

      <section className="card scoreboard">
        <div className="eyebrow">
          Matchday {match.matchday} · {date(match.date)} · {match.venue}
        </div>
        <div className="scoreline">
          <span className="team">{season.teamName} <i className="dot us" /></span>
          <span className="score">{match.score.for} – {match.score.against}</span>
          <span className="team"><i className="dot them" /> {match.opponent}</span>
        </div>
        <div className="subtle" style={{ fontSize: 13 }}>Score entered manually · all stats below come from tracking</div>
      </section>

      <div className="grid grid-main-side">
        <Card
          title="Team comparison"
          aside={
            <div className="legend">
              <span><i style={{ background: 'var(--us)' }} />{short}</span>
              <span><i style={{ background: 'var(--them)' }} />{match.opponent}</span>
            </div>
          }
        >
          {groups.map((g) => (
            <div className="cmp-group" key={g.title}>
              <div className="eyebrow">{g.title}</div>
              {g.rows.map((r) => <CompareRow key={r.label} row={r} />)}
            </div>
          ))}
        </Card>

        <div className="side-stack">
          <Card title="Average positions" subtitle={`${short} · attacking left to right`}>
            <AveragePositions positions={positions} defensiveLine={us.shape.defensiveLine} />
            <div className="card-foot">
              Dashed line = average defensive line ({us.shape.defensiveLine} m from own goal). Select a player to open their page.
            </div>
          </Card>
          <Card title="Possession by 15 minutes" subtitle={`${short} share of the ball`}>
            {match.possessionBy15.map((v, i) => (
              <div className="p15" key={i}>
                <span className="subtle">{i * 15}–{(i + 1) * 15}′</span>
                <div className="split" title={`${short} ${v}% · ${match.opponent} ${100 - v}%`}>
                  <div style={{ width: `${v}%` }} />
                </div>
                <span className="num">{v}%</span>
              </div>
            ))}
          </Card>
        </div>
      </div>

      <section className="card flush">
        <div className="card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <h2>{short} players this match</h2>
          <div className="chips" role="group" aria-label="Sort players by">
            <span className="eyebrow" style={{ marginRight: 6 }}>Sort by</span>
            {sorts.map((o) => (
              <button key={o.key} type="button" aria-pressed={o.key === sort} onClick={() => setSort(o.key)}>
                {o.label}
              </button>
            ))}
          </div>
        </div>
        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table className="data">
            <thead>
              <tr>
                <th>Player</th>
                <th>Pos</th>
                <th>Min</th>
                <th className={sort === 'distance' ? 'sorted' : ''}>Distance</th>
                <th className={sort === 'hi' ? 'sorted' : ''}>High-intensity</th>
                <th className={sort === 'sprints' ? 'sorted' : ''}>Sprints</th>
                <th>Sprint dist</th>
                <th className={sort === 'topSpeed' ? 'sorted' : ''}>Top speed</th>
                <th className={sort === 'possessions' ? 'sorted' : ''}>Possessions</th>
                <th>Time on ball</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ stats, player }) => (
                <tr key={player.id}>
                  <td><Link className="strong" to={`/players/${player.id}?match=${match.id}`}>#{player.number} {player.name}</Link></td>
                  <td>{player.position}</td>
                  <td>{stats.minutes}</td>
                  <td>{km(sumZones(stats.zones))}</td>
                  <td>{km(stats.zones.highIntensity, 2)}</td>
                  <td>{stats.sprints}</td>
                  <td>{metres(stats.zones.sprinting)}</td>
                  <td>{kmh(stats.topSpeed)}</td>
                  <td>{stats.possessions}</td>
                  <td>{clock(stats.timeOnBall)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function CompareRow({ row }: { row: CmpRow }) {
  const max = Math.max(row.us, row.them) || 1;
  return (
    <div className="cmp-row">
      <div className="cmp-labels">
        <span className="num">{row.fmt(row.us)}</span>
        <span className="name">{row.label}</span>
        <span className="num">{row.fmt(row.them)}</span>
      </div>
      <div className="cmp-bars" aria-hidden>
        <div className="cmp-track left"><div style={{ width: `${(row.us / max) * 100}%`, background: 'var(--us)' }} /></div>
        <div className="cmp-track"><div style={{ width: `${(row.them / max) * 100}%`, background: 'var(--them)' }} /></div>
      </div>
    </div>
  );
}
