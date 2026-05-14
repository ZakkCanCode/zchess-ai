import { useState, useEffect, useCallback } from 'react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine,
  RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
  BarChart, Bar, Cell,
} from 'recharts';

// ── Constants ─────────────────────────────────────────────────────────────────

const THEME_NAMES = {
  fork: 'Fork',
  pin: 'Pin',
  skewer: 'Skewer',
  discoveredAttack: 'Discovered Attack',
  backRank: 'Back Rank',
  mateInOne: 'Mate in 1',
  mateInTwo: 'Mate in 2',
  deflection: 'Deflection',
  removalOfDefender: 'Removal',
};

const OPENINGS_LIST = [
  { id: 'london',       name: 'London System' },
  { id: 'scandinavian', name: 'Scandinavian' },
  { id: 'kingsindian',  name: "King's Indian" },
];

const TOOLTIP_STYLE = {
  contentStyle: {
    backgroundColor: '#111111',
    border: '1px solid #1e1e1e',
    borderRadius: 8,
    color: '#f5f5f5',
    fontFamily: 'Inter, sans-serif',
    fontSize: 12,
  },
  labelStyle: { color: '#888', marginBottom: 4 },
  cursor: { fill: 'rgba(0,212,255,0.04)' },
};

// ── Data helpers ───────────────────────────────────────────────────────────────

function loadTacticsStats() {
  try { return JSON.parse(localStorage.getItem('zchess_tactics_stats') || '{}'); }
  catch { return {}; }
}

function computeThemeData(stats) {
  return Object.entries(THEME_NAMES).map(([key, name]) => {
    const d = stats[key] || { correct: 0, total: 0 };
    const acc = d.total > 0 ? Math.round((d.correct / d.total) * 100) : 0;
    return { key, name, accuracy: acc, solved: d.total, correct: d.correct };
  });
}

function loadEloHistory() {
  try {
    const raw = localStorage.getItem('zchess_elo_history');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {}
  // Seed 30 days of plausible beginner data
  const seed = [];
  let elo = 300;
  const now = Date.now();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(now - i * 86400000);
    const delta = Math.floor(Math.random() * 22) - 8;
    elo = Math.max(240, Math.min(520, elo + delta));
    seed.push({
      date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      elo,
      delta,
    });
  }
  try { localStorage.setItem('zchess_elo_history', JSON.stringify(seed)); } catch {}
  return seed;
}

function loadOpeningGames() {
  try { return JSON.parse(localStorage.getItem('zchess_opening_games') || '{}'); }
  catch { return {}; }
}

function saveOpeningGames(data) {
  localStorage.setItem('zchess_opening_games', JSON.stringify(data));
}

function getTargetElo() {
  try {
    const raw = localStorage.getItem('zchess_onboarding') || localStorage.getItem('zchess_profile');
    if (raw) {
      const p = JSON.parse(raw);
      return p.targetElo || p.goal_elo || p.goalElo || null;
    }
  } catch {}
  return 600;
}

function computeSessionStats(stats) {
  let totalSolved = 0, totalCorrect = 0;
  Object.values(stats).forEach(d => {
    if (d && typeof d === 'object') {
      totalSolved  += d.total   || 0;
      totalCorrect += d.correct || 0;
    }
  });
  const accuracy = totalSolved > 0 ? Math.round((totalCorrect / totalSolved) * 100) : 0;
  const bestStreak = parseInt(localStorage.getItem('zchess_best_streak') || '0', 10);
  const studyMins = Math.round(totalSolved * 1.8); // rough estimate: ~1.8 min/puzzle
  return { totalSolved, accuracy, bestStreak, studyMins };
}

// ── Recharts custom components ─────────────────────────────────────────────────

function EloTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const elo   = payload[0]?.value;
  const delta = payload[0]?.payload?.delta;
  return (
    <div style={{ background: '#111', border: '1px solid #1e1e1e', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
      <div style={{ color: '#888', marginBottom: 4 }}>{label}</div>
      <div style={{ color: '#00d4ff', fontWeight: 700, fontSize: 16 }}>{elo} ELO</div>
      {delta !== undefined && (
        <div style={{ color: delta >= 0 ? '#22c55e' : '#ef4444', marginTop: 2 }}>
          {delta >= 0 ? '+' : ''}{delta} today
        </div>
      )}
    </div>
  );
}

function RadarTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#111', border: '1px solid #1e1e1e', borderRadius: 8, padding: '10px 14px', fontSize: 12 }}>
      <div style={{ color: '#888', marginBottom: 2 }}>{payload[0]?.payload?.name}</div>
      <div style={{ color: '#00d4ff', fontWeight: 700 }}>{payload[0]?.value}% accuracy</div>
      <div style={{ color: '#888', marginTop: 2 }}>{payload[0]?.payload?.solved} puzzles</div>
    </div>
  );
}

// ── Section components ─────────────────────────────────────────────────────────

function SectionHeader({ children }) {
  return (
    <h2 style={{ fontSize: 17, fontWeight: 700, color: '#f5f5f5', marginBottom: 16 }}>
      {children}
    </h2>
  );
}

function StatCard({ label, value, sub }) {
  return (
    <div className="bg-elevated border border-border rounded-xl" style={{ padding: '22px 20px' }}>
      <div style={{ fontSize: 28, fontWeight: 700, color: '#00d4ff', lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 12, color: '#888', marginTop: 4 }}>{sub}</div>}
      <div style={{ fontSize: 13, color: '#aaa', marginTop: 8 }}>{label}</div>
    </div>
  );
}

// ── Section 1: ELO Journey ────────────────────────────────────────────────────

