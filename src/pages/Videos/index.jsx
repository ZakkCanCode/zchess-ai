import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

/* ─── Video Library ──────────────────────────────────────────── */

const VIDEOS = [
  {
    id: 'v1', youtubeId: 'Ao9iOeK_jvU',
    title: 'Chess Fundamentals #1: Undefended Pieces',
    channel: 'John Bartholomew', channelCode: 'JB', duration: '14 min',
    topics: ['Fundamentals'], eloRange: '0–600', eloMin: 0, eloMax: 600,
    section: 'essentials',
    description: 'The single most important concept for beginners: how to spot and exploit undefended pieces on every move.',
    notes: [
      { id: 'n1', text: '📌 Always check if any piece on the board is undefended before moving', tags: [] },
      { id: 'n2', text: '⚠️ Hanging pieces are the #1 reason beginners lose — check every move', tags: [] },
      { id: 'n3', text: '✅ After your opponent moves, ask: did they leave anything hanging?', tags: [] },
      { id: 'n4', text: '🧠 Undefended pieces are called "targets" — your job is to attack them', tags: [] },
      { id: 'n5', text: '📌 A piece is undefended if capturing it wins material with no recapture', tags: [] },
    ],
  },
  {
    id: 'v2', youtubeId: '8kdjSqNcViw',
    title: 'Chess Fundamentals #5: Trades',
    channel: 'John Bartholomew', channelCode: 'JB', duration: '18 min',
    topics: ['Fundamentals', 'Strategy'], eloRange: '0–800', eloMin: 0, eloMax: 800,
    section: 'essentials',
    description: 'Learn when to trade pieces and when to avoid exchanges. Every trade should serve a purpose.',
    notes: [
      { id: 'n1', text: '📌 Before every trade ask: what am I gaining by making this exchange?', tags: [] },
      { id: 'n2', text: '⚠️ Never trade just to trade — every exchange should serve a purpose', tags: [] },
      { id: 'n3', text: '✅ Trade when it activates your pieces or improves your pawn structure', tags: [] },
      { id: 'n4', text: '🧠 Piece values: Pawn=1, Knight=3, Bishop=3, Rook=5, Queen=9', tags: [] },
      { id: 'n5', text: '📌 Trading your bad bishop for their good knight can be a great deal', tags: [] },
    ],
  },
  {
    id: 'v3', youtubeId: 'Ytkf3qZTj74',
    title: 'GM Naroditsky Speedrun Pt. 1',
    channel: 'Daniel Naroditsky', channelCode: 'DN', duration: '32 min',
    topics: ['Strategy', 'Beginner'], eloRange: '300–700', eloMin: 300, eloMax: 700,
    section: 'essentials',
    description: 'GM Danya starts from 400 ELO and explains every single decision — the most instructional chess content online.',
    notes: [
      { id: 'n1', text: '📌 At low ELO: develop pieces fast, control the center, castle early', tags: [] },
      { id: 'n2', text: '⚠️ Do not bring your queen out early — it gets chased and loses tempo', tags: [] },
      { id: 'n3', text: '✅ Knights before bishops — knights need more moves to find good squares', tags: [] },
      { id: 'n4', text: '🧠 Every move should do at least one of: develop, attack, or defend', tags: [] },
      { id: 'n5', text: '📌 Castle within the first 10 moves in almost every game', tags: [] },
    ],
  },
  {
    id: 'v4', youtubeId: 'U2huVf1l4UE',
    title: 'Climbing the Rating Ladder: Up to 1000',
    channel: 'John Bartholomew', channelCode: 'JB', duration: '25 min',
    topics: ['Strategy', 'Beginner'], eloRange: '400–1000', eloMin: 400, eloMax: 1000,
    section: 'essentials',
    description: 'Bartholomew plays a 600-rated player and explains every decision — perfect for plateaued beginners.',
    notes: [
      { id: 'n1', text: '📌 Players under 1000 lose almost exclusively to tactics — not strategy', tags: [] },
      { id: 'n2', text: '⚠️ Stop moving the same piece twice in the opening unless forced to', tags: [] },
      { id: 'n3', text: '✅ After castling, connect your rooks by clearing the back rank', tags: [] },
      { id: 'n4', text: '🧠 Look at your opponent\'s last move first — what are they threatening?', tags: [] },
      { id: 'n5', text: '📌 The player who blunders last loses — just stop blundering', tags: [] },
    ],
  },
  {
    id: 'v5', youtubeId: '6IegDENuxU4',
    title: 'How to Study Chess Openings',
    channel: 'GothamChess', channelCode: 'GC', duration: '19 min',
    topics: ['Openings', 'Study'], eloRange: '0–1200', eloMin: 0, eloMax: 1200,
    section: 'openings',
    description: 'The correct way to learn openings at every rating level — why memorizing 20 moves is useless under 1000.',
    notes: [
      { id: 'n1', text: '📌 Under 1000 ELO: don\'t memorize openings — learn principles instead', tags: [] },
      { id: 'n2', text: '⚠️ Memorizing 20 moves of theory is wasted effort at 300–600 ELO', tags: [] },
      { id: 'n3', text: '✅ Learn 3 opening principles: control center, develop, castle', tags: [] },
      { id: 'n4', text: '🧠 If your opponent plays a weird move, ask: what did they threaten?', tags: [] },
      { id: 'n5', text: '📌 Pick ONE opening per color and stick to it for at least 3 months', tags: [] },
    ],
  },
  {
    id: 'v6', youtubeId: 'vdWhVkITCZM',
    title: 'Kasparov\'s Immortal Game 1999',
    channel: 'GothamChess', channelCode: 'GC', duration: '21 min',
    topics: ['Famous Games'], eloRange: 'All Levels', eloMin: 0, eloMax: 9999,
    section: 'famous',
    description: 'Kasparov vs Topalov — the most brilliant attacking game of the 20th century, analyzed move by move.',
    notes: [
      { id: 'n1', text: '📌 Kasparov sacrificed his queen to create an unstoppable attack', tags: [] },
      { id: 'n2', text: '⚠️ Material doesn\'t matter when the king is exposed — activity wins', tags: [] },
      { id: 'n3', text: '✅ Study this game to understand what "initiative" means in chess', tags: [] },
      { id: 'n4', text: '🧠 Every sacrifice was calculated — Kasparov saw 15+ moves ahead', tags: [] },
      { id: 'n5', text: '📌 The lesson: a coordinated attack beats a material advantage', tags: [] },
    ],
  },
  {
    id: 'v7', youtubeId: 'A82NI_42kgY',
    title: 'Fischer\'s Game of the Century',
    channel: 'agadmator', channelCode: 'AG', duration: '16 min',
    topics: ['Famous Games'], eloRange: 'All Levels', eloMin: 0, eloMax: 9999,
    section: 'famous',
    description: '13-year-old Bobby Fischer\'s legendary queen sacrifice against Donald Byrne — one of the most analyzed games ever.',
    notes: [
      { id: 'n1', text: '📌 13-year-old Fischer sacrificed his queen on move 17 — and won', tags: [] },
      { id: 'n2', text: '⚠️ Never underestimate your opponent\'s tactical ideas — even at 300 ELO', tags: [] },
      { id: 'n3', text: '✅ Active, coordinated pieces beat a queen — study this concept', tags: [] },
      { id: 'n4', text: '🧠 The queen sacrifice works because Black\'s pieces dominated every square', tags: [] },
      { id: 'n5', text: '📌 This game teaches: piece activity > material count', tags: [] },
    ],
  },
  {
    id: 'v8', youtubeId: 'oWA_GuZJpKg',
    title: 'Morphy\'s Opera Game — Every Move Explained',
    channel: 'chessbrah', channelCode: 'CB', duration: '13 min',
    topics: ['Famous Games', 'Openings'], eloRange: 'All Levels', eloMin: 0, eloMax: 9999,
    section: 'famous',
    description: 'Paul Morphy\'s 1858 masterpiece — the textbook example of why development and open lines win games.',
    notes: [
      { id: 'n1', text: '📌 Morphy developed ALL his pieces before attacking — the model game', tags: [] },
      { id: 'n2', text: '⚠️ Never attack before your pieces are developed — it backfires', tags: [] },
      { id: 'n3', text: '✅ Rooks on open files, bishops on long diagonals = perfect coordination', tags: [] },
      { id: 'n4', text: '🧠 Every move Morphy played either developed a piece or opened a line', tags: [] },
      { id: 'n5', text: '📌 This is the textbook example of why opening principles exist', tags: [] },
    ],
  },
  // Coming soon videos (real titles, IDs not yet available)
  {
    id: 'v9', youtubeId: null,
    title: 'Forks: The Most Powerful Tactic',
    channel: 'GothamChess', channelCode: 'GC', duration: '~14 min',
    topics: ['Tactics', 'Beginner'], eloRange: '200–900', eloMin: 200, eloMax: 900,
    section: 'tactics',
    description: 'Master knight and pawn forks — the tactic that wins the most games below 1000 ELO.',
    notes: [
      { id: 'n1', text: '📌 A fork attacks two pieces at once — one must be lost', tags: [] },
      { id: 'n2', text: '⚠️ Knight forks are hardest to see — always check knight hops', tags: [] },
      { id: 'n3', text: '✅ Look for undefended pieces when setting up a fork', tags: [] },
      { id: 'n4', text: '🧠 The "family fork" hits king, queen, and rook simultaneously', tags: [] },
      { id: 'n5', text: '📌 Pawn forks are often underestimated — a pawn attacking two pieces', tags: [] },
    ],
  },
  {
    id: 'v10', youtubeId: null,
    title: 'Back Rank Weakness — Win More Games',
    channel: 'GothamChess', channelCode: 'GC', duration: '~11 min',
    topics: ['Tactics', 'Endgames'], eloRange: '400–1000', eloMin: 400, eloMax: 1000,
    section: 'tactics',
    description: 'The back rank is a death trap for beginners. Learn to exploit it and avoid it in your own games.',
    notes: [
      { id: 'n1', text: '📌 Back rank mate happens when the king is trapped behind pawns', tags: [] },
      { id: 'n2', text: '⚠️ Always create a "luft" — move a pawn to give your king an escape square', tags: [] },
      { id: 'n3', text: '✅ A rook or queen on the back rank when opponent can\'t recapture = winning tactic', tags: [] },
      { id: 'n4', text: '🧠 Deflection is key: remove the defender of the back rank first', tags: [] },
      { id: 'n5', text: '📌 Check all rook-to-8th-rank moves when opponent is castled', tags: [] },
    ],
  },
  {
    id: 'v11', youtubeId: null,
    title: 'London System: Complete Opening Guide',
    channel: 'GothamChess', channelCode: 'GC', duration: '~24 min',
    topics: ['Openings'], eloRange: '300–1400', eloMin: 300, eloMax: 1400,
    section: 'openings',
    description: 'The most reliable beginner opening — solid setup, clear plans, works at every level.',
    notes: [
      { id: 'n1', text: '📌 London setup: d4, Nf3, Bf4 — always the same regardless of Black\'s moves', tags: [] },
      { id: 'n2', text: '⚠️ Don\'t play the London if you want to learn chess deeply — it\'s a crutch at high ELO', tags: [] },
      { id: 'n3', text: '✅ Ideal for beginners: predictable structure, clear middlegame plans', tags: [] },
      { id: 'n4', text: '🧠 Key plan: e3, Be2, 0-0, then Ne5 or a kingside attack with h4', tags: [] },
      { id: 'n5', text: '📌 London vs King\'s Indian: play c4 to challenge Black\'s center', tags: [] },
    ],
  },
  {
    id: 'v12', youtubeId: null,
    title: 'Deflection & Removal of the Defender',
    channel: 'GothamChess', channelCode: 'GC', duration: '~19 min',
    topics: ['Tactics', 'Intermediate'], eloRange: '700–1300', eloMin: 700, eloMax: 1300,
    section: 'tactics',
    description: 'The most advanced beginner tactic — removing the piece that holds your opponent\'s position together.',
    notes: [
      { id: 'n1', text: '📌 Ask: which piece is doing the most work for my opponent?', tags: [] },
      { id: 'n2', text: '⚠️ Don\'t deflect a defender unless you have a concrete follow-up', tags: [] },
      { id: 'n3', text: '✅ Trade away or sacrifice to remove the key defender', tags: [] },
      { id: 'n4', text: '🧠 Deflection ≠ exchange: you often give material to remove the defender', tags: [] },
      { id: 'n5', text: '📌 Look for overloaded pieces — pieces defending two things at once', tags: [] },
    ],
  },
];

