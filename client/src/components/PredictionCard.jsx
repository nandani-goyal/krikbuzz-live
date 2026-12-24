const BUCKETS = ['0-5', '6-10', '11+'];

export function PredictionCard({
  openOver,
  submitted,
  predictionState,
  statusMessage,
  submitting,
  onSubmit,
}) {
  return (
    <section aria-label="Over Prediction">
      <h3>Over Prediction</h3>
      <p>
        Open: Innings {openOver.innings}, Over {openOver.over}
      </p>
      <p>State: {predictionState}</p>

      <div>
        {BUCKETS.map((bucket) => (
          <button
            key={bucket}
            type="button"
            disabled={submitting}
            onClick={() => onSubmit(bucket)}
          >
            {bucket}
          </button>
        ))}
      </div>

      {submitted && (
        <p>
          Your pick: {submitted.bucket} (Innings {submitted.innings}, Over {submitted.over})
          {submitted.settled ? ` — Points: ${submitted.points}` : ''}
        </p>
      )}

      {statusMessage && <p role="status">{statusMessage}</p>}
    </section>
  );
}
