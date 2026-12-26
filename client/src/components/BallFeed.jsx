import { useState } from 'react';
import {
  EmptyStateIcon,
  FourBadgeIcon,
  SixBadgeIcon,
  WicketStumpsIcon,
} from './Icons3D.jsx';

const PAGE_SIZE = 24;

function outcomeLabel(ball) {
  if (ball.wicket?.isWicket) return 'WICKET';
  if (ball.extras?.wide > 0) return `${ball.extras.wide} WIDE`;
  if (ball.extras?.noBall > 0) return `${ball.extras.noBall + ball.runs} NO BALL`;
  if (ball.extras?.bye > 0) return `${ball.extras.bye} BYE`;
  if (ball.runs === 4) return 'FOUR';
  if (ball.runs === 6) return 'SIX';
  if (ball.runs === 0) return 'DOT';
  return `${ball.runs} RUN${ball.runs === 1 ? '' : 'S'}`;
}

function ballOverLabel(ball) {
  const legal = ball.totals?.legalBalls ?? 0;
  const ballInOver = legal % 6 === 0 && legal > 0 ? 6 : legal % 6;
  return `${ball.over - 1}.${ballInOver}`;
}

function groupByOver(balls) {
  const groups = [];
  const map = new Map();

  for (const ball of balls) {
    const key = `${ball.cycle ?? 1}-${ball.innings}-${ball.over}`;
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
            className="h-14 animate-pulse rounded-lg bg-slate-900/70 motion-reduce:animate-none"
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
        className="flex flex-col items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/50 p-8 text-center text-sm text-slate-300"
      >
        <EmptyStateIcon />
        <p>Waiting for the first ball...</p>
      </section>
    );
  }

  const newestFirst = [...balls].reverse();
  const visibleBalls = newestFirst.slice(0, visibleCount);
  const groups = groupByOver(visibleBalls);
  const hasOlder = newestFirst.length > visibleCount;

  return (
    <section aria-label="Ball by ball feed" className="space-y-6">
      {groups.map((group) => {
        const overRuns = group.balls.reduce(
          (sum, b) =>
            sum + b.runs + (b.extras?.wide || 0) + (b.extras?.noBall || 0) + (b.extras?.bye || 0),
          0
        );
        const overWickets = group.balls.filter((b) => b.wicket?.isWicket).length;
        const legalCount = group.balls.filter(
          (b) => (b.extras?.wide || 0) === 0 && (b.extras?.noBall || 0) === 0
        ).length;
        const bowler = group.balls[0]?.bowler || '';
        const isComplete = legalCount >= 6;

        return (
          <div key={group.key}>
            {/* Over summary bar */}
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-900/90 px-3 py-2 text-xs">
              <span className="font-semibold text-slate-200">
                {isComplete
                  ? `Over ${group.over} • ${overRuns} runs, ${overWickets} wkt`
                  : `Over ${group.over} in progress`}
              </span>
              <span className="text-slate-300">{bowler}</span>
            </div>

            {/* Vertical timeline */}
            <ul className="space-y-4">
              {group.balls.map((ball) => {
                const isWicket = ball.wicket?.isWicket;
                const isFour = ball.runs === 4;
                const isSix = ball.runs === 6;
                const label = outcomeLabel(ball);

                return (
                  <li key={ball.seq} className="flex gap-3">
                    <div className="w-10 shrink-0 pt-0.5 text-right text-xs font-semibold text-slate-400 tabular-nums">
                      {ballOverLabel(ball)}
                    </div>

                    <div className="relative flex flex-col items-center">
                      <span
                        className={`mt-1.5 h-2.5 w-2.5 rounded-full ${
                          isWicket
                            ? 'bg-red-500'
                            : isFour || isSix
                              ? 'bg-lime-400'
                              : 'bg-slate-600'
                        }`}
                      />
                      <span className="mt-1 w-px flex-1 bg-slate-800" />
                    </div>

                    <div className="min-w-0 flex-1 pb-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {isFour && <FourBadgeIcon size={20} />}
                        {isSix && <SixBadgeIcon size={20} />}
                        {isWicket && <WicketStumpsIcon size={20} />}
                        <span
                          className={`text-xs font-bold tracking-wide ${
                            isWicket
                              ? 'text-red-400'
                              : isFour || isSix
                                ? 'text-lime-400'
                                : 'text-slate-200'
                          }`}
                        >
                          {label}
                        </span>
                        <span className="text-xs text-slate-300">
                          {ball.bowler} to {ball.batter}
                        </span>
                      </div>
                      {ball.commentary && (
                        <p className="mt-1 text-xs leading-relaxed text-slate-300">
                          {ball.commentary}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}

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