/* ─── Course sequence (for video learners) ───────────────────── */
const COURSE_SEQUENCE = ['v3', 'v1', 'v2', 'v4', 'v5', 'v6', 'v7', 'v8'];

/* ─── Tag config ─────────────────────────────────────────────── */
const HASHTAGS = [
  { tag: '#explain',   label: '#explain',   desc: 'Get AI explanation',  color: '#00d4ff' },
  { tag: '#important', label: '#important', desc: 'Highlight in cyan',   color: '#f59e0b' },
  { tag: '#quiz',      label: '#quiz',      desc: 'Add to quiz bank',    color: '#22c55e' },
  { tag: '#rewatch',   label: '#rewatch',   desc: 'Mark for rewatch',    color: '#8b5cf6' },
];

/* ─── Helpers ─────────────────────────────────────────────────── */
function thumb(youtubeId) {
  return `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`;
}
function loadBookmarks() {
  try { return JSON.parse(localStorage.getItem('zchess_bookmarks') || '[]'); } catch { return []; }
}
function saveBookmarks(ids) { localStorage.setItem('zchess_bookmarks', JSON.stringify(ids)); }
function loadCourseProgress() {
  try { return JSON.parse(localStorage.getItem('zchess_course_progress') || '[]'); } catch { return []; }
}
function saveCourseProgress(ids) { localStorage.setItem('zchess_course_progress', JSON.stringify(ids)); }
function loadVideoNotes(videoId) {
  try { return JSON.parse(localStorage.getItem(`zchess_vnotes_${videoId}`) || 'null'); } catch { return null; }
}
function saveVideoNotes(videoId, data) {
  localStorage.setItem(`zchess_vnotes_${videoId}`, JSON.stringify(data));
}
function getLearningStyle() {
  try { return JSON.parse(localStorage.getItem('zchess_profile') || '{}').learningStyle || null; } catch { return null; }
}

