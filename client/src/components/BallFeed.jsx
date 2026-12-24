function describeBall(ball) {
  if (ball.wicket?.isWicket) {
    return `W (${ball.wicket.kind || 'out'})`;
  }
  if (ball.extras?.wide > 0) {
    return `${ball.extras.wide}wd`;
  }
  if (ball.extras?.noBall > 0) {
    return `${ball.extras.noBall + ball.runs}nb`;
  }
  if (ball.extras?.bye > 0) {
    return `${ball.extras.bye}b`;
  }
  return `${ball.runs}`;
}

export function BallFeed({ balls, loading, error }) {
  if (loading) {
    return (
      <section aria-label="Ball by ball feed" className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <p className="text-sm text-slate-400">Loading live feed...</p>
      </section>
    );
  }

  if (error) {
    return (
      <section
        aria-label="Ball by ball feed"
        role="alert"
        className="rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-sm text-rose-200"
      >
        {error}
      </section>
    );
  }

  if (balls.length === 0) {
    return (
      <section aria-label="Ball by ball feed" className="rounded-xl border border-slate-800 bg-slate-900 p-4">
        <p className="text-sm text-slate-400">Waiting for the first ball...</p>
      </section>
    );
  }

  const recent = [...balls].reverse().slice(0, 30);

  return (
    <section aria-label="Ball by ball feed" className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <h3 className="mb-3 text-sm font-semibold uppercase tracking-wider text-slate-400">
        Ball-by-Ball
      </h3>
      <ul className="space-y-2">
        {recent.map((ball) => {
          const badge = describeBall(ball);
          const isWicket = ball.wicket?.isWicket;
          const isBoundary = ball.runs === 4 || ball.runs === 6;

          return (
            <li
              key={ball.seq}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-2 text-sm"
            >
              <div className="min-w-0">
                <p className="truncate font-medium text-slate-200">
                  <span className="mr-2 text-xs text-slate-500">
                    Ov {ball.over} • #{ball.seq}
                  </span>
                  {ball.bowler} to {ball.batter}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold ${
                  isWicket
                    ? 'bg-rose-500/20 text-rose-300'
                    : isBoundary
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-slate-800 text-slate-200'
                }`}
              >
                {badge}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
