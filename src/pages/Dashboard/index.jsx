import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  LineChart, Line, XAxis, YAxis, Tooltip,
  ResponsiveContainer, CartesianGrid, ReferenceLine,
} from 'recharts';
import { useStore } from '../../store/useStore';

/* ─── Constants ──────────────────────────────────────────────── */

const TIPS = [
  { text: "Every chess master was once a beginner. Focus on one weakness at a time.", author: "Savielly Tartakower" },
  { text: "When you don't know what to do, look for moves that improve your worst-placed piece.", author: "Silman's Principle" },
  { text: "Tactics flow from a superior position. First improve your pieces, then look for combinations.", author: "Bobby Fischer" },
  { text: "The blunder is always there, waiting to be made. Double-check captures and checks before every move.", author: "Savielly Tartakower" },
  { text: "If you see a good move, look for a better one. Spend 30 extra seconds before committing.", author: "Emanuel Lasker" },
  { text: "Knights need outposts. Place them where pawns can't kick them out and they become towers.", author: "Nimzowitsch" },
  { text: "Always ask: 'What is my opponent threatening?' before deciding your own plan.", author: "Training Principle" },
  { text: "The pin is mightier than the sword. Look for pinned pieces in every position.", author: "Fred Reinfeld" },
  { text: "Rooks belong on open files. Every time you place a rook on a closed file, a grandmaster cries.", author: "Silman" },
  { text: "Don't move the same piece twice in the opening unless absolutely forced. Development wins games.", author: "Opening Principle" },
  { text: "Passed pawns must be pushed. A passed pawn increases its power as it advances.", author: "Nimzowitsch" },
  { text: "The threat is stronger than the execution. Often you don't need to follow through.", author: "Aaron Nimzowitsch" },
  { text: "Castle early, castle often. King safety is paramount at every level of chess.", author: "Classical Principle" },
  { text: "In the endgame, bring your king to the center. It becomes a powerful fighting piece.", author: "Capablanca" },
  { text: "Doubled pawns aren't always weak. If they control key squares, they can be a strength.", author: "Positional Insight" },
  { text: "Control the center with pieces, not just pawns. A knight on e5 is worth more than a pawn on d4.", author: "Hypermodern Theory" },
  { text: "If you're losing, complicate. If you're winning, simplify. It's that simple.", author: "GM Principle" },
  { text: "Analyze your losses, not just your wins. You learn three times more from defeat.", author: "Training Maxim" },
  { text: "Never play a move you haven't looked at for at least 15 seconds. Instant moves cause blunders.", author: "Practical Chess" },
  { text: "Before any combination, make sure your king is safe. Brilliant attacks on open kings win games.", author: "Attack Theory" },
  { text: "An isolated pawn casts gloom over the whole chessboard and is a source of lasting worry.", author: "Siegbert Tarrasch" },
  { text: "The most important feature of the chess position is the activity of the pieces.", author: "Garry Kasparov" },
  { text: "Chess is 99% tactics. Learn your forks, pins, skewers, and discovered attacks cold.", author: "Richard Teichmann" },
  { text: "To win against yourself is a greater victory than to win against thousands.", author: "Applied to Chess" },
  { text: "A draw is a draw — except when you're up material. Convert your advantages relentlessly.", author: "Practical Endgame" },
  { text: "Look at the whole board. Players rated under 1000 lose games by missing threats on the other wing.", author: "Club Player Advice" },
  { text: "Good players know what squares to put their pieces on. Great players know why those squares.", author: "Positional Chess" },
  { text: "The best move is often a quiet one — a rook lift, a defensive improvement, a tempo gain.", author: "Practical Play" },
  { text: "Don't grab pawns in the opening. Each pawn costs a tempo, and tempo is everything early.", author: "Opening Theory" },
  { text: "Solving 10 puzzles a day for 90 days will improve your game more than any book you can read.", author: "Training Research" },
];

const MISSIONS = [
  "Solve 15 tactics puzzles",
  "Watch 1 video from your queue",
  "Annotate 1 game position",
];

