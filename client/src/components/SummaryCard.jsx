export function SummaryCard({ summary }) {
  if (!summary || !Array.isArray(summary.highlights)) {
    return null;
  }

  return (
    <section
      aria-label="Innings Summary"
      className="rounded-xl border border-cyan-400/30 bg-slate-900/70 p-4"
    >
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
        Innings {summary.innings} Summary
      </h3>
      <ul className="space-y-1.5 text-xs text-slate-200">
        {summary.highlights.map((line, idx) => (
          <li key={idx} className="flex gap-2">
            <span className="font-bold text-lime-400">•</span>
            <span>{line}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
