export function Leaderboard({ leaderboard, currentUserName }) {
  return (
    <section
      aria-label="Leaderboard"
      className="mt-4 rounded-xl border border-slate-800/80 bg-slate-900/60 p-4"
    >
      <h3 className="mb-3 text-sm font-semibold text-white">Leaderboard</h3>
      {leaderboard.length === 0 ? (
        <p className="text-xs text-slate-400">No scored predictions yet.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400">
                <th className="pb-2 font-medium">#</th>
                <th className="pb-2 font-medium">Player</th>
                <th className="pb-2 text-right font-medium">Pts</th>
                <th className="pb-2 text-right font-medium">Picks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {leaderboard.map((row) => {
                const isMe = currentUserName && row.name === currentUserName;
                return (
                  <tr
                    key={`${row.rank}-${row.name}`}
                    className={isMe ? 'bg-lime-400/10 text-lime-300' : 'text-slate-200'}
                  >
                    <td className="py-2 font-semibold tabular-nums">{row.rank}</td>
                    <td className="py-2 font-medium">
                      {row.name}
                      {isMe ? ' (You)' : ''}
                    </td>
                    <td className="py-2 text-right font-bold tabular-nums">{row.points}</td>
                    <td className="py-2 text-right text-slate-400 tabular-nums">
                      {row.predictions}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
