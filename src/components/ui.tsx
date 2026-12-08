import type { ReactNode } from 'react';
import type { Match } from '../data/types';
import { resultOf } from '../data/stats';

export function Card({ title, subtitle, children, className = '', aside }: {
  title?: ReactNode;
  subtitle?: ReactNode;
  children: ReactNode;
  className?: string;
  aside?: ReactNode;
}) {
  return (
    <section className={`card ${className}`}>
      {title && (
        <div className="card-head" style={aside ? { display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' } : undefined}>
          <div>
            <h2>{title}</h2>
            {subtitle && <p>{subtitle}</p>}
          </div>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export function StatTile({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <div className="tile">
      <div className="eyebrow">{label}</div>
      <div className="value">{value}</div>
      {note && <div className="note">{note}</div>}
    </div>
  );
}

export function StatList({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <ul className="statlist">
      {rows.map(([label, value]) => (
        <li key={label}>
          <span>{label}</span>
          <span className="num">{value}</span>
        </li>
      ))}
    </ul>
  );
}

export function Segmented<T extends string>({ options, value, onChange, className = '', label }: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  className?: string;
  label: string;
}) {
  return (
    <div className={`segmented ${className}`} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ResultBadge({ match }: { match: Match }) {
  const r = resultOf(match);
  return (
    <span className={`result ${r}`}>
      {r} {match.score.for}–{match.score.against}
    </span>
  );
}
