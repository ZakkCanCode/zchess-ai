const tournaments = [
  { name: 'Weekly Blitz Open', type: 'Blitz 3+2', players: 64, prize: 'Rating Points', status: 'Live', starts: 'Now' },
  { name: 'Beginner Friendly Cup', type: 'Rapid 10+5', players: 32, prize: 'Badge', status: 'Upcoming', starts: 'In 2h' },
  { name: 'ZChess.ai Monthly Championship', type: 'Classical 15+10', players: 128, prize: 'Trophy + ELO', status: 'Upcoming', starts: 'Tomorrow' },
  { name: 'Tactics Speed Run', type: 'Bullet 1+0', players: 256, prize: 'Rating Points', status: 'Finished', starts: 'Ended' },
];

const statusStyle = {
  Live:     { badge: 'text-success bg-success/10 border-success/25', dot: 'bg-success animate-pulse' },
  Upcoming: { badge: 'text-accent bg-accent/10 border-accent/25', dot: 'bg-accent' },
  Finished: { badge: 'text-muted bg-muted/10 border-muted/25', dot: 'bg-muted' },
};

export default function Tournaments() {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-primary font-bold" style={{ fontSize: 20 }}>Tournaments</h2>
          <p className="text-muted text-sm mt-0.5">Compete with players worldwide on ZChess.ai</p>
        </div>
        <button className="btn-primary">Create Tournament</button>
      </div>

      <div className="space-y-3">
        {tournaments.map((t) => {
          const s = statusStyle[t.status];
          return (
            <div key={t.name} className="card p-5 hover:border-accent/20 hover:shadow-card-hover transition-all duration-150">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-2 h-2 rounded-full shrink-0 ${s.dot}`} />
                  <div className="min-w-0">
                    <h3 className="text-primary font-semibold text-sm">{t.name}</h3>
                    <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                      <span className="text-muted text-xs">{t.type}</span>
                      <span className="text-muted text-xs">·</span>
                      <span className="text-muted text-xs">{t.players} players</span>
                      <span className="text-muted text-xs">·</span>
                      <span className="text-muted text-xs">Prize: {t.prize}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 ml-4">
                  <span className="text-muted text-xs">{t.starts}</span>
                  <span className={`text-xs px-2.5 py-1 rounded-full border font-medium ${s.badge}`}>{t.status}</span>
                  {t.status !== 'Finished' && (
                    <button className={t.status === 'Live' ? 'btn-primary py-1 px-3 text-xs' : 'btn-secondary py-1 px-3 text-xs'}>
                      {t.status === 'Live' ? 'Join Now' : 'Register'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
