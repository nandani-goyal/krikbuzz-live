import { computeRunRate, formatOvers } from '../utils/cricket.js';

export function Scoreboard({ match, latestBall, status }) {
  const totals = latestBall?.totals ?? { runs: 0, wickets: 0, legalBalls: 0 };
  const overs = formatOvers(totals.legalBalls);
  const runRate = computeRunRate(totals.runs, totals.legalBalls);

  const statusColors = {
    live: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    connecting: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    error: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
  };

  return (
    <section
      aria-label="Live Scoreboard"
      aria-live="polite"
      className="rounded-xl border border-slate-800 bg-slate-900 p-4 shadow-sm"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            {match?.format || 'T20'} • Innings {latestBall?.innings ?? 1}
          </p>
          <h2 className="text-base font-semibold text-white sm:text-lg">
            {match?.title || 'Demo Match'}
          </h2>
        </div>
        <span
          className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
            statusColors[status] || statusColors.connecting
          }`}
        >
          {status}
        </span>
      </div>

      <div className="mt-4 flex items-baseline justify-between">
        <div>
          <span className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {totals.runs}/{totals.wickets}
          </span>
          <span className="ml-2 text-sm text-slate-400">({overs} ov)</span>
        </div>
        <div className="text-right">
          <p className="text-xs text-slate-400">Run Rate</p>
          <p className="text-lg font-semibold text-emerald-400">{runRate}</p>
        </div>
      </div>

      {latestBall && (
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-slate-800 pt-3 text-xs text-slate-300 sm:grid-cols-3">
          <div>
            <span className="text-slate-500">Striker: </span>
            <span className="font-medium text-white">{latestBall.batter}</span>
          </div>
          <div>
            <span className="text-slate-500">Non-striker: </span>
            <span className="font-medium text-white">{latestBall.nonStriker}</span>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <span className="text-slate-500">Bowler: </span>
            <span className="font-medium text-white">{latestBall.bowler}</span>
          </div>
        </div>
      )}
    </section>
  );
}
