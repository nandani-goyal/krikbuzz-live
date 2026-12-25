import { useState } from 'react';

const PAGE_SIZE = 24;

function describeBall(ball) {
  if (ball.wicket?.isWicket) return 'W';
  if (ball.extras?.wide > 0) return `${ball.extras.wide}wd`;
  if (ball.extras?.noBall > 0) return `${ball.extras.noBall + ball.runs}nb`;
  if (ball.extras?.bye > 0) return `${ball.extras.bye}b`;
  return String(ball.runs);
}

function groupByOver(balls) {
  const groups = [];
  const map = new Map();

  for (const ball of balls) {
    const key = `${ball.innings}-${ball.over}`;
    if (!map.has(key)) {
      const group = { key, innings: ball.innings, over: ball.over, balls: [] };
      map.set(key, group);
      groups.push(group);
    }
    map.get(key).balls.push(ball);
  }

  return groups;
}

export function BallFeed({ balls, loading, error, onRetry }) {
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  if (loading) {
    return (
      <section aria-label="Ball by ball feed" className="space-y-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-16 animate-pulse rounded-xl border border-slate-800 bg-slate-900/70 motion-reduce:animate-none"
          />
        ))}
      </section>
    );
  }

  if (error) {
    return (
      <section
        aria-label="Ball by ball feed"
        role="alert"
        className="flex items-center justify-between gap-3 rounded-xl border border-slate-700 bg-slate-900 p-4 text-sm text-slate-200"
      >
        <span>{error}</span>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="shrink-0 rounded-lg bg-lime-400 px-3 py-1.5 text-xs font-semibold text-slate-950 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
          >
            Retry
          </button>
        )}
      </section>
    );
  }

  if (balls.length === 0) {
    return (
      <section
        aria-label="Ball by ball feed"
        className="rounded-xl border border-slate-800 bg-slate-900/60 p-6 text-center text-sm text-slate-400"
      >
        Waiting for the first ball...
      </section>
    );
  }

  const newestFirst = [...balls].reverse();
  const visibleBalls = newestFirst.slice(0, visibleCount);
  const groups = groupByOver(visibleBalls);
  const hasOlder = newestFirst.length > visibleCount;

  return (
    <section aria-label="Ball by ball feed" className="space-y-4">
      {groups.map((group) => (
        <div key={group.key} className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-3">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Innings {group.innings} • Over {group.over}
          </h3>
          <ul className="space-y-2">
            {group.balls.map((ball) => {
              const badge = describeBall(ball);
              const isWicket = ball.wicket?.isWicket;
              const isBoundary = ball.runs === 4 || ball.runs === 6;

              return (
                <li
                  key={ball.seq}
                  className="rounded-lg border border-slate-800/70 bg-[#0b1324] px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-sm font-medium text-slate-100">
                      <span className="mr-2 text-xs text-slate-500 tabular-nums">#{ball.seq}</span>
                      {ball.bowler} to {ball.batter}
                    </p>
                    <span
                      className={`inline-flex h-6 min-w-7 shrink-0 items-center justify-center rounded px-2 text-xs font-bold tabular-nums ${
                        isWicket
                          ? 'bg-red-500/20 text-red-400'
                          : isBoundary
                            ? 'bg-lime-400/20 text-lime-400'
                            : 'bg-slate-800 text-slate-200'
                      }`}
                    >
                      {badge}
                    </span>
                  </div>
                  {ball.commentary && (
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">
                      {ball.commentary}
                    </p>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      {hasOlder && (
        <button
          type="button"
          onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
          className="w-full rounded-xl border border-slate-800 bg-slate-900 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400"
        >
          Load older
        </button>
      )}
    </section>
  );
}