async function ollamaExplain(concept) {
  try {
    const res = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: 'llama3.2',
        prompt: `Explain this chess concept in detail for a 300 ELO player: "${concept}". Be practical and concrete. Max 3 sentences.`,
        stream: false,
      }),
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.response || null;
  } catch { return null; }
}

/* ─── Avatar ──────────────────────────────────────────────────── */
const AVATAR_COLORS = { JB: '#7c3aed', GC: '#dc2626', DN: '#2563eb', AG: '#d97706', CB: '#059669' };
function Avatar({ code, size = 24 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', fontSize: size * 0.38,
      fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: AVATAR_COLORS[code] || '#333', color: '#fff', flexShrink: 0,
    }}>{code}</div>
  );
}

/* ─── ELO Range Filter ───────────────────────────────────────── */
const ELO_FILTERS = [
  { label: 'All Levels', min: 0, max: 9999 },
  { label: '0–400',      min: 0, max: 400  },
  { label: '400–800',    min: 400, max: 800 },
  { label: '800–1200',   min: 800, max: 1200 },
];

/* ─── Tag badge ──────────────────────────────────────────────── */
function TopicBadge({ topic }) {
  const colors = {
    Fundamentals: ['rgba(34,197,94,0.12)', '#22c55e', 'rgba(34,197,94,0.25)'],
    Tactics:      ['rgba(245,158,11,0.12)', '#f59e0b', 'rgba(245,158,11,0.25)'],
    Strategy:     ['rgba(0,212,255,0.08)',  '#00d4ff', 'rgba(0,212,255,0.25)'],
    Openings:     ['rgba(139,92,246,0.12)', '#8b5cf6', 'rgba(139,92,246,0.25)'],
    Endgames:     ['rgba(6,182,212,0.12)',  '#06b6d4', 'rgba(6,182,212,0.25)'],
    'Famous Games':['rgba(236,72,153,0.12)','#ec4899', 'rgba(236,72,153,0.25)'],
    Beginner:     ['rgba(34,197,94,0.08)',  '#22c55e', 'rgba(34,197,94,0.2)'],
    Intermediate: ['rgba(245,158,11,0.08)', '#f59e0b', 'rgba(245,158,11,0.2)'],
    Study:        ['rgba(0,212,255,0.06)',  '#00d4ff', 'rgba(0,212,255,0.2)'],
  };
  const [bg, color, border] = colors[topic] || ['rgba(255,255,255,0.05)', '#888', 'rgba(255,255,255,0.1)'];
  return (
    <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 20, background: bg, color, border: `1px solid ${border}` }}>
      {topic}
    </span>
  );
}

