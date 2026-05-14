import { useState, useEffect, useRef, useCallback } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import puzzlesData from '../../data/puzzles.json';

// ── Constants ─────────────────────────────────────────────────────────────────

const THEME_LABELS = {
  fork: 'Fork', pin: 'Pin', skewer: 'Skewer',
  mateInOne: 'Mate in 1', mateInTwo: 'Mate in 2',
  discoveredAttack: 'Discovery', backRank: 'Back Rank',
  deflection: 'Deflection', removalOfDefender: 'Removal',
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function loadStats() {
  try { return JSON.parse(localStorage.getItem('zchess_tactics_stats') || '{}'); } catch { return {}; }
}
function saveStats(stats) {
  localStorage.setItem('zchess_tactics_stats', JSON.stringify(stats));
}

function uciToMove(uci) {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || undefined };
}

async function getOllamaExplanation(puzzle, wasCorrect) {
  const prompt = `Chess puzzle: FEN "${puzzle.fen}". Theme: ${THEME_LABELS[puzzle.theme]}. Best solution: ${puzzle.solution.join(' ')}. The player ${wasCorrect ? 'solved it correctly' : 'failed to solve it'}. Give exactly 2 sentences explaining why this tactic works and what the key idea is. Be concise.`;
  try {
    const res = await fetch('http://localhost:11434/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'llama3.2', prompt, stream: false }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.response || null;
  } catch { return null; }
}

function buildQueue() {
  const pool = [...puzzlesData];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, 10);
}

// ── Summary Card ──────────────────────────────────────────────────────────────

function SummaryCard({ sessionPuzzles, sessionStats, summaryTip, summaryLoading, onRestart }) {
  const accuracy = sessionStats.solved > 0
    ? Math.round((sessionStats.correct / sessionStats.solved) * 100) : 0;

  return (
    <div className="flex items-center justify-center p-8 min-h-full">
      <div className="w-full max-w-lg bg-surface border border-border rounded-2xl p-8">
        <h2 className="text-2xl font-bold text-primary mb-1">Session Complete</h2>
        <p className="text-muted text-sm mb-8">10 puzzles finished</p>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 mb-8">
          {[
            { label: 'Correct', value: `${sessionStats.correct}/10`, color: 'text-green-400' },
            { label: 'Accuracy', value: `${accuracy}%`, color: accuracy >= 70 ? 'text-green-400' : accuracy >= 40 ? 'text-yellow-400' : 'text-red-400' },
            { label: 'Best Streak', value: sessionStats.bestStreak || sessionStats.correct, color: 'text-accent' },
          ].map(({ label, value, color }) => (
            <div key={label} className="bg-elevated border border-border rounded-xl p-4 text-center">
              <div className={`text-2xl font-bold ${color}`}>{value}</div>
              <div className="text-xs text-muted mt-1">{label}</div>
            </div>
          ))}
        </div>

        {/* Puzzle results */}
        <div className="space-y-2 mb-6">
          {sessionPuzzles.map((r, i) => (
            <div key={i} className="flex items-center gap-3 bg-elevated border border-border rounded-lg px-4 py-2.5">
              <span className={`text-sm font-bold ${r.correct ? 'text-green-400' : 'text-red-400'}`}>
                {r.correct ? '✓' : '✗'}
              </span>
              <span className="flex-1 text-sm text-primary truncate">{r.puzzle.title}</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-accent/10 text-accent border border-accent/20">
                {THEME_LABELS[r.puzzle.theme]}
              </span>
              <span className="text-xs text-muted w-8 text-right">{r.elapsed}s</span>
            </div>
          ))}
        </div>

        {/* AI tip */}
        {(summaryLoading || summaryTip) && (
          <div className="bg-accent/5 border border-accent/15 rounded-xl p-4 mb-6">
            <div className="text-xs text-accent font-semibold uppercase tracking-wide mb-2">AI Coach Tip</div>
            <p className="text-sm text-primary leading-relaxed">
              {summaryLoading
                ? <span className="text-muted">Generating improvement tip...</span>
                : summaryTip}
            </p>
          </div>
        )}

        <button
          onClick={onRestart}
          className="w-full py-3 bg-accent text-background font-bold text-base rounded-xl hover:bg-accent/90 transition-all"
        >
          Start New Session →
        </button>
      </div>
    </div>
  );
}

