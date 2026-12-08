import { useId, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import type { PitchPoint, Player } from '../data/types';

const L = 105;
const W = 68;

/** Pitch markings in metres; children are drawn on top in the same coordinate space. */
export function Pitch({ children, label }: { children?: ReactNode; label: string }) {
  const line = { fill: 'none', stroke: 'var(--pitch-line)', strokeWidth: 0.35 };
  return (
    <svg className="pitch" viewBox={`0 0 ${L} ${W}`} role="img" aria-label={label}>
      <rect width={L} height={W} fill="var(--pitch)" />
      <line x1={L / 2} y1={0} x2={L / 2} y2={W} {...line} />
      <circle cx={L / 2} cy={W / 2} r={9.15} {...line} />
      <rect x={0} y={(W - 40.3) / 2} width={16.5} height={40.3} {...line} />
      <rect x={L - 16.5} y={(W - 40.3) / 2} width={16.5} height={40.3} {...line} />
      <rect x={0} y={(W - 18.3) / 2} width={5.5} height={18.3} {...line} />
      <rect x={L - 5.5} y={(W - 18.3) / 2} width={5.5} height={18.3} {...line} />
      {children}
    </svg>
  );
}

export function AveragePositions({ positions, defensiveLine }: {
  positions: { player: Player; point: PitchPoint }[];
  defensiveLine: number;
}) {
  const navigate = useNavigate();
  return (
    <Pitch label="Average player positions">
      <line x1={defensiveLine} y1={1} x2={defensiveLine} y2={W - 1} stroke="#f2c94c" strokeWidth={0.4} strokeDasharray="1.2 1" />
      {positions.map(({ player, point }) => (
        <g
          key={player.id}
          className="pos-dot"
          onClick={() => navigate(`/players/${player.id}`)}
          transform={`translate(${point.x} ${point.y})`}
        >
          <title>{`#${player.number} ${player.name} (${player.position})`}</title>
          <circle r={3.5} fill="#fff" stroke="var(--us)" strokeWidth={0.6} />
          <text textAnchor="middle" dominantBaseline="central" fontSize={3.2} fill="var(--us)">
            {player.number}
          </text>
        </g>
      ))}
    </Pitch>
  );
}

export function Heatmap({ samples, average }: { samples: PitchPoint[]; average: PitchPoint | null }) {
  const id = useId().replace(/:/g, '');
  return (
    <Pitch label="Position heatmap">
      <defs>
        <filter id={`blur${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={2.2} />
        </filter>
      </defs>
      <g filter={`url(#blur${id})`}>
        {samples.map((p, i) => (
          <circle key={i} cx={p.x} cy={p.y} r={4.5} fill="#f2c94c" opacity={Math.max(0.06, Math.min(0.3, 1.6 / Math.sqrt(samples.length)))} />
        ))}
      </g>
      {average && <circle cx={average.x} cy={average.y} r={1.7} fill="#fff" stroke="#15181d" strokeWidth={0.4} />}
    </Pitch>
  );
}
