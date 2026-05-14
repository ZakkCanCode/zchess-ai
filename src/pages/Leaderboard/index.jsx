const players = [
  { rank: 1,  name: 'Magnus_AI',    elo: 2847, wins: 312, country: 'NO', badge: '👑' },
  { rank: 2,  name: 'TacticalBeast', elo: 2701, wins: 288, country: 'US', badge: '🥈' },
  { rank: 3,  name: 'EndgamePro',   elo: 2650, wins: 265, country: 'RU', badge: '🥉' },
  { rank: 4,  name: 'SicilianKing', elo: 2510, wins: 201, country: 'IN', badge: null },
  { rank: 5,  name: 'BlitzQueen',   elo: 2488, wins: 195, country: 'CN', badge: null },
  { rank: 6,  name: 'PawnStorm99',  elo: 2342, wins: 178, country: 'DE', badge: null },
  { rank: 7,  name: 'KnightFork',   elo: 2201, wins: 155, country: 'FR', badge: null },
  { rank: 8,  name: 'You',          elo: 300,  wins: 22,  country: '—',  badge: null, isYou: true },
];

export default function Leaderboard() {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-primary font-bold" style={{ fontSize: 20 }}>Leaderboard</h2>
        <p className="text-muted text-sm mt-0.5">Top ZChess.ai players worldwide</p>
      </div>

      {/* Top 3 podium */}
      <div className="grid grid-cols-3 gap-4">
        {[players[1], players[0], players[2]].map((p, i) => (
          <div
            key={p.name}
            className={`card p-5 text-center ${i === 1 ? 'border-accent/30 shadow-card-hover' : ''}`}
            style={i === 1 ? { boxShadow: '0 4px 32px rgba(0,212,255,0.12)' } : {}}
          >
            <div className="text-2xl mb-1">{p.badge}</div>
            <p className={`font-bold text-sm ${i === 1 ? 'text-accent' : 'text-primary'}`}>{p.name}</p>
            <p className={`font-bold mt-1 ${i === 1 ? 'text-accent text-xl' : 'text-primary text-base'}`}>{p.elo}</p>
            <p className="text-muted text-xs">ELO</p>
          </div>
        ))}
      </div>

      {/* Full table */}
      <div className="card overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="px-4 py-3 text-left text-xs text-muted font-medium uppercase tracking-wider">#</th>
              <th className="px-4 py-3 text-left text-xs text-muted font-medium uppercase tracking-wider">Player</th>
              <th className="px-4 py-3 text-right text-xs text-muted font-medium uppercase tracking-wider">ELO</th>
              <th className="px-4 py-3 text-right text-xs text-muted font-medium uppercase tracking-wider">Wins</th>
              <th className="px-4 py-3 text-right text-xs text-muted font-medium uppercase tracking-wider">Country</th>
            </tr>
          </thead>
          <tbody>
            {players.map((p) => (
              <tr
                key={p.name}
                className={`border-b border-border last:border-0 transition-colors duration-100 ${
                  p.isYou ? 'bg-accent/5' : 'hover:bg-white/2'
                }`}
              >
                <td className="px-4 py-3">
                  <span className={`font-semibold ${p.rank <= 3 ? 'text-accent' : 'text-muted'}`}>
                    {p.rank}
                  </span>
                </td>
                <td className="px-4 py-3">
                  <span className={`font-medium ${p.isYou ? 'text-accent' : 'text-primary'}`}>
                    {p.name} {p.isYou && <span className="text-xs text-muted ml-1">(you)</span>}
                  </span>
                </td>
                <td className="px-4 py-3 text-right">
                  <span className={`font-semibold ${p.isYou ? 'text-accent' : 'text-primary'}`}>{p.elo}</span>
                </td>
                <td className="px-4 py-3 text-right text-muted">{p.wins}</td>
                <td className="px-4 py-3 text-right text-muted">{p.country}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