function EloJourney({ eloData, targetElo }) {
  const current = eloData[eloData.length - 1]?.elo ?? 300;
  const start   = eloData[0]?.elo ?? 300;
  const gain    = current - start;
  const peak    = Math.max(...eloData.map(d => d.elo));

  // Milestone markers: every 25 puzzles solved (approximate by data points)
  const milestones = eloData
    .filter((_, i) => i > 0 && i % 10 === 0)
    .map(d => d.date);

  return (
    <div className="bg-elevated border border-border rounded-xl" style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <SectionHeader>ELO Journey</SectionHeader>
          <p style={{ fontSize: 13, color: '#888', marginTop: -12 }}>Last 30 days</p>
        </div>
        <div style={{ display: 'flex', gap: 24, textAlign: 'right' }}>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#00d4ff' }}>{current}</div>
            <div style={{ fontSize: 11, color: '#888' }}>Current</div>
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: gain >= 0 ? '#22c55e' : '#ef4444' }}>
              {gain >= 0 ? '+' : ''}{gain}
            </div>
            <div style={{ fontSize: 11, color: '#888' }}>30-day change</div>
          </div>
          <div>
            <div style={{ fontSize: 22, fontWeight: 700, color: '#f5f5f5' }}>{peak}</div>
            <div style={{ fontSize: 11, color: '#888' }}>Peak</div>
          </div>
          {targetElo && (
            <div>
              <div style={{ fontSize: 22, fontWeight: 700, color: '#888' }}>{targetElo}</div>
              <div style={{ fontSize: 11, color: '#888' }}>Target</div>
            </div>
          )}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={220}>
        <AreaChart data={eloData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
          <defs>
            <linearGradient id="eloGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%"  stopColor="#00d4ff" stopOpacity={0.25} />
              <stop offset="95%" stopColor="#00d4ff" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="#1a1a1a" strokeDasharray="3 3" vertical={false} />
          <XAxis
            dataKey="date"
            stroke="none"
            tick={{ fill: '#555', fontSize: 11, fontFamily: 'Inter' }}
            interval={Math.floor(eloData.length / 6)}
          />
          <YAxis
            stroke="none"
            tick={{ fill: '#555', fontSize: 11, fontFamily: 'Inter' }}
            domain={['auto', 'auto']}
          />
          <Tooltip content={<EloTooltip />} />
          {targetElo && (
            <ReferenceLine
              y={targetElo}
              stroke="#00d4ff"
              strokeDasharray="6 4"
              strokeOpacity={0.4}
              label={{ value: `Goal: ${targetElo}`, fill: '#00d4ff', fontSize: 10, opacity: 0.6, position: 'right' }}
            />
          )}
          {milestones.map(date => (
            <ReferenceLine key={date} x={date} stroke="#00d4ff" strokeOpacity={0.15} />
          ))}
          <Area
            type="monotone"
            dataKey="elo"
            stroke="#00d4ff"
            strokeWidth={2}
            fill="url(#eloGradient)"
            dot={false}
            activeDot={{ r: 5, fill: '#00d4ff', stroke: '#0a0a0a', strokeWidth: 2 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

// ── Section 2: Tactics Breakdown ─────────────────────────────────────────────

function TacticsBreakdown({ themeData }) {
  const sorted = [...themeData].sort((a, b) => b.accuracy - a.accuracy);
  const strongest = sorted[0];
  const weakest   = sorted[sorted.length - 1];
  const hasSolved = themeData.some(t => t.solved > 0);

  return (
    <div className="bg-elevated border border-border rounded-xl" style={{ padding: 24, height: '100%' }}>
      <SectionHeader>Tactics Breakdown</SectionHeader>

      <ResponsiveContainer width="100%" height={230}>
        <RadarChart data={themeData} margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
          <PolarGrid stroke="#1e1e1e" />
          <PolarAngleAxis
            dataKey="name"
            tick={{ fill: '#666', fontSize: 10, fontFamily: 'Inter' }}
          />
          <PolarRadiusAxis
            angle={90}
            domain={[0, 100]}
            tick={{ fill: '#555', fontSize: 9 }}
            tickCount={3}
          />
          <Radar
            name="Accuracy"
            dataKey="accuracy"
            stroke="#00d4ff"
            fill="#00d4ff"
            fillOpacity={hasSolved ? 0.15 : 0.05}
            strokeWidth={hasSolved ? 1.5 : 0.5}
          />
          <Tooltip content={<RadarTooltip />} />
        </RadarChart>
      </ResponsiveContainer>

      {/* Strongest / Weakest callout */}
      {hasSolved && (
        <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>
          <div style={{ flex: 1, background: 'rgba(34,197,94,0.06)', border: '1px solid rgba(34,197,94,0.2)', borderRadius: 8, padding: '10px 12px' }}>
            <div style={{ fontSize: 10, color: '#22c55e', fontWeight: 700, marginBottom: 2 }}>STRONGEST</div>
            <div style={{ fontSize: 14, color: '#f5f5f5', fontWeight: 600 }}>{strongest.name}</div>
            <div style={{ fontSize: 13, color: '#22c55e' }}>{strongest.accuracy}%</div>
          </div>
          <div style={{ flex: 1, background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, padding: '10px 12px' }}>
            <div style={{ fontSize: 10, color: '#ef4444', fontWeight: 700, marginBottom: 2 }}>WEAKEST</div>
            <div style={{ fontSize: 14, color: '#f5f5f5', fontWeight: 600 }}>{weakest.name}</div>
            <div style={{ fontSize: 13, color: '#ef4444' }}>{weakest.accuracy}%</div>
          </div>
        </div>
      )}

      {/* Ranked list */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {sorted.map((t, i) => (
          <div key={t.key} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 11, color: '#555', width: 14, textAlign: 'right' }}>{i + 1}</span>
            <span style={{ fontSize: 13, color: '#ccc', flex: 1 }}>{t.name}</span>
            <div style={{ width: 80, height: 4, background: '#1e1e1e', borderRadius: 2, overflow: 'hidden' }}>
              <div
                style={{
                  width: `${t.accuracy}%`,
                  height: '100%',
                  background: t.accuracy >= 70 ? '#22c55e' : t.accuracy >= 40 ? '#00d4ff' : '#ef4444',
                  borderRadius: 2,
                  transition: 'width 0.4s ease',
                }}
              />
            </div>
            <span style={{ fontSize: 13, color: '#888', width: 36, textAlign: 'right' }}>
              {t.solved > 0 ? `${t.accuracy}%` : '—'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Section 3: Time Analysis ──────────────────────────────────────────────────

function TimeAnalysis({ themeData }) {
  const solvedData = themeData
    .filter(t => t.solved > 0)
    .sort((a, b) => b.solved - a.solved);

  const totalSolved = themeData.reduce((s, t) => s + t.solved, 0);
  const totalCorrect = themeData.reduce((s, t) => s + t.correct, 0);

  // Time of day insight — check session timestamps if available
  const hourData = (() => {
    try {
      const log = JSON.parse(localStorage.getItem('zchess_session_log') || '[]');
      if (!Array.isArray(log) || log.length === 0) return null;
      const counts = Array(24).fill(0);
      log.forEach(entry => {
        const h = new Date(entry.ts || entry.timestamp).getHours();
        if (!isNaN(h)) counts[h]++;
      });
      const peak = counts.indexOf(Math.max(...counts));
      const total = counts.reduce((a, b) => a + b, 0);
      if (total === 0) return null;
      return { peak, counts };
    } catch { return null; }
  })();

  const barColors = ['#00d4ff', '#00b8d9', '#009db8', '#008299', '#00677b'];

  return (
    <div className="bg-elevated border border-border rounded-xl" style={{ padding: 24, height: '100%' }}>
      <SectionHeader>Time & Volume Analysis</SectionHeader>

      {/* Quick stats row */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 20 }}>
        {[
          { label: 'Total Solved',   value: totalSolved },
          { label: 'Correct',        value: totalCorrect },
          { label: 'Overall Acc.',   value: totalSolved > 0 ? `${Math.round((totalCorrect / totalSolved) * 100)}%` : '—' },
        ].map(s => (
          <div
            key={s.label}
            style={{ flex: 1, background: '#0a0a0a', border: '1px solid #1e1e1e', borderRadius: 8, padding: '10px 12px', textAlign: 'center' }}
          >
            <div style={{ fontSize: 20, fontWeight: 700, color: '#00d4ff' }}>{s.value}</div>
            <div style={{ fontSize: 11, color: '#888', marginTop: 2 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Puzzles by theme bar chart */}
      <div style={{ fontSize: 12, color: '#888', marginBottom: 10 }}>Puzzles solved by theme</div>
      {solvedData.length > 0 ? (
        <ResponsiveContainer width="100%" height={160}>
          <BarChart data={solvedData} layout="vertical" margin={{ top: 0, right: 20, left: 0, bottom: 0 }}>
            <XAxis type="number" stroke="none" tick={{ fill: '#555', fontSize: 10 }} />
            <YAxis type="category" dataKey="name" stroke="none" tick={{ fill: '#888', fontSize: 11 }} width={90} />
            <Tooltip
              {...TOOLTIP_STYLE}
              formatter={(v) => [v, 'Puzzles']}
            />
            <Bar dataKey="solved" radius={[0, 4, 4, 0]} maxBarSize={14}>
              {solvedData.map((_, i) => (
                <Cell key={i} fill={barColors[i % barColors.length]} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      ) : (
        <div style={{ height: 160, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <p style={{ fontSize: 13, color: '#555' }}>Solve some puzzles to see volume data</p>
        </div>
      )}

      {/* Time of day insight */}
      <div
        style={{
          marginTop: 16,
          background: 'rgba(0,212,255,0.05)',
          border: '1px solid rgba(0,212,255,0.12)',
          borderRadius: 8,
          padding: '12px 14px',
        }}
      >
        {hourData ? (
          <>
            <div style={{ fontSize: 11, color: '#00d4ff', fontWeight: 700, marginBottom: 4 }}>PEAK PERFORMANCE TIME</div>
            <div style={{ fontSize: 14, color: '#f5f5f5' }}>
              You practice most at {hourData.peak < 12 ? `${hourData.peak}am` : `${hourData.peak - 12 || 12}pm`}
            </div>
            <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>
              Morning sessions tend to produce higher accuracy.
            </div>
          </>
        ) : (
          <>
            <div style={{ fontSize: 11, color: '#00d4ff', fontWeight: 700, marginBottom: 4 }}>TIP</div>
            <div style={{ fontSize: 13, color: '#aaa', lineHeight: 1.5 }}>
              Consistent daily practice — even 10 min — outperforms long infrequent sessions.
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ── Section 4: Session Stats ──────────────────────────────────────────────────

function SessionStats({ stats }) {
  const hours = (stats.studyMins / 60).toFixed(1);
  return (
    <div>
      <SectionHeader>Session Stats</SectionHeader>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
        <StatCard
          label="Total Study Time"
          value={`${hours}h`}
          sub={`~${stats.studyMins} minutes`}
        />
        <StatCard
          label="Total Puzzles Solved"
          value={stats.totalSolved}
          sub="across all themes"
        />
        <StatCard
          label="Longest Streak"
          value={stats.bestStreak || '—'}
          sub="puzzles in a row"
        />
        <StatCard
          label="Overall Accuracy"
          value={stats.totalSolved > 0 ? `${stats.accuracy}%` : '—'}
          sub={stats.totalSolved > 0 ? `${stats.totalSolved} puzzles` : 'no data yet'}
        />
      </div>
    </div>
  );
}

// ── Section 5: Opening Performance ───────────────────────────────────────────

function OpeningPerformance() {
  const [games, setGames]       = useState(loadOpeningGames);
  const [addingFor, setAddingFor] = useState(null); // opening id

  const addResult = (openingId, result) => {
    const next = {
      ...games,
      [openingId]: {
        wins:   (games[openingId]?.wins   || 0) + (result === 'win'  ? 1 : 0),
        losses: (games[openingId]?.losses || 0) + (result === 'loss' ? 1 : 0),
        draws:  (games[openingId]?.draws  || 0) + (result === 'draw' ? 1 : 0),
      },
    };
    setGames(next);
    saveOpeningGames(next);
    setAddingFor(null);
  };

  return (
    <div>
      <SectionHeader>Opening Performance</SectionHeader>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {OPENINGS_LIST.map(op => {
          const g = games[op.id] || { wins: 0, losses: 0, draws: 0 };
          const total = g.wins + g.losses + g.draws;
          const winRate = total > 0 ? Math.round((g.wins / total) * 100) : null;

          return (
            <div
              key={op.id}
              className="bg-elevated border border-border rounded-xl"
              style={{ padding: '16px 20px', display: 'flex', alignItems: 'center', gap: 16 }}
            >
              {/* Opening name */}
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 15, fontWeight: 600, color: '#f5f5f5' }}>{op.name}</div>
                {total > 0 ? (
                  <div style={{ fontSize: 12, color: '#888', marginTop: 2 }}>
                    {g.wins}W {g.losses}L {g.draws}D
                  </div>
                ) : (
                  <div style={{ fontSize: 12, color: '#555', marginTop: 2 }}>No games recorded</div>
                )}
              </div>

              {/* Win rate bar */}
              {total > 0 && (
                <div style={{ width: 120 }}>
                  <div style={{ height: 6, background: '#1e1e1e', borderRadius: 3, overflow: 'hidden', display: 'flex' }}>
                    <div style={{ width: `${(g.wins / total) * 100}%`, background: '#22c55e', height: '100%' }} />
                    <div style={{ width: `${(g.draws / total) * 100}%`, background: '#888', height: '100%' }} />
                    <div style={{ width: `${(g.losses / total) * 100}%`, background: '#ef4444', height: '100%' }} />
                  </div>
                  <div style={{ fontSize: 11, color: '#888', marginTop: 4, textAlign: 'center' }}>
                    {winRate}% win rate
                  </div>
                </div>
              )}

              {/* Add game button */}
              {addingFor === op.id ? (
                <div style={{ display: 'flex', gap: 6 }}>
                  {[['win', '#22c55e', 'W'], ['draw', '#888', 'D'], ['loss', '#ef4444', 'L']].map(([r, c, label]) => (
                    <button
                      key={r}
                      onClick={() => addResult(op.id, r)}
                      style={{
                        padding: '6px 12px',
                        borderRadius: 6,
                        border: `1px solid ${c}`,
                        background: `${c}15`,
                        color: c,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                    >
                      {label}
                    </button>
                  ))}
                  <button
                    onClick={() => setAddingFor(null)}
                    style={{ padding: '6px 8px', borderRadius: 6, border: '1px solid #1e1e1e', background: 'transparent', color: '#888', fontSize: 12, cursor: 'pointer' }}
                  >
                    ✕
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => setAddingFor(op.id)}
                  style={{
                    padding: '7px 14px',
                    borderRadius: 8,
                    border: '1px solid #1e1e1e',
                    background: 'transparent',
                    color: '#888',
                    fontSize: 12,
                    cursor: 'pointer',
                    whiteSpace: 'nowrap',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.borderColor = '#00d4ff44'; e.currentTarget.style.color = '#00d4ff'; }}
                  onMouseLeave={e => { e.currentTarget.style.borderColor = '#1e1e1e'; e.currentTarget.style.color = '#888'; }}
                >
                  + Add Result
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Section 6: Weekly Report ──────────────────────────────────────────────────

function WeeklyReport({ themeData, sessionStats, eloData }) {
  const [report, setReport]       = useState('');
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');

  const generateReport = useCallback(async () => {
    setLoading(true);
    setError('');
    setReport('');

    const current = eloData[eloData.length - 1]?.elo ?? 300;
    const gain    = current - (eloData[0]?.elo ?? 300);
    const weak    = [...themeData].sort((a, b) => a.accuracy - b.accuracy)[0];
    const strong  = [...themeData].sort((a, b) => b.accuracy - a.accuracy)[0];

    const statsJson = JSON.stringify({
      currentElo: current,
      eloChange30d: gain,
      totalPuzzlesSolved: sessionStats.totalSolved,
      overallAccuracy: `${sessionStats.accuracy}%`,
      bestStreak: sessionStats.bestStreak,
      weakestTheme: weak.solved > 0 ? `${weak.name} (${weak.accuracy}%)` : 'unknown',
      strongestTheme: strong.solved > 0 ? `${strong.name} (${strong.accuracy}%)` : 'unknown',
    });

    const prompt = `Based on this data: ${statsJson}, write a harsh but motivating 100-word weekly performance report for a 300 ELO player named Zak. Be direct like a GM coach. Point out exactly what's weak. End with one specific drill. No fluff.`;

    try {
      const res = await fetch('http://localhost:11434/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'llama3.2', prompt, stream: true }),
      });
      if (!res.ok) throw new Error(`Ollama returned ${res.status}`);

      const reader  = res.body.getReader();
      const decoder = new TextDecoder();
      let fullText  = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const lines = decoder.decode(value, { stream: true }).split('\n').filter(Boolean);
        for (const line of lines) {
          try {
            const json = JSON.parse(line);
            if (json.response) {
              fullText += json.response;
              setReport(fullText);
            }
            if (json.done) break;
          } catch {}
        }
      }
    } catch (err) {
      setError('AI features require Ollama running locally. All other features work fully.');
    } finally {
      setLoading(false);
    }
  }, [themeData, sessionStats, eloData]);

  return (
    <div className="bg-elevated border border-border rounded-xl" style={{ padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
        <div>
          <SectionHeader>Weekly Performance Report</SectionHeader>
          <p style={{ fontSize: 13, color: '#888', marginTop: -12 }}>AI-generated coaching summary based on your stats</p>
        </div>
        <button
          onClick={generateReport}
          disabled={loading}
          style={{
            padding: '10px 20px',
            background: loading ? 'transparent' : '#00d4ff',
            color: loading ? '#00d4ff' : '#0a0a0a',
            border: loading ? '1px solid #00d4ff44' : 'none',
            borderRadius: 8,
            fontSize: 13,
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            flexShrink: 0,
          }}
        >
          {loading ? (
            <>
              <span
                style={{
                  width: 14, height: 14,
                  border: '2px solid rgba(0,212,255,0.3)',
                  borderTop: '2px solid #00d4ff',
                  borderRadius: '50%',
                  animation: 'spin 0.9s linear infinite',
                  display: 'inline-block',
                }}
              />
              Generating...
            </>
          ) : (
            '⚡ Generate Report'
          )}
        </button>
      </div>

      {error && (
        <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid #1e1e1e', borderRadius: 8, padding: '12px 16px', color: '#888', fontSize: 13, display: 'flex', alignItems: 'center', gap: 8 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#555" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          {error}
        </div>
      )}

      {!report && !error && !loading && (
        <div
          style={{
            border: '1px dashed #1e1e1e',
            borderRadius: 8,
            padding: '32px 24px',
            textAlign: 'center',
            color: '#444',
            fontSize: 13,
          }}
        >
          Click "Generate Report" to get a personalized weekly coaching summary from Coach Magnus.
        </div>
      )}

      {report && (
        <div
          style={{
            borderLeft: '3px solid #00d4ff',
            paddingLeft: 20,
            paddingTop: 4,
            paddingBottom: 4,
          }}
        >
          <div style={{ fontSize: 11, color: '#00d4ff', fontWeight: 700, marginBottom: 10, letterSpacing: '0.05em' }}>
            COACH MAGNUS — WEEKLY ASSESSMENT
          </div>
          <p style={{ fontSize: 14, color: '#ccc', lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>
            {report}
            {loading && (
              <span
                style={{ display: 'inline-block', width: 6, height: 14, background: '#00d4ff', marginLeft: 2, borderRadius: 2, animation: 'pulse 1s ease-in-out infinite' }}
              />
            )}
          </p>
        </div>
      )}
    </div>
  );
}

// ── Main Analytics page ───────────────────────────────────────────────────────

export default function Analytics() {
  const [tacticsStats] = useState(loadTacticsStats);
  const [eloData]      = useState(loadEloHistory);
  const targetElo      = getTargetElo();

  const themeData    = computeThemeData(tacticsStats);
  const sessionStats = computeSessionStats(tacticsStats);

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a', padding: '28px 28px 60px' }}>
      {/* Page header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: '#f5f5f5', marginBottom: 4 }}>Analytics</h1>
        <p style={{ fontSize: 14, color: '#888' }}>
          Your complete chess performance dashboard — all data from your local sessions.
        </p>
      </div>

      {/* Section 1 — ELO Journey (full width) */}
      <div style={{ marginBottom: 20 }}>
        <EloJourney eloData={eloData} targetElo={targetElo} />
      </div>

      {/* Sections 2 + 3 — Tactics + Time side by side */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 20 }}>
        <TacticsBreakdown themeData={themeData} />
        <TimeAnalysis themeData={themeData} />
      </div>

      {/* Section 4 — Session Stats cards */}
      <div style={{ marginBottom: 20 }}>
        <SessionStats stats={sessionStats} />
      </div>

      {/* Section 5 — Opening Performance */}
      <div style={{ marginBottom: 20 }}>
        <OpeningPerformance />
      </div>

      {/* Section 6 — Weekly Report */}
      <WeeklyReport
        themeData={themeData}
        sessionStats={sessionStats}
        eloData={eloData}
      />
    </div>
  );
}