// ── Main Tactics Page ─────────────────────────────────────────────────────────

export default function Tactics() {
  const [puzzles, setPuzzles]           = useState([]);
  const [puzzleIndex, setPuzzleIndex]   = useState(0);
  const [game, setGame]                 = useState(null);
  const [fen, setFen]                   = useState('');
  const [moveIndex, setMoveIndex]       = useState(0);
  const [status, setStatus]             = useState('idle'); // idle | solving | correct | incorrect
  const [lastMove, setLastMove]         = useState(null);
  const [highlightSquares, setHighlightSquares] = useState({});
  const [ollamaText, setOllamaText]     = useState('');
  const [ollamaLoading, setOllamaLoading] = useState(false);
  const [boardFlipped, setBoardFlipped] = useState(false);
  const [stats, setStats]               = useState(loadStats);
  const [sessionStats, setSessionStats] = useState({ solved: 0, correct: 0, streak: 0, bestStreak: 0 });
  const [elapsed, setElapsed]           = useState(0);
  const [showSummary, setShowSummary]   = useState(false);
  const [summaryTip, setSummaryTip]     = useState('');
  const [summaryLoading, setSummaryLoading] = useState(false);

  const timerRef   = useRef(null);
  const sessionRef = useRef([]);
  const startTimeRef = useRef(null);

  // ── Counting-up timer: resets with each puzzle ──
  useEffect(() => {
    clearInterval(timerRef.current);
    if (status !== 'solving') return;
    setElapsed(0);
    timerRef.current = setInterval(() => setElapsed(e => e + 1), 1000);
    return () => clearInterval(timerRef.current);
  }, [status, puzzleIndex]);

  // ── Load a single puzzle ──
  const loadPuzzle = useCallback((puzzleList, idx) => {
    if (idx >= puzzleList.length) { setShowSummary(true); return; }
    const p = puzzleList[idx];
    const g = new Chess(p.fen);
    setGame(g);
    setFen(p.fen);
    setMoveIndex(0);
    setStatus('solving');
    setLastMove(null);
    setHighlightSquares({});
    setOllamaText('');
    setBoardFlipped(g.turn() === 'b');
    startTimeRef.current = Date.now();
  }, []);

  // ── Start a new 10-puzzle session ──
  const startSession = useCallback(() => {
    const q = buildQueue();
    setPuzzles(q);
    setPuzzleIndex(0);
    setSessionStats({ solved: 0, correct: 0, streak: 0, bestStreak: 0 });
    setShowSummary(false);
    setSummaryTip('');
    sessionRef.current = [];
    loadPuzzle(q, 0);
  }, [loadPuzzle]);

  // Start on mount
  useEffect(() => { startSession(); }, []); // eslint-disable-line

  // ── Record result ──
  const recordResult = useCallback((correct) => {
    const elapsed = startTimeRef.current ? Math.round((Date.now() - startTimeRef.current) / 1000) : 0;
    const p = puzzles[puzzleIndex];
    if (!p) return;
    setStats(prev => {
      const next = { ...prev };
      const entry = next[p.theme] || { correct: 0, total: 0 };
      next[p.theme] = { correct: entry.correct + (correct ? 1 : 0), total: entry.total + 1 };
      saveStats(next);
      return next;
    });
    setSessionStats(prev => {
      const newStreak = correct ? prev.streak + 1 : 0;
      return {
        solved: prev.solved + 1,
        correct: prev.correct + (correct ? 1 : 0),
        streak: newStreak,
        bestStreak: Math.max(prev.bestStreak, newStreak),
      };
    });
    sessionRef.current.push({ puzzle: p, correct, elapsed });
  }, [puzzles, puzzleIndex]);

  // ── Ollama explanation ──
  const triggerOllama = useCallback(async (correct) => {
    const p = puzzles[puzzleIndex];
    if (!p) return;
    setOllamaLoading(true);
    setOllamaText('');
    const text = await getOllamaExplanation(p, correct);
    setOllamaText(text || '');
    setOllamaLoading(false);
  }, [puzzles, puzzleIndex]);

  // ── Animate solution moves ──
  const animateSolution = useCallback(async (g, solution, idx = 0) => {
    if (idx >= solution.length) return;
    await new Promise(r => setTimeout(r, 650));
    const mv = uciToMove(solution[idx]);
    const newG = new Chess(g.fen());
    newG.move(mv);
    setGame(newG);
    setFen(newG.fen());
    setLastMove(mv);
    setHighlightSquares({
      [mv.from]: { background: 'rgba(0,212,255,0.25)' },
      [mv.to]:   { background: 'rgba(0,212,255,0.40)' },
    });
    animateSolution(newG, solution, idx + 1);
  }, []);

  // ── Give up: show answer ──
  const giveUp = useCallback(() => {
    if (status !== 'solving') return;
    const p = puzzles[puzzleIndex];
    if (!p) return;
    clearInterval(timerRef.current);
    setStatus('incorrect');
    recordResult(false);
    triggerOllama(false);
    const g = new Chess(p.fen);
    setGame(g);
    setFen(p.fen);
    setHighlightSquares({});
    animateSolution(g, p.solution, 0);
  }, [status, puzzles, puzzleIndex, recordResult, triggerOllama, animateSolution]);

  // ── Handle piece drop ──
  const onPieceDrop = useCallback((sourceSquare, targetSquare) => {
    if (status !== 'solving') return false;
    const p = puzzles[puzzleIndex];
    if (!p || !game) return false;
    const expected = p.solution[moveIndex];
    const expectedMove = uciToMove(expected);

    if (sourceSquare !== expectedMove.from || targetSquare !== expectedMove.to) {
      // Wrong move
      setStatus('incorrect');
      setHighlightSquares({
        [sourceSquare]: { background: 'rgba(239,68,68,0.35)' },
        [targetSquare]: { background: 'rgba(239,68,68,0.25)' },
      });
      clearInterval(timerRef.current);
      recordResult(false);
      triggerOllama(false);
      const resetG = new Chess(p.fen);
      setTimeout(() => {
        setGame(resetG);
        setFen(p.fen);
        setHighlightSquares({});
        animateSolution(resetG, p.solution, 0);
      }, 700);
      return false;
    }

    try {
      const newG = new Chess(game.fen());
      newG.move({ from: sourceSquare, to: targetSquare, promotion: expectedMove.promotion || 'q' });
      setGame(newG);
      setFen(newG.fen());
      setLastMove({ from: sourceSquare, to: targetSquare });
      setHighlightSquares({
        [sourceSquare]: { background: 'rgba(34,197,94,0.25)' },
        [targetSquare]: { background: 'rgba(34,197,94,0.35)' },
      });

      const nextMoveIdx = moveIndex + 1;
      if (nextMoveIdx >= p.solution.length) {
        clearInterval(timerRef.current);
        setStatus('correct');
        recordResult(true);
        triggerOllama(true);
      } else {
        setMoveIndex(nextMoveIdx);
        setTimeout(() => {
          const opMove = uciToMove(p.solution[nextMoveIdx]);
          const opG = new Chess(newG.fen());
          opG.move(opMove);
          setGame(opG);
          setFen(opG.fen());
          setLastMove(opMove);
          setHighlightSquares({
            [opMove.from]: { background: 'rgba(0,212,255,0.20)' },
            [opMove.to]:   { background: 'rgba(0,212,255,0.30)' },
          });
          const afterOpponent = nextMoveIdx + 1;
          setMoveIndex(afterOpponent);
          if (afterOpponent >= p.solution.length) {
            clearInterval(timerRef.current);
            setStatus('correct');
            recordResult(true);
            triggerOllama(true);
          }
        }, 500);
      }
      return true;
    } catch { return false; }
  }, [status, puzzles, puzzleIndex, game, moveIndex, recordResult, triggerOllama, animateSolution]);

  // ── Next puzzle ──
  const nextPuzzle = useCallback(() => {
    const nextIdx = puzzleIndex + 1;
    setPuzzleIndex(nextIdx);
    if (nextIdx >= puzzles.length) {
      setShowSummary(true);
      fetchSummaryTip();
    } else {
      loadPuzzle(puzzles, nextIdx);
    }
  }, [puzzleIndex, puzzles, loadPuzzle]);

  const fetchSummaryTip = async () => {
    setSummaryLoading(true);
    const s = loadStats();
    let weakest = null;
    let worstAcc = 101;
    for (const [t, d] of Object.entries(s)) {
      if (d.total >= 2) {
        const acc = (d.correct / d.total) * 100;
        if (acc < worstAcc) { worstAcc = acc; weakest = t; }
      }
    }
    const prompt = weakest
      ? `A chess student struggles with ${THEME_LABELS[weakest]} tactics. Give one specific, actionable 2-sentence tip to improve recognition of this pattern.`
      : `Give one practical 2-sentence tip for improving chess tactics in general.`;
    try {
      const res = await fetch('http://localhost:11434/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'llama3.2', prompt, stream: false }),
        signal: AbortSignal.timeout(12000),
      });
      if (res.ok) { const d = await res.json(); setSummaryTip(d.response || ''); }
    } catch {}
    setSummaryLoading(false);
  };

  // ── Derived values ──
  const currentPuzzle = puzzles[puzzleIndex];
  const turn = game?.turn();
  const accuracy = sessionStats.solved > 0
    ? Math.round((sessionStats.correct / sessionStats.solved) * 100) : 0;

  const squareStyles = { ...highlightSquares };
  if (lastMove && !highlightSquares[lastMove.from]) {
    squareStyles[lastMove.from] = { background: 'rgba(0,212,255,0.20)' };
    squareStyles[lastMove.to]   = { background: 'rgba(0,212,255,0.30)' };
  }

  // ── Summary screen ──
  if (showSummary) {
    return (
      <div className="bg-background" style={{ height: 'calc(100vh - 56px)', overflowY: 'auto' }}>
        <SummaryCard
          sessionPuzzles={sessionRef.current}
          sessionStats={sessionStats}
          summaryTip={summaryTip}
          summaryLoading={summaryLoading}
          onRestart={startSession}
        />
      </div>
    );
  }

  // ── Main layout ──
  return (
    <div className="flex bg-background" style={{ height: 'calc(100vh - 56px)' }}>

      {/* ── Left: Board (65%) ── */}
      <div
        className="flex flex-col items-center justify-center"
        style={{ width: '65%', padding: '32px 40px' }}
      >
        {fen && (
          <div className="w-full" style={{ maxWidth: 500 }}>
            <Chessboard
              position={fen}
              onPieceDrop={onPieceDrop}
              boardOrientation={boardFlipped ? 'black' : 'white'}
              customSquareStyles={squareStyles}
              customBoardStyle={{
                borderRadius: 8,
                boxShadow: '0 4px 24px rgba(0,0,0,0.5)',
              }}
              customDarkSquareStyle={{ backgroundColor: '#2a5f6b' }}
              customLightSquareStyle={{ backgroundColor: '#e8f4f8' }}
              animationDuration={200}
            />

            {/* Below-board controls */}
            <div className="flex items-center justify-center gap-3 mt-5">
              <button
                onClick={giveUp}
                disabled={status !== 'solving'}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-border text-muted hover:border-red-500/30 hover:text-red-400 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                Give Up (Show Answer)
              </button>
              <button
                onClick={nextPuzzle}
                disabled={status === 'solving'}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-accent/30 text-accent bg-accent/5 hover:bg-accent/10 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
              >
                Next Puzzle →
              </button>
              <button
                onClick={() => setBoardFlipped(f => !f)}
                className="w-8 h-8 rounded-lg border border-border text-muted hover:text-accent hover:border-accent/30 flex items-center justify-center transition-all"
                title="Flip board"
              >
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/>
                  <polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>
                </svg>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Right: Info panel (35%) ── */}
      <div
        className="flex flex-col border-l border-border overflow-y-auto"
        style={{ width: '35%', padding: '32px 28px' }}
      >
        {currentPuzzle && (
          <>
            {/* ── TOP: Instruction ── */}
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-primary mb-4">
                Find the best move
              </h2>

              {/* Who to move */}
              <div className="flex items-center gap-2.5 mb-4">
                <div
                  className="w-4 h-4 rounded-full border-2 flex-shrink-0"
                  style={{
                    background: turn === 'w' ? '#f0f0f0' : '#111',
                    borderColor: turn === 'w' ? '#ddd' : '#888',
                    boxShadow: turn === 'w' ? '0 0 0 1px #aaa' : '0 0 0 1px #555',
                  }}
                />
                <span className="text-primary text-sm font-medium">
                  {turn === 'w' ? 'White' : 'Black'} to Move
                </span>
              </div>

              {/* Theme badge */}
              <div className="flex items-center gap-3 mb-4">
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-accent/10 text-accent border border-accent/20">
                  {THEME_LABELS[currentPuzzle.theme] || currentPuzzle.theme}
                </span>
                <span className="text-xs text-muted">
                  {puzzleIndex + 1} / {puzzles.length}
                </span>
              </div>

              {/* Progress bar */}
              <div className="w-full h-1 bg-border rounded-full overflow-hidden mb-4">
                <div
                  className="h-full bg-accent rounded-full transition-all duration-300"
                  style={{ width: `${(puzzleIndex / puzzles.length) * 100}%` }}
                />
              </div>

              {/* Timer */}
              <div className="text-muted text-sm font-mono">
                {status === 'solving' ? `${elapsed}s` : `${elapsed}s elapsed`}
              </div>
            </div>

            {/* ── MIDDLE: Result + explanation (post-solve) ── */}
            {(status === 'correct' || status === 'incorrect') && (
              <div className="mb-8">
                {status === 'correct' ? (
                  <div className="mb-4">
                    <div className="text-2xl font-bold text-green-400 mb-1">Correct!</div>
                    <div className="text-sm text-muted">The solution played out on the board.</div>
                  </div>
                ) : (
                  <div className="mb-4">
                    <div className="text-2xl font-bold text-red-400 mb-1">Not quite</div>
                    <div className="text-xs text-muted font-mono mt-1">
                      Best: {currentPuzzle.solution.join(' → ')}
                    </div>
                  </div>
                )}

                {/* Ollama explanation */}
                {(ollamaLoading || ollamaText) && (
                  <div className={`rounded-xl p-4 border text-sm leading-relaxed ${
                    status === 'correct'
                      ? 'bg-green-500/5 border-green-500/20 text-primary'
                      : 'bg-red-500/5 border-red-500/20 text-primary'
                  }`}>
                    {ollamaLoading ? (
                      <span className="text-muted flex items-center gap-2">
                        <span className="w-3 h-3 border border-muted/30 border-t-muted rounded-full spin-loader inline-block" />
                        Analyzing...
                      </span>
                    ) : ollamaText}
                  </div>
                )}
              </div>
            )}

            {/* Solving hint */}
            {status === 'solving' && moveIndex > 0 && (
              <div className="mb-6">
                <span className="text-green-400 text-sm font-medium">
                  Move {moveIndex} correct — keep going!
                </span>
              </div>
            )}
          </>
        )}

        {/* ── BOTTOM: Session stats ── */}
        <div className="mt-auto pt-6 border-t border-border">
          <div className="text-xs text-muted uppercase tracking-wide mb-4">Today's session</div>
          <div className="flex items-center gap-6">
            <div>
              <div className="text-xl font-bold text-accent">{sessionStats.solved}</div>
              <div className="text-xs text-muted mt-0.5">Solved</div>
            </div>
            <div className="w-px h-8 bg-border" />
            <div>
              <div className="text-xl font-bold text-accent">
                {sessionStats.solved > 0 ? `${accuracy}%` : '—'}
              </div>
              <div className="text-xs text-muted mt-0.5">Accuracy</div>
            </div>
            <div className="w-px h-8 bg-border" />
            <div>
              <div className="text-xl font-bold text-accent">{sessionStats.streak}</div>
              <div className="text-xs text-muted mt-0.5">Streak</div>
            </div>
          </div>

          {/* New session button */}
          <button
            onClick={startSession}
            className="mt-5 w-full py-2 rounded-lg border border-border text-muted text-xs hover:text-accent hover:border-accent/30 transition-all"
          >
            New Session
          </button>
        </div>
      </div>
    </div>
  );
}
