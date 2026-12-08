import { Link } from 'react-router-dom';

export function NotFound({ what = 'Page' }: { what?: string }) {
  return (
    <div className="card empty">
      <h2>{what} not found</h2>
      <p><Link to="/">Back to team overview</Link></p>
    </div>
  );
}
