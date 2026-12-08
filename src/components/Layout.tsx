import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { PRODUCT_NAME } from '../config';
import { IS_SAMPLE_DATA } from '../data';
import { useTheme } from '../lib/theme';

function MoonIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
    </svg>
  );
}

function SunIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>
  );
}

function BallIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden>
      <circle cx="12" cy="12" r="10" />
      <path d="M12 7l4.2 3-1.6 5H9.4L7.8 10z" />
      <path d="M12 7V2.5M16.2 10l4.3-1.5M14.6 15l2.7 3.8M9.4 15l-2.7 3.8M7.8 10L3.5 8.5" />
    </svg>
  );
}

export function Layout() {
  const { pathname } = useLocation();
  const { theme, toggle } = useTheme();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return (
    <>
      <header className="topnav">
        <Link to="/" className="brand">
          <BallIcon />
          <span>{PRODUCT_NAME}</span>
        </Link>
        <nav className="navlinks" aria-label="Main">
          <NavLink to="/" end>Team</NavLink>
          <NavLink to="/players">Players</NavLink>
          <NavLink to="/matches">Matches</NavLink>
        </nav>
        <div className="nav-end">
          {IS_SAMPLE_DATA && <span className="badge-sample">Sample data</span>}
          <button
            type="button"
            className="theme-toggle"
            onClick={toggle}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
          >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
          </button>
        </div>
      </header>
      <main className="page">
        <Outlet />
      </main>
    </>
  );
}