/* ─── Video Card (grid view) ────────────────────────────────── */
function VideoCard({ video, bookmarked, onBookmark, onWatch, courseIdx, courseUnlocked }) {
  const isCourse = courseIdx >= 0;
  const locked   = isCourse && !courseUnlocked;

  return (
    <div style={{
      background: '#111', border: `1px solid ${locked ? '#1a1a1a' : '#1e1e1e'}`,
      borderRadius: 10, overflow: 'hidden', display: 'flex', flexDirection: 'column',
      opacity: locked ? 0.55 : 1,
      transition: 'border-color 0.15s, box-shadow 0.15s',
    }}
      onMouseEnter={e => { if (!locked) { e.currentTarget.style.borderColor = 'rgba(0,212,255,0.25)'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,212,255,0.08)'; }}}
      onMouseLeave={e => { e.currentTarget.style.borderColor = locked ? '#1a1a1a' : '#1e1e1e'; e.currentTarget.style.boxShadow = 'none'; }}
    >
      {/* Thumbnail */}
      <div style={{ position: 'relative', aspectRatio: '16/9', overflow: 'hidden', background: '#0d0d0d' }}>
        {video.youtubeId ? (
          <img
            src={thumb(video.youtubeId)}
            alt={video.title}
            loading="lazy"
            style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
            onError={e => { e.target.style.display = 'none'; }}
          />
        ) : (
          <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 6 }}>
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#333" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <span style={{ fontSize: 11, color: '#444', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}>Coming Soon</span>
          </div>
        )}
        {/* Duration badge */}
        <span style={{ position: 'absolute', bottom: 6, right: 6, background: 'rgba(0,0,0,0.8)', color: '#f5f5f5', fontSize: 11, fontWeight: 600, padding: '2px 7px', borderRadius: 4 }}>
          {video.duration}
        </span>
        {/* Course lock overlay */}
        {locked && (
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#555" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          </div>
        )}
        {/* Course position badge */}
        {isCourse && courseUnlocked && (
          <div style={{ position: 'absolute', top: 6, left: 6, background: '#00d4ff', color: '#0a0a0a', fontSize: 10, fontWeight: 800, padding: '2px 8px', borderRadius: 20 }}>
            #{courseIdx + 1}
          </div>
        )}
        {/* Bookmark */}
        <button onClick={(e) => { e.stopPropagation(); onBookmark(video.id); }}
          style={{ position: 'absolute', top: 6, right: 6, background: 'rgba(0,0,0,0.7)', border: 'none', borderRadius: 6, cursor: 'pointer', padding: 4, color: bookmarked ? '#00d4ff' : '#888', lineHeight: 0 }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill={bookmarked ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
          </svg>
        </button>
      </div>

      {/* Card body */}
      <div style={{ padding: '12px 14px', flex: 1, display: 'flex', flexDirection: 'column', gap: 7 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: '#f5f5f5', lineHeight: 1.4, margin: 0 }}>{video.title}</p>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <Avatar code={video.channelCode} size={20} />
          <span style={{ fontSize: 12, color: '#888' }}>{video.channel}</span>
          <span style={{ marginLeft: 'auto', fontSize: 11, color: '#555', background: '#1a1a1a', border: '1px solid #222', padding: '1px 7px', borderRadius: 4 }}>
            {video.eloRange}
          </span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
          {video.topics.map(t => <TopicBadge key={t} topic={t} />)}
        </div>
        <button
          onClick={() => !locked && onWatch(video)}
          disabled={locked}
          style={{
            marginTop: 4, padding: '7px 0', borderRadius: 6, fontSize: 12, fontWeight: 700,
            cursor: locked ? 'not-allowed' : 'pointer', border: 'none',
            background: locked ? '#1a1a1a' : video.youtubeId ? '#00d4ff' : '#1a1a1a',
            color: locked ? '#444' : video.youtubeId ? '#0a0a0a' : '#555',
          }}>
          {locked ? '🔒 Locked' : video.youtubeId ? 'Watch →' : 'Coming Soon'}
        </button>
      </div>
    </div>
  );
}

/* ─── Section header ──────────────────────────────────────────── */
function SectionHeader({ title, subtitle, accent = '#00d4ff' }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <h2 style={{ fontSize: 16, fontWeight: 800, color: '#f5f5f5', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ width: 3, height: 16, background: accent, borderRadius: 2, display: 'inline-block', flexShrink: 0 }} />
        {title}
      </h2>
      {subtitle && <p style={{ fontSize: 13, color: '#888', margin: '4px 0 0 11px' }}>{subtitle}</p>}
    </div>
  );
}

function VideoGrid({ videos, bookmarks, onBookmark, onWatch, courseProgress, learningStyle }) {
  if (videos.length === 0) return (
    <div style={{ padding: '48px 0', textAlign: 'center', color: '#555' }}>
      <div style={{ fontSize: 28, marginBottom: 10 }}>🔍</div>
      <div style={{ fontSize: 14, fontWeight: 600 }}>No videos match your filters</div>
    </div>
  );
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
      {videos.map(v => {
        const courseIdx = COURSE_SEQUENCE.indexOf(v.id);
        const completedCount = courseProgress.length;
        const courseUnlocked = courseIdx < 0 || courseIdx === 0 || courseProgress.includes(COURSE_SEQUENCE[courseIdx - 1]);
        return (
          <VideoCard key={v.id} video={v} bookmarked={bookmarks.includes(v.id)}
            onBookmark={onBookmark} onWatch={onWatch}
            courseIdx={learningStyle === 'video' ? courseIdx : -1}
            courseUnlocked={courseUnlocked}
          />
        );
      })}
    </div>
  );
}

