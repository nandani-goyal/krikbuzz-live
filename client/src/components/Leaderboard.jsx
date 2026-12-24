export function Leaderboard({ leaderboard }) {
  return (
    <section aria-label="Leaderboard">
      <h3>Leaderboard</h3>
      {leaderboard.length === 0 ? (
        <p>No scored predictions yet.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Rank</th>
              <th>Name</th>
              <th>Points</th>
              <th>Predictions</th>
            </tr>
          </thead>
          <tbody>
            {leaderboard.map((row) => (
              <tr key={`${row.rank}-${row.name}`}>
                <td>{row.rank}</td>
                <td>{row.name}</td>
                <td>{row.points}</td>
                <td>{row.predictions}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
