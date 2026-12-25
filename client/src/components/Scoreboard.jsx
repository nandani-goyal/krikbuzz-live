import { computeRunRate, formatOvers } from '../utils/cricket.js';

function ballChipLabel(ball) {
  if (ball.wicket?.isWicket) return 'W';
  if (ball.extras?.wide > 0) return `${ball.extras.wide}w`;
  if (ball.extras?.noBall > 0) return `${ball.extras.noBall + ball.runs}nb`;
  if (ball.extras?.bye > 0) return `${ball.extras.bye}b`;
  return String(ball.runs);
}

export function Scoreboard({ match, balls, latestBall, status }) {
  const totals = latestBall?.totals ?? { runs: 0, wickets: 0, legalBalls: 0 };
  const overs = formatOvers(totals.legalBalls);
  const runRate = computeRunRate(totals.runs, totals.legalBalls);
  const innings = latestBall?.innings ?? 1;

  let targetText = null;
  if (innings === 2 && balls?.length > 0) {
    const firstInnings = balls.filter((b) => b.innings === 1);
    const firstRuns = firstInnings[firstInnings.length - 1]?.totals?.runs;
    if (typeof firstRuns === 'number') {
      const target = firstRuns + 1;
      const needed = Math.max(0, target - totals.runs);
      targetText =
        needed === 0 ? `Target ${target} reached` : `Target ${target} • Need ${needed}`;
    }
  }

  const lastSix = (balls || []).slice(-6);
  const isLive = status === 'live';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070d1a]/95 backdrop-blur">
      <div className="mx-auto max-w-5xl px-4 py-3">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium uppercase tracking-wider text-slate-400">
              {match?.teams ? `${match.teams.home} vs ${match.teams.away}` : match?.title || 'Demo T20'}
            </p>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              isLive
                ? 'bg-lime-400/15 text-lime-400'
                : 'bg-slate-800 text-slate-300'
            }`}
          >
            {isLive ? 'Live' : 'Reconnecting'}
          </span>
        </div>

        <div className="mt-1.5 flex items-baseline justify-between gap-4">
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold tracking-tight text-white tabular-nums sm:text-4xl">
              {totals.runs}/{totals.wickets}
            </span>
            <span className="text-sm text-slate-400 tabular-nums">({overs} ov)</span>
          </div>

          <div className="text-right">
            <span className="text-xs text-slate-400">CRR </span>
            <span className="text-base font-semibold text-lime-400 tabular-nums">{runRate}</span>
            {targetText && (
              <p className="text-xs font-medium text-slate-300 tabular-nums">{targetText}</p>
            )}
          </div>
        </div>

        <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto" aria-label="Last 6 balls">
          <span className="mr-1 text-[11px] uppercase tracking-wider text-slate-500">Last 6</span>
          {lastSix.length === 0 ? (
            <span className="text-xs text-slate-500">—</span>
          ) : (
            lastSix.map((b) => {
              const isWicket = b.wicket?.isWicket;
              const isBoundary = b.runs === 4 || b.runs === 6;
              return (
                <span
                  key={b.seq}
                  className={`inline-flex h-6 min-w-6 items-center justify-center rounded px-1.5 text-xs font-bold tabular-nums ${
                    isWicket
                      ? 'bg-red-500/20 text-red-400'
                      : isBoundary
                        ? 'bg-lime-400/20 text-lime-400'
                        : 'bg-slate-800/90 text-slate-200'
                  }`}
                >
                  {ballChipLabel(b)}
                </span>
              );
            })
          )}
        </div>
      </div>
    </header>
  );
}