/* ─── AI Notes Panel ────────────────────────────────────────── */
function AINotesPanel({ video, onClose }) {
  const [notes, setNotes] = useState(() => {
    const saved = loadVideoNotes(video.id);
    return saved ? saved.bullets : video.notes.map(n => ({ ...n, tags: [], explanation: null, explLoading: false, expanded: false }));
  });
  const [userText, setUserText] = useState(() => loadVideoNotes(video.id)?.userText || '');
  const [hashMenu, setHashMenu] = useState({ open: false, pos: 0, filter: '' });
  const [recording, setRecording] = useState(false);
  const textareaRef = useRef(null);
  const recognitionRef = useRef(null);

  // Persist on change
  useEffect(() => {
    saveVideoNotes(video.id, { bullets: notes, userText });
  }, [notes, userText, video.id]);

  // Voice dictation
  const toggleRecording = useCallback(() => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert('Speech recognition not supported in this browser.'); return; }
    if (recording) {
      recognitionRef.current?.stop();
      setRecording(false);
      return;
    }
    const r = new SR();
    r.continuous = true;
    r.interimResults = false;
    r.onresult = (e) => {
      const transcript = Array.from(e.results).map(x => x[0].transcript).join(' ');
      setUserText(prev => prev + (prev ? '\n' : '') + transcript);
    };
    r.onend = () => setRecording(false);
    r.start();
    recognitionRef.current = r;
    setRecording(true);
  }, [recording]);

  // Export notes
  const exportNotes = () => {
    const lines = [
      `Notes: ${video.title}`,
      `Channel: ${video.channel}`,
      `Date: ${new Date().toLocaleDateString()}`,
      '',
      '=== AI Notes ===',
      ...notes.map(n => `${n.text}${n.tags.length ? ' [' + n.tags.join(', ') + ']' : ''}${n.explanation ? '\n  → ' + n.explanation : ''}`),
      '',
      '=== My Notes ===',
      userText,
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${video.id}-notes.txt`; a.click();
    URL.revokeObjectURL(url);
  };

  // Hashtag detection in textarea
  const handleTextareaChange = (e) => {
    const val = e.target.value;
    setUserText(val);
    const cursor = e.target.selectionStart;
    const before = val.slice(0, cursor);
    const match  = before.match(/#(\w*)$/);
    if (match) {
      setHashMenu({ open: true, pos: cursor - match[0].length, filter: match[1].toLowerCase() });
    } else {
      setHashMenu({ open: false, pos: 0, filter: '' });
    }
  };

  const insertHashtag = (tag) => {
    const before = userText.slice(0, hashMenu.pos);
    const after  = userText.slice(hashMenu.pos + hashMenu.filter.length + 1);
    const newVal = before + tag + ' ' + after;
    setUserText(newVal);
    setHashMenu({ open: false, pos: 0, filter: '' });
    setTimeout(() => textareaRef.current?.focus(), 0);
  };

  // Explain a bullet with Ollama
  const explainBullet = async (noteId) => {
    const note = notes.find(n => n.id === noteId);
    if (!note || note.explLoading) return;
    setNotes(prev => prev.map(n => n.id === noteId ? { ...n, explLoading: true, expanded: true } : n));
    const text = await ollamaExplain(note.text.replace(/^[📌⚠️✅🧠]\s*/, ''));
    setNotes(prev => prev.map(n => n.id === noteId ? { ...n, explLoading: false, explanation: text || 'AI features require Ollama running locally. All other features work fully.', expanded: true } : n));
  };

  const toggleTag = (noteId, tag) => {
    setNotes(prev => prev.map(n => {
      if (n.id !== noteId) return n;
      const tags = n.tags.includes(tag) ? n.tags.filter(t => t !== tag) : [...n.tags, tag];
      return { ...n, tags };
    }));
  };

  const filteredHashtags = HASHTAGS.filter(h => h.tag.includes(hashMenu.filter));

  return (
    <div style={{
      width: 260, minWidth: 260, background: '#111', borderLeft: '1px solid #1e1e1e',
      display: 'flex', flexDirection: 'column', height: '100%',
    }}>
      {/* Header */}
      <div style={{ padding: '12px 14px', borderBottom: '1px solid #1e1e1e', display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ fontSize: 13, fontWeight: 700, color: '#f5f5f5', flex: 1 }}>📝 AI Notes</span>
        <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#00d4ff', animation: 'pulse-dot 2s ease-in-out infinite' }} />
        <button onClick={toggleRecording} title={recording ? 'Stop recording' : 'Voice dictation'}
          style={{ background: recording ? 'rgba(239,68,68,0.15)' : 'none', border: recording ? '1px solid rgba(239,68,68,0.4)' : 'none', borderRadius: 6, cursor: 'pointer', padding: 4, color: recording ? '#ef4444' : '#555', lineHeight: 0 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
            <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
            <line x1="12" y1="19" x2="12" y2="23"/>
            <line x1="8" y1="23" x2="16" y2="23"/>
          </svg>
        </button>
        <button onClick={exportNotes} title="Export notes"
          style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 4, color: '#555', lineHeight: 0 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
            <polyline points="7 10 12 15 17 10"/>
            <line x1="12" y1="15" x2="12" y2="3"/>
          </svg>
        </button>
      </div>

      {/* Bullets */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '10px 0' }}>
        {notes.map(note => {
          const isImportant = note.tags.includes('#important');
          return (
            <div key={note.id} style={{
              padding: '8px 14px', cursor: 'pointer',
              borderLeft: isImportant ? '2px solid #00d4ff' : '2px solid transparent',
              background: note.expanded ? 'rgba(0,212,255,0.04)' : 'transparent',
              transition: 'background 0.1s',
            }}
              onClick={() => setNotes(prev => prev.map(n => n.id === note.id ? { ...n, expanded: !n.expanded } : n))}
            >
              <p style={{ fontSize: 12, color: isImportant ? '#f5f5f5' : '#aaa', lineHeight: 1.5, margin: 0 }}>{note.text}</p>

              {/* Expanded: tags + explain */}
              {note.expanded && (
                <div style={{ marginTop: 8 }}>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: 6 }}>
                    {HASHTAGS.map(h => (
                      <button key={h.tag} onClick={e => { e.stopPropagation(); toggleTag(note.id, h.tag); }}
                        style={{
                          fontSize: 10, padding: '2px 7px', borderRadius: 20, border: 'none', cursor: 'pointer',
                          background: note.tags.includes(h.tag) ? `rgba(${h.color === '#00d4ff' ? '0,212,255' : h.color === '#f59e0b' ? '245,158,11' : h.color === '#22c55e' ? '34,197,94' : '139,92,246'},0.2)` : '#1a1a1a',
                          color: note.tags.includes(h.tag) ? h.color : '#555',
                          fontWeight: 600,
                        }}>
                        {h.tag}
                      </button>
                    ))}
                  </div>
                  {note.tags.includes('#explain') && (
                    <button onClick={e => { e.stopPropagation(); explainBullet(note.id); }}
                      style={{ fontSize: 11, padding: '4px 10px', background: 'rgba(0,212,255,0.1)', border: '1px solid rgba(0,212,255,0.2)', borderRadius: 6, color: '#00d4ff', cursor: 'pointer', fontWeight: 600, marginBottom: 6 }}>
                      {note.explLoading ? 'Asking AI...' : 'Ask AI to Explain →'}
                    </button>
                  )}
                  {note.explanation && (
                    <p style={{ fontSize: 11, color: '#888', background: '#0d0d0d', border: '1px solid #1e1e1e', borderRadius: 6, padding: '8px 10px', margin: 0, lineHeight: 1.5 }}>
                      {note.explanation}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* User input */}
      <div style={{ padding: '10px 14px', borderTop: '1px solid #1e1e1e', position: 'relative' }}>
        {recording && (
          <div style={{ fontSize: 11, color: '#ef4444', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 4 }}>
            <div style={{ width: 6, height: 6, borderRadius: '50%', background: '#ef4444', animation: 'pulse-dot 1s ease-in-out infinite' }} />
            Recording…
          </div>
        )}
        {hashMenu.open && filteredHashtags.length > 0 && (
          <div style={{
            position: 'absolute', bottom: '100%', left: 14, right: 14,
            background: '#1a1a1a', border: '1px solid #1e1e1e', borderRadius: 8,
            boxShadow: '0 4px 16px rgba(0,0,0,0.5)', zIndex: 10, overflow: 'hidden',
          }}>
            {filteredHashtags.map(h => (
              <button key={h.tag} onMouseDown={e => { e.preventDefault(); insertHashtag(h.tag); }}
                style={{ width: '100%', textAlign: 'left', padding: '8px 12px', background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: h.color }}>{h.label}</span>
                <span style={{ fontSize: 11, color: '#555' }}>{h.desc}</span>
              </button>
            ))}
          </div>
        )}
        <textarea
          ref={textareaRef}
          value={userText}
          onChange={handleTextareaChange}
          placeholder="Type your notes... (type # for tags)"
          rows={4}
          style={{
            width: '100%', background: '#0d0d0d', border: '1px solid #1e1e1e', borderRadius: 6,
            color: '#f5f5f5', fontSize: 12, padding: '8px 10px', resize: 'none',
            lineHeight: 1.5, outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
          }}
          onFocus={e => e.target.style.borderColor = 'rgba(0,212,255,0.4)'}
          onBlur={e => e.target.style.borderColor = '#1e1e1e'}
        />
      </div>

      <style>{`
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%       { opacity: 0.4; transform: scale(0.8); }
        }
      `}</style>
    </div>
  );
}

/* ─── Watch Mode ─────────────────────────────────────────────── */
function WatchMode({ video, onBack, onMarkWatched, courseProgress }) {
  const watchTimerRef = useRef(null);
  const [secondsWatched, setSecondsWatched] = useState(0);
  const alreadyWatched = courseProgress.includes(video.id);

  useEffect(() => {
    if (alreadyWatched) return;
    watchTimerRef.current = setInterval(() => {
      setSecondsWatched(s => {
        if (s >= 59) {
          clearInterval(watchTimerRef.current);
          onMarkWatched(video.id);
          return 60;
        }
        return s + 1;
      });
    }, 1000);
    return () => clearInterval(watchTimerRef.current);
  }, [video.id, alreadyWatched]); // eslint-disable-line

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: 'calc(100vh - 56px)' }}>
      {/* Top bar */}
      <div style={{ padding: '10px 20px', borderBottom: '1px solid #1e1e1e', display: 'flex', alignItems: 'center', gap: 12, background: '#111', flexShrink: 0 }}>
        <button onClick={onBack}
          style={{ background: 'none', border: '1px solid #1e1e1e', borderRadius: 6, color: '#888', cursor: 'pointer', padding: '5px 12px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5m7-7-7 7 7 7"/></svg>
          Back
        </button>
        <div style={{ flex: 1, minWidth: 0 }}>
          <p style={{ fontSize: 14, fontWeight: 700, color: '#f5f5f5', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{video.title}</p>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
            <Avatar code={video.channelCode} size={16} />
            <span style={{ fontSize: 12, color: '#888' }}>{video.channel}</span>
            <span style={{ fontSize: 11, color: '#555' }}>·</span>
            <span style={{ fontSize: 11, color: '#555' }}>{video.duration}</span>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
          {video.topics.map(t => <TopicBadge key={t} topic={t} />)}
        </div>
        {alreadyWatched && (
          <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: 'rgba(34,197,94,0.15)', color: '#22c55e', border: '1px solid rgba(34,197,94,0.3)', flexShrink: 0 }}>
            ✓ Watched
          </span>
        )}
      </div>

      {/* Main content */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Video */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div style={{ flex: 1, background: '#000', position: 'relative' }}>
            <iframe
              src={`https://www.youtube.com/embed/${video.youtubeId}?autoplay=1&rel=0&modestbranding=1`}
              title={video.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              style={{ width: '100%', height: '100%', border: 'none', display: 'block' }}
            />
          </div>
          {/* Description */}
          <div style={{ padding: '14px 20px', borderTop: '1px solid #1e1e1e', background: '#111', flexShrink: 0 }}>
            <p style={{ fontSize: 13, color: '#888', margin: 0, lineHeight: 1.6 }}>{video.description}</p>
            {!alreadyWatched && secondsWatched < 60 && (
              <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                <div style={{ flex: 1, height: 3, background: '#1a1a1a', borderRadius: 2, overflow: 'hidden' }}>
                  <div style={{ height: '100%', background: '#00d4ff', borderRadius: 2, width: `${(secondsWatched / 60) * 100}%`, transition: 'width 1s linear' }} />
                </div>
                <span style={{ fontSize: 11, color: '#555', flexShrink: 0 }}>{60 - secondsWatched}s to unlock next</span>
              </div>
            )}
          </div>
        </div>

        {/* AI Notes sidebar */}
        <AINotesPanel video={video} />
      </div>
    </div>
  );
}

