import { EmptyStateIcon, MedalIcon, TrophyIcon } from './Icons3D.jsx';

export function Leaderboard({ leaderboard, currentUserName }) {
  if (leaderboard.length === 0) {
    return (
      <section
        aria-label="Leaderboard"
        className="flex flex-col items-center gap-2 rounded-xl border border-slate-800/80 bg-slate-900/60 p-8 text-center"
      >
        <EmptyStateIcon />
        <p className="text-sm text-slate-300">No scored predictions yet.</p>
      </section>
    );
  }

  const topThree = leaderboard.slice(0, 3);

  return (
    <section aria-label="Leaderboard" className="space-y-4">
      <div className="flex items-center gap-2">
        <TrophyIcon size={24} />
        <h3 className="text-base font-semibold text-white">Leaderboard</h3>
      </div>

      {/* Top 3 cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {topThree.map((row) => {
          const isMe = currentUserName && row.name === currentUserName;
          return (
            <div
              key={`${row.rank}-${row.name}`}
              className={`flex items-center gap-3 rounded-xl border p-3 ${
                isMe
                  ? 'border-lime-400/50 bg-lime-400/10'
                  : 'border-slate-800 bg-slate-900/70'
              }`}
            >
              <MedalIcon rank={row.rank} size={32} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-white">
                  {row.name}
                  {isMe ? ' (You)' : ''}
                </p>
                <p className="text-xs text-lime-400 tabular-nums">
                  {row.points} pts • {row.predictions} picks
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full table */}
      <div className="overflow-x-auto rounded-xl border border-slate-800/80 bg-slate-900/60 p-4">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th className="pb-2 font-medium">Rank</th>
              <th className="pb-2 font-medium">Player</th>
              <th className="pb-2 text-right font-medium">Points</th>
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
                  <td className="py-2.5 font-semibold tabular-nums">{row.rank}</td>
                  <td className="py-2.5 font-medium">
                    {row.name}
                    {isMe ? ' (You)' : ''}
                  </td>
                  <td className="py-2.5 text-right font-bold tabular-nums">{row.points}</td>
                  <td className="py-2.5 text-right text-slate-300 tabular-nums">
                    {row.predictions}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