const PHASES = [
  {
    n: 1, title: 'Foundations', short: '300–500',
    range: [0, 500],
    desc: 'Build solid fundamentals',
    completed: ['Piece values & movement', 'Basic checkmates', 'Opening principles'],
    remaining: ['Tactical patterns × 50', 'Simple endgames', 'Pawn structure basics'],
    milestone: 'Reach ELO 500',
  },
  {
    n: 2, title: 'Pattern Recognition', short: '500–700',
    range: [500, 700],
    desc: 'Sharpen tactical vision',
    completed: ['Foundations complete'],
    remaining: ['Tactical motif library', 'Opening repertoire', 'Rook endgames'],
    milestone: 'Reach ELO 700',
  },
  {
    n: 3, title: 'Thinking System', short: '700–1000',
    range: [700, 1000],
    desc: 'Develop a structured thought process',
    completed: [],
    remaining: ['Candidate moves method', 'Strategic planning', 'Clock management'],
    milestone: 'Reach ELO 1000',
  },
];

const VIDEOS_BY_GOAL = {
  tactical:    [
    { title: 'Beginner Tactics: Forks & Pins', duration: '18:42', channel: 'ZChess.ai' },
    { title: 'Skewers & Discovered Attacks', duration: '14:20', channel: 'ZChess.ai' },
  ],
  positional:  [
    { title: 'Positional Play Fundamentals', duration: '28:54', channel: 'ZChess.ai' },
    { title: 'Pawn Structure Masterclass', duration: '22:10', channel: 'ZChess.ai' },
  ],
  openings:    [
    { title: 'Opening Principles Explained', duration: '15:30', channel: 'ZChess.ai' },
    { title: 'Mastering the Sicilian Defense', duration: '34:15', channel: 'ZChess.ai' },
  ],
  allaround:   [
    { title: 'Beginner Tactics: Forks & Pins', duration: '18:42', channel: 'ZChess.ai' },
    { title: 'Opening Principles Explained', duration: '15:30', channel: 'ZChess.ai' },
  ],
};

const FALLBACK_VIDEOS = VIDEOS_BY_GOAL.allaround;

const SAMPLE_NOTES = [
  { id: 1, title: 'Sicilian Defense Tips', content: 'The d4 push is key. Control the center early and develop knights before bishops.', date: '2026-05-08' },
  { id: 2, title: 'Endgame Checklist', content: 'Activate king, create passed pawns, opposition is crucial in K+P endgames.', date: '2026-05-07' },
  { id: 3, title: 'Tactical Patterns', content: 'Forks, pins, skewers, discovered attacks. Look for loose pieces every move.', date: '2026-05-05' },
];

/* ─── Helpers ────────────────────────────────────────────────── */

function todayKey() {
  return new Date().toISOString().split('T')[0];
}

function generateEloHistory(startElo) {
  const days = 30;
  const now = new Date();
  let elo = Math.max(100, startElo - Math.round(Math.random() * 20 + 10));
  const data = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const bias  = 0.55; // slight upward trend
    const delta = Math.round((Math.random() - (1 - bias)) * 18);
    elo = Math.max(100, elo + delta);
    data.push({ date: label, elo, fullDate: d.toISOString().split('T')[0] });
  }
  // Force last point to exactly the store ELO
  data[data.length - 1].elo = startElo;
  return data;
}

function getCurrentPhase(elo) {
  for (const p of PHASES) if (elo < p.range[1]) return p;
  return PHASES[PHASES.length - 1];
}

function phaseProgress(elo, phase) {
  const [min, max] = phase.range;
  return Math.min(100, Math.max(0, Math.round(((elo - min) / (max - min)) * 100)));
}

function accuracyColor(pct) {
  if (pct >= 80) return '#22c55e';
  if (pct >= 60) return '#f59e0b';
  return '#ef4444';
}

/* ─── Tooltip ────────────────────────────────────────────────── */
function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: '#1a1a1a', border: '1px solid #1e1e1e', borderRadius: 8, padding: '8px 12px', fontSize: 12, fontFamily: 'Inter' }}>
      <p style={{ color: '#888', marginBottom: 2 }}>{label}</p>
      <p style={{ color: '#00d4ff', fontWeight: 600 }}>ELO {payload[0].value}</p>
    </div>
  );
}

/* ─── Sub-components ─────────────────────────────────────────── */

function StatCard({ label, value, sub, subColor, icon, accent }) {
  return (
    <div className="card p-4 hover:shadow-card-hover transition-all duration-150">
      <div className="flex items-start justify-between mb-2">
        <p className="text-muted text-xs uppercase tracking-wider font-medium">{label}</p>
        <div className="text-muted opacity-60">{icon}</div>
      </div>
      <p className="font-bold leading-none mb-1.5" style={{ fontSize: 28, color: accent || '#f5f5f5' }}>{value}</p>
      {sub && <p className="text-xs font-medium" style={{ color: subColor || '#888' }}>{sub}</p>}
    </div>
  );
}

