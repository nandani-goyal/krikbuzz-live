import { useEffect, useRef, useState } from 'react';
import {
  computeRunRate,
  formatOvers,
  getCurrentBatters,
  getCurrentInningsBalls,
  getCurrentOverBalls,
} from '../utils/cricket.js';

function teamInitials(name) {
  return String(name || 'TM')
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function ballChipLabel(ball) {
  if (ball.wicket?.isWicket) return 'W';
  if (ball.extras?.wide > 0) return `${ball.extras.wide}w`;
  if (ball.extras?.noBall > 0) return `${ball.extras.noBall + ball.runs}nb`;
  if (ball.extras?.bye > 0) return `${ball.extras.bye}b`;
  return String(ball.runs);
}

export function Scoreboard({ match, balls, latestBall, status, user, onLogout, pushAlerts }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [alertToast, setAlertToast] = useState('');
  const menuRef = useRef(null);
  const totals = latestBall?.totals ?? { runs: 0, wickets: 0, legalBalls: 0 };

  useEffect(() => {
    if (!menuOpen) return;
    function handleOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    }
    function handleEsc(e) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!alertToast) return;
    const t = setTimeout(() => setAlertToast(''), 2500);
    return () => clearTimeout(t);
  }, [alertToast]);
  const overs = formatOvers(totals.legalBalls);
  const runRate = computeRunRate(totals.runs, totals.legalBalls);
  const innings = latestBall?.innings ?? 1;

  const currentInningsBalls = getCurrentInningsBalls(balls);

  let target = null;
  let targetText = null;
  if (innings === 2 && balls?.length > 0 && latestBall) {
    const firstInnings = balls.filter(
      (b) => b.cycle === latestBall.cycle && b.innings === 1
    );
    const firstRuns = firstInnings[firstInnings.length - 1]?.totals?.runs;
    if (typeof firstRuns === 'number') {
      target = firstRuns + 1;
      const needed = Math.max(0, target - totals.runs);
      targetText =
        needed === 0 ? `Target ${target} reached` : `Target ${target} • Need ${needed}`;
    }
  }

  const inningsComplete =
    totals.wickets >= 10 ||
    totals.legalBalls >= 120 ||
    (target !== null && totals.runs >= target);

  // Batter stats from loaded balls of current innings
  const batterStats = (name) => {
    const faced = currentInningsBalls.filter((b) => b.batter === name);
    const runs = faced.reduce((s, b) => s + b.runs, 0);
    const legal = faced.filter((b) => (b.extras?.wide || 0) === 0).length;
    return `${runs} (${legal})`;
  };

  // Bowler figures (O-R-W) from loaded balls of current innings
  const bowlerFigures = (name) => {
    const bowled = currentInningsBalls.filter((b) => b.bowler === name);
    const legal = bowled.filter(
      (b) => (b.extras?.wide || 0) === 0 && (b.extras?.noBall || 0) === 0
    ).length;
    const runs = bowled.reduce(
      (s, b) => s + b.runs + (b.extras?.wide || 0) + (b.extras?.noBall || 0),
      0
    );
    const wickets = bowled.filter((b) => b.wicket?.isWicket).length;
    return `${formatOvers(legal)}-${runs}-${wickets}`;
  };

  const currentOverBalls = getCurrentOverBalls(balls);
  const circleCount = Math.max(6, currentOverBalls.length);
  const isLive = status === 'live';

  const homeName = match?.teams?.home || 'Mumbai Mavericks';
  const awayName = match?.teams?.away || 'Chennai Chargers';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070d1a]/95 backdrop-blur">
      <div className="mx-auto max-w-[1100px] px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-slate-200">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-lime-400/20 text-[10px] font-bold text-lime-400">
              {teamInitials(homeName)}
            </span>
            <span className="truncate">{homeName}</span>
            <span className="text-slate-500">vs</span>
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-slate-800 text-[10px] font-bold text-slate-200">
              {teamInitials(awayName)}
            </span>
            <span className="truncate">{awayName}</span>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isLive ? 'bg-lime-400/15 text-lime-400' : 'bg-slate-800 text-slate-300'
              }`}
            >
              {isLive ? 'Live' : 'Reconnecting'}
            </span>

            {pushAlerts?.supported && (() => {
              const isBlocked =
                typeof Notification !== 'undefined' && Notification.permission === 'denied';
              const statusText = isBlocked
                ? 'Wicket alerts blocked'
                : pushAlerts.enabled
                  ? 'Wicket alerts on'
                  : 'Wicket alerts off';

              return (
                <button
                  type="button"
                  onClick={async () => {
                    await pushAlerts.toggleAlerts();
                    setAlertToast(
                      isBlocked
                        ? 'Notifications blocked in browser'
                        : pushAlerts.enabled
                          ? 'Wicket alerts turned off'
                          : 'Wicket alerts turned on'
                    );
                  }}
                  disabled={pushAlerts.busy}
                  aria-label={statusText}
                  title={statusText}
                  className="relative inline-flex h-8 w-8 items-center justify-center rounded-full border border-slate-700 bg-slate-800/90 text-slate-200 hover:border-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
                >
                  {isBlocked ? (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M18 8a6 6 0 0 0-9.33-5" />
                      <path d="M6 8c0 7-3 9-3 9h14" />
                      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                      <line x1="2" y1="2" x2="22" y2="22" stroke="#f87171" />
                    </svg>
                  ) : pushAlerts.enabled ? (
                    <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="text-lime-400" aria-hidden="true">
                        <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                        <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                      </svg>
                      <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-lime-400" />
                    </>
                  ) : (
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" />
                      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </svg>
                  )}
                </button>
              );
            })()}

            {user && (
              <div ref={menuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((o) => !o)}
                  aria-expanded={menuOpen}
                  aria-haspopup="menu"
                  aria-label="Account menu"
                  className="flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-800/90 p-0.5 pr-1 sm:pr-2.5 text-xs font-medium text-slate-100 hover:border-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
                >
                  <svg width="24" height="24" viewBox="0 0 32 32" aria-hidden="true" className="rounded-full">
                    <circle cx="16" cy="16" r="16" fill="#a3e635" />
                    <circle cx="16" cy="12" r="5" fill="#070d1a" />
                    <path d="M7 27 C9 21, 23 21, 25 27" fill="#070d1a" />
                  </svg>
                  <span className="hidden max-w-24 truncate sm:inline">{user.name}</span>
                  <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" className="hidden text-slate-400 sm:inline" aria-hidden="true">
                    <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.168l3.71-3.938a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z" clipRule="evenodd" />
                  </svg>
                </button>
                {menuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 z-50 mt-1.5 w-44 rounded-xl border border-slate-700 bg-[#0b1324] p-1.5 shadow-xl"
                  >
                    <p className="truncate px-2.5 py-0.5 text-xs font-semibold text-white">{user.name}</p>
                    <p className="truncate px-2.5 pb-1.5 text-[11px] text-slate-400">{user.email}</p>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full rounded-lg px-2.5 py-1.5 text-left text-xs font-medium text-slate-200 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
                    >
                      Log out
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {alertToast && (
          <p role="status" className="mt-1 text-right text-[11px] text-lime-400">
            {alertToast}
          </p>
        )}

        <div className="mt-2 flex items-baseline justify-between gap-4">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-white tabular-nums sm:text-4xl">
              {totals.runs}/{totals.wickets}
            </span>
            <span className="text-sm text-slate-300 tabular-nums">({overs} ov)</span>
            {inningsComplete && (
              <span className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-300">
                Innings complete
              </span>
            )}
          </div>

          <div className="text-right">
            <span className="text-xs text-slate-400">CRR </span>
            <span className="text-base font-semibold text-lime-400 tabular-nums">{runRate}</span>
            {targetText && (
              <p className="text-xs font-medium text-slate-300 tabular-nums">{targetText}</p>
            )}
          </div>
        </div>

        {latestBall && (() => {
          const { striker, nonStriker } = getCurrentBatters(latestBall);
          return (
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/70 pt-2 text-xs">
              <div className="flex flex-wrap items-center gap-3 text-slate-200">
                <span>
                  <strong className="text-lime-400">{striker}*</strong>{' '}
                  <span className="text-slate-300 tabular-nums">
                    {batterStats(striker)}
                  </span>
                </span>
                <span>
                  <span>{nonStriker}</span>{' '}
                  <span className="text-slate-400 tabular-nums">
                    {batterStats(nonStriker)}
                  </span>
                </span>
              </div>

              <div className="text-slate-300">
                <span>{latestBall.bowler} </span>
                <span className="font-semibold text-white tabular-nums">
                  {bowlerFigures(latestBall.bowler)}
                </span>
              </div>
            </div>
          );
        })()}

        <div className="mt-2 flex items-center gap-1.5 overflow-x-auto" aria-label="Current over">
          <span className="mr-1 text-[11px] uppercase tracking-wider text-slate-400">
            Over {latestBall?.over ?? 1}
          </span>
          {Array.from({ length: circleCount }).map((_, idx) => {
            const b = currentOverBalls[idx];
            if (!b) {
              return (
                <span
                  key={`empty-${idx}`}
                  className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-slate-700 text-[10px] text-slate-600"
                >
                  •
                </span>
              );
            }
            const isWicket = b.wicket?.isWicket;
            const isBoundary = b.runs === 4 || b.runs === 6;
            return (
              <span
                key={b.seq}
                className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-bold tabular-nums ${
                  isWicket
                    ? 'bg-red-500/20 text-red-400'
                    : isBoundary
                      ? 'bg-lime-400/20 text-lime-400'
                      : 'bg-slate-800 text-slate-200'
                }`}
              >
                {ballChipLabel(b)}
              </span>
            );
          })}
        </div>
      </div>
    </header>
  );
}