/* ─── Main Page ──────────────────────────────────────────────── */
export default function Videos() {
  const [watchingVideo, setWatchingVideo] = useState(null);
  const [bookmarks, setBookmarks]         = useState(loadBookmarks);
  const [courseProgress, setCourseProgress] = useState(loadCourseProgress);
  const [search, setSearch]               = useState('');
  const [activeTopic, setActiveTopic]     = useState('All');
  const [eloFilter, setEloFilter]         = useState(ELO_FILTERS[0]);
  const [activeTab, setActiveTab]         = useState('all'); // all | course | bookmarks
  const learningStyle                     = getLearningStyle();

  // Resume watching from Notes page
  useEffect(() => {
    const resumeId = sessionStorage.getItem('zchess_resume_video');
    if (resumeId) {
      sessionStorage.removeItem('zchess_resume_video');
      const v = VIDEOS.find(x => x.id === resumeId);
      if (v && v.youtubeId) setWatchingVideo(v);
    }
  }, []);

  const toggleBookmark = useCallback((id) => {
    setBookmarks(prev => {
      const next = prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id];
      saveBookmarks(next); return next;
    });
  }, []);

  const markWatched = useCallback((videoId) => {
    setCourseProgress(prev => {
      if (prev.includes(videoId)) return prev;
      const next = [...prev, videoId];
      saveCourseProgress(next); return next;
    });
  }, []);

  // Filter logic
  const filterVideos = useCallback((list) => {
    let f = list;
    if (activeTopic !== 'All') f = f.filter(v => v.topics.includes(activeTopic));
    if (eloFilter.min > 0 || eloFilter.max < 9999) {
      f = f.filter(v => v.eloMax >= eloFilter.min && v.eloMin <= eloFilter.max);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      f = f.filter(v =>
        v.title.toLowerCase().includes(q) ||
        v.channel.toLowerCase().includes(q) ||
        v.topics.some(t => t.toLowerCase().includes(q))
      );
    }
    return f;
  }, [activeTopic, eloFilter, search]);

  const allTopics = ['All', ...Array.from(new Set(VIDEOS.flatMap(v => v.topics)))];
  const isFiltering = search.trim() || activeTopic !== 'All' || eloFilter.min > 0 || eloFilter.max < 9999;

  const essentials  = filterVideos(VIDEOS.filter(v => v.section === 'essentials'));
  const tactics     = filterVideos(VIDEOS.filter(v => v.section === 'tactics'));
  const openings    = filterVideos(VIDEOS.filter(v => v.section === 'openings'));
  const famous      = filterVideos(VIDEOS.filter(v => v.section === 'famous'));
  const bookmarkedV = VIDEOS.filter(v => bookmarks.includes(v.id));
  const courseVideos = COURSE_SEQUENCE.map(id => VIDEOS.find(v => v.id === id)).filter(Boolean);
  const allFiltered  = filterVideos(VIDEOS);

  const sharedGridProps = { bookmarks, onBookmark: toggleBookmark, onWatch: setWatchingVideo, courseProgress, learningStyle };

  if (watchingVideo) {
    return <WatchMode video={watchingVideo} onBack={() => setWatchingVideo(null)} onMarkWatched={markWatched} courseProgress={courseProgress} />;
  }

  return (
    <div style={{ minHeight: '100vh', background: '#0a0a0a' }}>
      {/* Header */}
      <div style={{ borderBottom: '1px solid #1e1e1e', padding: '14px 24px 0' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            <h1 style={{ fontSize: 20, fontWeight: 800, color: '#f5f5f5', margin: 0 }}>Video Library</h1>
            <p style={{ fontSize: 13, color: '#888', margin: '3px 0 0' }}>
              {VIDEOS.filter(v => v.youtubeId).length} videos available · {VIDEOS.filter(v => !v.youtubeId).length} coming soon
            </p>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            {learningStyle === 'video' && (
              <button onClick={() => setActiveTab('course')}
                style={{ padding: '6px 14px', borderRadius: 6, fontSize: 12, fontWeight: 700, cursor: 'pointer', border: 'none', background: activeTab === 'course' ? '#00d4ff' : 'rgba(0,212,255,0.1)', color: activeTab === 'course' ? '#0a0a0a' : '#00d4ff' }}>
                📺 Your Course
              </button>
            )}
            {bookmarkedV.length > 0 && (
              <button onClick={() => setActiveTab(activeTab === 'bookmarks' ? 'all' : 'bookmarks')}
                style={{ padding: '6px 14px', borderRadius: 6, fontSize: 12, fontWeight: 600, cursor: 'pointer', background: '#1a1a1a', border: '1px solid #1e1e1e', color: '#00d4ff' }}>
                {bookmarkedV.length} Saved
              </button>
            )}
          </div>
        </div>

        {/* Search */}
        <div style={{ position: 'relative', marginBottom: 12 }}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#555" strokeWidth="2"
            style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }}>
            <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
          </svg>
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search videos, channels, topics..."
            style={{ width: '100%', background: '#111', border: '1px solid #1e1e1e', borderRadius: 8, padding: '9px 36px', color: '#f5f5f5', fontSize: 14, outline: 'none', boxSizing: 'border-box' }}
            onFocus={e => e.target.style.borderColor = 'rgba(0,212,255,0.4)'}
            onBlur={e => e.target.style.borderColor = '#1e1e1e'}
          />
          {search && <button onClick={() => setSearch('')} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: '#555', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>×</button>}
        </div>

        {/* Filters */}
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', paddingBottom: 12, overflowX: 'auto' }}>
          <div style={{ display: 'flex', gap: 5, flexShrink: 0 }}>
            {allTopics.map(t => (
              <button key={t} onClick={() => setActiveTopic(t)}
                style={{ padding: '4px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600, cursor: 'pointer', whiteSpace: 'nowrap', background: activeTopic === t ? '#00d4ff' : '#1a1a1a', color: activeTopic === t ? '#0a0a0a' : '#888', border: activeTopic === t ? 'none' : '1px solid #1e1e1e', transition: 'all 0.15s' }}>
                {t}
              </button>
            ))}
          </div>
          <div style={{ width: 1, height: 18, background: '#1e1e1e', flexShrink: 0 }} />
          <select value={eloFilter.label} onChange={e => setEloFilter(ELO_FILTERS.find(f => f.label === e.target.value) || ELO_FILTERS[0])}
            style={{ background: '#1a1a1a', border: '1px solid #1e1e1e', borderRadius: 6, color: '#888', padding: '4px 10px', fontSize: 12, cursor: 'pointer', flexShrink: 0 }}>
            {ELO_FILTERS.map(f => <option key={f.label}>{f.label}</option>)}
          </select>
          {isFiltering && (
            <button onClick={() => { setSearch(''); setActiveTopic('All'); setEloFilter(ELO_FILTERS[0]); }}
              style={{ padding: '4px 12px', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 6, color: '#ef4444', fontSize: 12, cursor: 'pointer', flexShrink: 0 }}>
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 40 }}>

        {/* Course tab */}
        {activeTab === 'course' && learningStyle === 'video' && (
          <div>
            <SectionHeader title="📺 Your Course" subtitle={`${courseProgress.length}/${courseVideos.length} videos watched — complete them in order`} accent="#00d4ff" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
              {courseVideos.map((v, idx) => {
                const watched  = courseProgress.includes(v.id);
                const unlocked = idx === 0 || courseProgress.includes(COURSE_SEQUENCE[idx - 1]);
                const isCurrent = unlocked && !watched;
                return (
                  <div key={v.id} onClick={() => unlocked && v.youtubeId && setWatchingVideo(v)}
                    style={{
                      display: 'flex', alignItems: 'center', gap: 14,
                      background: isCurrent ? 'rgba(0,212,255,0.06)' : '#111',
                      border: `1px solid ${isCurrent ? 'rgba(0,212,255,0.3)' : '#1e1e1e'}`,
                      borderRadius: 8, padding: '12px 16px',
                      cursor: unlocked && v.youtubeId ? 'pointer' : 'default',
                      opacity: !unlocked ? 0.5 : 1,
                    }}>
                    <div style={{ width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: watched ? 'rgba(34,197,94,0.15)' : unlocked ? 'rgba(0,212,255,0.1)' : '#1a1a1a', border: `1px solid ${watched ? 'rgba(34,197,94,0.3)' : unlocked ? 'rgba(0,212,255,0.3)' : '#222'}` }}>
                      {watched
                        ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                        : unlocked
                          ? <span style={{ fontSize: 13, fontWeight: 800, color: '#00d4ff' }}>{idx + 1}</span>
                          : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#444" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                      }
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ fontSize: 13, fontWeight: 600, color: unlocked ? '#f5f5f5' : '#555', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v.title}</p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                        <Avatar code={v.channelCode} size={14} />
                        <span style={{ fontSize: 11, color: '#666' }}>{v.channel}</span>
                        <span style={{ fontSize: 11, color: '#666' }}>· {v.duration}</span>
                      </div>
                    </div>
                    {isCurrent && <span style={{ fontSize: 11, fontWeight: 700, color: '#00d4ff', flexShrink: 0 }}>Watch now →</span>}
                    {watched && <span style={{ fontSize: 11, fontWeight: 700, color: '#22c55e', flexShrink: 0 }}>✓ Done</span>}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Bookmarks tab */}
        {activeTab === 'bookmarks' && (
          <div>
            <SectionHeader title="Bookmarked" subtitle={`${bookmarkedV.length} saved`} accent="#00d4ff" />
            <VideoGrid videos={bookmarkedV} {...sharedGridProps} />
          </div>
        )}

        {/* Main browsing */}
        {activeTab === 'all' && (
          isFiltering ? (
            <div>
              <div style={{ fontSize: 14, color: '#888', marginBottom: 16 }}>
                {allFiltered.length} result{allFiltered.length !== 1 ? 's' : ''}
                {search && <span> for "<span style={{ color: '#f5f5f5' }}>{search}</span>"</span>}
              </div>
              <VideoGrid videos={allFiltered} {...sharedGridProps} />
            </div>
          ) : (
            <>
              {essentials.length > 0 && (
                <div>
                  <SectionHeader title="Essentials" subtitle="Core beginner fundamentals — start here" accent="#22c55e" />
                  <VideoGrid videos={essentials} {...sharedGridProps} />
                </div>
              )}
              {tactics.length > 0 && (
                <div>
                  <SectionHeader title="Tactics Library" subtitle="Pattern recognition for every motif" accent="#f59e0b" />
                  <VideoGrid videos={tactics} {...sharedGridProps} />
                </div>
              )}
              {openings.length > 0 && (
                <div>
                  <SectionHeader title="Openings" subtitle="Build a reliable opening system" accent="#8b5cf6" />
                  <VideoGrid videos={openings} {...sharedGridProps} />
                </div>
              )}
              {famous.length > 0 && (
                <div>
                  <SectionHeader title="Famous Games" subtitle="Legendary games explained move by move" accent="#ec4899" />
                  <VideoGrid videos={famous} {...sharedGridProps} />
                </div>
              )}
              {bookmarkedV.length > 0 && (
                <div>
                  <SectionHeader title="Bookmarked" subtitle={`${bookmarkedV.length} saved videos`} accent="#00d4ff" />
                  <VideoGrid videos={bookmarkedV} {...sharedGridProps} />
                </div>
              )}
            </>
          )
        )}
      </div>
    </div>
  );
}
