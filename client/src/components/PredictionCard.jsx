const BUCKETS = ['0-5', '6-10', '11+'];

export function PredictionCard({
  openOver,
  submitted,
  lastResult,
  predictionState,
  statusMessage,
  submitting,
  onSubmit,
}) {
  return (
    <section
      aria-label="Over Prediction"
      className="rounded-xl border border-slate-800/80 bg-slate-900/60 p-4"
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-white">Over Prediction</h3>
          <p className="text-xs text-slate-400">
            Open: Innings {openOver.innings}, Over {openOver.over}
          </p>
        </div>
        <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-xs font-medium capitalize text-slate-200">
          {predictionState}
        </span>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2">
        {BUCKETS.map((bucket) => {
          const isPicked =
            submitted?.bucket === bucket &&
            submitted?.innings === openOver.innings &&
            submitted?.over === openOver.over;

          return (
            <button
              key={bucket}
              type="button"
              disabled={submitting}
              onClick={() => onSubmit(bucket)}
              className={`rounded-xl border py-3 text-sm font-bold tabular-nums transition-colors motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-lime-400 disabled:opacity-50 ${
                isPicked
                  ? 'border-lime-400 bg-lime-400/15 text-lime-400'
                  : 'border-slate-700 bg-[#0b1324] text-slate-100 hover:border-slate-500'
              }`}
            >
              {bucket}
            </button>
          );
        })}
      </div>

      {submitted && (
        <p className="mt-3 text-xs text-slate-300">
          Active pick: <span className="font-semibold text-lime-400">{submitted.bucket}</span> (Inn{' '}
          {submitted.innings}, Ov {submitted.over})
        </p>
      )}

      {lastResult && (
        <p className="mt-1 text-xs text-slate-400">
          Last result: <span className="font-semibold text-slate-200">{lastResult.bucket}</span>{' '}
          (Inn {lastResult.innings}, Ov {lastResult.over}) • +{lastResult.points} pts
        </p>
      )}

      {statusMessage && (
        <p role="status" className="mt-2 text-xs text-slate-300">
          {statusMessage}
        </p>
      )}
    </section>
  );
}