function DailyMission({ checks, onToggle }) {
  const done  = checks.filter(Boolean).length;
  const pct   = Math.round((done / MISSIONS.length) * 100);
  return (
    <div id="tour-daily-mission" className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <h3 className="text-primary font-semibold text-base">Today's Mission</h3>
          <span
            className="text-xs font-semibold px-2 py-0.5 rounded-full"
            style={{ background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.2)', color: '#00d4ff' }}
          >
            AI Generated
          </span>
        </div>
        <span className="text-muted text-xs">{done}/{MISSIONS.length} done</span>
      </div>

      <div className="space-y-2.5 mb-4">
        {MISSIONS.map((task, i) => (
          <button
            key={i}
            onClick={() => onToggle(i)}
            className="w-full flex items-center gap-3 text-left group"
          >
            <div
              className="shrink-0 w-5 h-5 rounded flex items-center justify-center transition-all duration-150"
              style={{
                border: checks[i] ? 'none' : '1.5px solid #1e1e1e',
                background: checks[i] ? '#00d4ff' : 'transparent',
                boxShadow: checks[i] ? '0 0 8px rgba(0,212,255,0.4)' : 'none',
              }}
            >
              {checks[i] && (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#0a0a0a" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              )}
            </div>
            <span
              className="text-sm transition-all duration-150"
              style={{ color: checks[i] ? '#888' : '#f5f5f5', textDecoration: checks[i] ? 'line-through' : 'none' }}
            >
              {task}
            </span>
          </button>
        ))}
      </div>

      {/* Progress bar */}
      <div>
        <div className="h-1.5 bg-border rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${pct}%`,
              background: pct === 100
                ? 'linear-gradient(90deg, #00d4ff, #22c55e)'
                : '#00d4ff',
              boxShadow: pct > 0 ? '0 0 8px rgba(0,212,255,0.4)' : 'none',
            }}
          />
        </div>
        {pct === 100 && (
          <p className="text-xs mt-2 font-medium" style={{ color: '#22c55e' }}>
            Mission complete! Great work today.
          </p>
        )}
      </div>
    </div>
  );
}

function EloChart({ data, startElo }) {
  const weekAgo = data[data.length - 8]?.elo ?? startElo;
  const current = data[data.length - 1]?.elo ?? startElo;
  const weekChange = current - weekAgo;
  const domain = [
    Math.min(...data.map(d => d.elo)) - 15,
    Math.max(...data.map(d => d.elo)) + 15,
  ];

  return (
    <div className="card p-5 h-full">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-primary font-semibold text-base">ELO Progress</h3>
          <p className="text-muted text-xs mt-0.5">Last 30 days</p>
        </div>
        <div className="text-right">
          <p className="font-bold text-lg" style={{ color: '#00d4ff' }}>{current}</p>
          <p className="text-xs font-semibold mt-0.5" style={{ color: weekChange >= 0 ? '#22c55e' : '#ef4444' }}>
            {weekChange >= 0 ? '+' : ''}{weekChange} this week
          </p>
        </div>
      </div>
      <ResponsiveContainer width="100%" height={220}>
        <LineChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
          <CartesianGrid stroke="#1e1e1e" strokeDasharray="0" vertical={false} />
          <XAxis
            dataKey="date"
            stroke="transparent"
            tick={{ fill: '#555', fontSize: 10, fontFamily: 'Inter' }}
            tickLine={false}
            interval={4}
          />
          <YAxis
            stroke="transparent"
            tick={{ fill: '#555', fontSize: 10, fontFamily: 'Inter' }}
            tickLine={false}
            domain={domain}
            tickCount={5}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ stroke: '#1e1e1e', strokeWidth: 1 }} />
          <ReferenceLine y={startElo} stroke="#1e1e1e" strokeDasharray="4 4" />
          <Line
            type="monotone"
            dataKey="elo"
            stroke="#00d4ff"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: '#00d4ff', strokeWidth: 0 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function PhaseProgress({ elo }) {
  const phase    = getCurrentPhase(elo);
  const progress = phaseProgress(elo, phase);

  return (
    <div className="card p-5 h-full flex flex-col">
      <div className="mb-4">
        <div className="flex items-center gap-2 mb-1">
          <div
            className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold shrink-0"
            style={{ background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.2)', color: '#00d4ff' }}
          >
            {phase.n}
          </div>
          <h3 className="text-primary font-semibold text-base">Phase {phase.n}: {phase.title}</h3>
        </div>
        <p className="text-muted text-xs">{phase.desc}</p>
      </div>

      {/* Progress to next phase */}
      <div className="mb-5">
        <div className="flex justify-between text-xs mb-1.5">
          <span className="text-muted">ELO {phase.range[0]}</span>
          <span style={{ color: '#00d4ff' }} className="font-semibold">{progress}%</span>
          <span className="text-muted">ELO {phase.range[1]}</span>
        </div>
        <div className="h-2 bg-border rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, rgba(0,212,255,0.7), #00d4ff)',
              boxShadow: '0 0 8px rgba(0,212,255,0.35)',
            }}
          />
        </div>
      </div>

      {/* Completed items */}
      {phase.completed.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-semibold uppercase tracking-wider mb-2" style={{ color: '#22c55e' }}>Completed</p>
          <div className="space-y-1.5">
            {phase.completed.map((item) => (
              <div key={item} className="flex items-center gap-2 text-xs" style={{ color: '#555' }}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                <span style={{ textDecoration: 'line-through' }}>{item}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Remaining */}
      <div className="flex-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">Remaining</p>
        <div className="space-y-1.5">
          {phase.remaining.map((item) => (
            <div key={item} className="flex items-center gap-2 text-xs text-muted">
              <div className="w-1 h-1 rounded-full bg-border shrink-0" />
              {item}
            </div>
          ))}
        </div>
      </div>

      {/* Milestone */}
      <div
        className="mt-4 rounded-lg p-3 flex items-center gap-2"
        style={{ background: 'rgba(0,212,255,0.05)', border: '1px solid rgba(0,212,255,0.1)' }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#00d4ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="8" r="6"/><path d="M15.477 12.89L17 22l-5-3-5 3 1.523-9.11"/>
        </svg>
        <span className="text-xs" style={{ color: '#00d4ff' }}>Next milestone: <span className="font-semibold">{phase.milestone}</span></span>
      </div>
    </div>
  );
}

function RecentNotes({ navigate }) {
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-primary font-semibold text-base">Recent Notes</h3>
        <button
          onClick={() => navigate('/notes')}
          className="text-xs text-muted hover:text-accent transition-colors duration-150"
        >
          View all →
        </button>
      </div>
      <div className="space-y-3">
        {SAMPLE_NOTES.map((n) => (
          <button
            key={n.id}
            onClick={() => navigate('/notes')}
            className="w-full text-left p-3 rounded-lg border border-border hover:border-accent/20 hover:bg-white/2 transition-all duration-150 group"
          >
            <div className="flex items-start justify-between gap-2 mb-1">
              <p className="text-primary text-xs font-semibold group-hover:text-accent transition-colors duration-150">{n.title}</p>
              <span className="text-muted text-xs shrink-0">{n.date.slice(5)}</span>
            </div>
            <p className="text-muted text-xs leading-relaxed line-clamp-2">{n.content}</p>
          </button>
        ))}
      </div>
    </div>
  );
}

function WatchNext({ goal, navigate }) {
  const videos = VIDEOS_BY_GOAL[goal] || FALLBACK_VIDEOS;
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-primary font-semibold text-base">Watch Next</h3>
        <button
          onClick={() => navigate('/videos')}
          className="text-xs text-muted hover:text-accent transition-colors duration-150"
        >
          Library →
        </button>
      </div>
      <div className="space-y-3">
        {videos.map((v, i) => (
          <button
            key={i}
            onClick={() => navigate('/videos')}
            className="w-full flex gap-3 text-left group hover:bg-white/2 rounded-lg p-2 -mx-2 transition-all duration-150"
          >
            {/* Thumbnail */}
            <div
              className="shrink-0 w-24 h-16 rounded-lg flex items-center justify-center relative overflow-hidden"
              style={{ background: '#0a0a0a', border: '1px solid #1e1e1e' }}
            >
              <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(0,212,255,0.04), transparent)' }} />
              <div
                className="w-7 h-7 rounded-full flex items-center justify-center transition-all duration-150 group-hover:shadow-glow"
                style={{ background: 'rgba(0,212,255,0.12)', border: '1px solid rgba(0,212,255,0.2)' }}
              >
                <svg width="10" height="10" viewBox="0 0 24 24" fill="#00d4ff" strokeWidth="0">
                  <polygon points="5 3 19 12 5 21 5 3"/>
                </svg>
              </div>
              <span
                className="absolute bottom-1 right-1.5 text-xs font-medium"
                style={{ fontSize: 9, color: '#888' }}
              >
                {v.duration}
              </span>
            </div>
            {/* Info */}
            <div className="flex-1 min-w-0 py-0.5">
              <p className="text-primary text-xs font-semibold leading-snug group-hover:text-accent transition-colors duration-150 line-clamp-2">{v.title}</p>
              <p className="text-muted text-xs mt-1.5">{v.channel}</p>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ─── Main Dashboard ─────────────────────────────────────────── */

export default function Dashboard() {
  const storeElo    = useStore((s) => s.elo);
  const storeStreak = useStore((s) => s.streak);

  // Load profile from localStorage
  const profile = useMemo(() => {
    try { return JSON.parse(localStorage.getItem('zchess_profile') || '{}'); }
    catch { return {}; }
  }, []);

  const elo      = profile.elo || storeElo;
  const streak   = storeStreak;
  const goal     = profile.goal || 'allaround';
  const accuracy = 74; // deterministic placeholder — replace with real tracking later

  // ELO history — generated once, seeded by ELO so it's stable across renders
  const eloHistory = useMemo(() => generateEloHistory(elo), [elo]);

  // Daily tip — rotates by calendar day
  const tip = TIPS[new Date().getDate() % TIPS.length];

  // Mission checks — persisted per day
  const missionKey = `zchess_mission_${todayKey()}`;
  const [checks, setChecks] = useState(() => {
    try {
      const saved = localStorage.getItem(missionKey);
      return saved ? JSON.parse(saved) : [false, false, false];
    } catch { return [false, false, false]; }
  });

  function toggleCheck(i) {
    const next = checks.map((c, idx) => (idx === i ? !c : c));
    setChecks(next);
    localStorage.setItem(missionKey, JSON.stringify(next));
  }

  // Puzzles solved today — hardcoded for demo
  const puzzlesDone  = 8;
  const puzzlesGoal  = 15;

  const navigate = useNavigate();

  return (
    <div className="space-y-5 max-w-[1400px]">

      {/* AI Tip of the Day */}
      <div
        className="rounded-xl p-4 flex gap-4 items-start"
        style={{
          background: '#111',
          border: '1px solid #1e1e1e',
          borderLeft: '3px solid #00d4ff',
          boxShadow: '-4px 0 20px rgba(0,212,255,0.08)',
        }}
      >
        <div className="shrink-0 mt-0.5">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#00d4ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: '#00d4ff' }}>Tip of the Day</span>
          </div>
          <p className="text-primary text-sm leading-relaxed">"{tip.text}"</p>
          <p className="text-muted text-xs mt-1">— {tip.author}</p>
        </div>
      </div>

      {/* Stat cards — 4 cols */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Current ELO"
          value={elo}
          sub={`+${eloHistory[eloHistory.length-1].elo - eloHistory[eloHistory.length-8].elo} this week`}
          subColor="#22c55e"
          accent="#00d4ff"
          icon={
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
            </svg>
          }
        />
        <StatCard
          label="Daily Streak"
          value={streak}
          sub="days in a row"
          subColor="#f59e0b"
          icon={
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#f59e0b" strokeWidth="0">
              <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
            </svg>
          }
        />
        <StatCard
          label="Puzzles Today"
          value={`${puzzlesDone}/${puzzlesGoal}`}
          sub={`${puzzlesGoal - puzzlesDone} remaining`}
          subColor={puzzlesDone >= puzzlesGoal ? '#22c55e' : '#888'}
          icon={
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2v-4M9 21H5a2 2 0 0 1-2-2v-4m0 0h18"/>
            </svg>
          }
        />
        <StatCard
          label="Accuracy Rate"
          value={`${accuracy}%`}
          sub={accuracy >= 80 ? 'Excellent' : accuracy >= 60 ? 'Good — keep pushing' : 'Needs work'}
          subColor={accuracyColor(accuracy)}
          accent={accuracyColor(accuracy)}
          icon={
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><polyline points="16 12 12 8 8 12"/><line x1="12" y1="16" x2="12" y2="8"/>
            </svg>
          }
        />
      </div>

      {/* Daily Mission */}
      <DailyMission checks={checks} onToggle={toggleCheck} />

      {/* Main grid — ELO chart (2/3) + Phase (1/3) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <EloChart data={eloHistory} startElo={elo} />
        </div>
        <div className="lg:col-span-1">
          <PhaseProgress elo={elo} />
        </div>
      </div>

      {/* Bottom grid — Notes (1/2) + Watch Next (1/2) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <RecentNotes navigate={navigate} />
        <WatchNext goal={goal} navigate={navigate} />
      </div>

    </div>
  );
}
