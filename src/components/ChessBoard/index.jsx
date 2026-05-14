import { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Chessboard } from 'react-chessboard';
import { Chess } from 'chess.js';
import useStockfish from '../../hooks/useStockfish';

/* ─── Theme ─────────────────────────────────────────────────── */
const LIGHT_SQ   = '#e8f4f8';
const DARK_SQ    = '#2a5f6b';
const ACCENT     = '#00d4ff';
const BOARD_SIZE = 520;

/* ─── Puzzle data ────────────────────────────────────────────── */
const PUZZLES = [
  {
    id: 1, title: 'Back Rank Mate',
    fen: '6k1/5ppp/8/8/8/8/5PPP/2R3K1 w - - 0 1',
    solution: 'c1c8', theme: 'Checkmate in 1', difficulty: 'Easy',
    desc: 'White to move. Deliver checkmate on the back rank.',
  },
  {
    id: 2, title: 'Knight Fork',
    fen: 'r1bqk2r/pppp1ppp/2n2n2/4p3/1bB1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 4 5',
    solution: 'd1b3', theme: 'Fork', difficulty: 'Easy',
    desc: 'White to move. Win material by attacking two pieces at once.',
  },
  {
    id: 3, title: 'Skewer the King',
    fen: '4k3/8/8/8/8/8/8/4KR2 w - - 0 1',
    solution: 'f1f8', theme: 'Skewer', difficulty: 'Easy',
    desc: 'White to move. Use a skewer to win material.',
  },
  {
    id: 4, title: 'Queen Sacrifice',
    fen: 'r1b1kb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4',
    solution: 'h5f7', theme: 'Checkmate', difficulty: 'Medium',
    desc: 'White to move. Find the brilliant winning move!',
  },
  {
    id: 5, title: 'Pin & Win',
    fen: 'rnbqk2r/ppp2ppp/3p1n2/4p3/1bB1P3/2NP1N2/PPP2PPP/R1BQK2R b KQkq - 0 6',
    solution: 'd8e7', theme: 'Defense / Pin', difficulty: 'Medium',
    desc: 'Black to move. Unpin and improve your position.',
  },
];

/* ─── Helpers ────────────────────────────────────────────────── */
function evalToPercent(score, scoreType, mateIn) {
  if (scoreType === 'mate') {
    return mateIn > 0 ? 98 : 2;
  }
  const clamped = Math.max(-1200, Math.min(1200, score));
  return 50 + (clamped / 1200) * 47;
}

function formatScore(score, scoreType, mateIn) {
  if (scoreType === 'mate') return mateIn > 0 ? `M${mateIn}` : `-M${Math.abs(mateIn)}`;
  const s = score / 100;
  return (s > 0 ? '+' : '') + s.toFixed(1);
}

function uciToMove(uci) {
  return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] };
}

function getAnnotation(scoreBefore, scoreAfter, turn) {
  const sign = turn === 'w' ? 1 : -1;
  const diff = (scoreAfter - scoreBefore) * sign;
  if (diff < -250) return { sym: '??', color: '#ef4444', label: 'Blunder' };
  if (diff < -120) return { sym: '?',  color: '#f97316', label: 'Mistake' };
  if (diff < -50)  return { sym: '?!', color: '#f59e0b', label: 'Inaccuracy' };
  if (diff >  150) return { sym: '!!', color: ACCENT,    label: 'Brilliant' };
  if (diff >  60)  return { sym: '!',  color: '#22c55e', label: 'Good move' };
  return null;
}

/* ─── EvalBar ────────────────────────────────────────────────── */
function EvalBar({ evaluation, height }) {
  const { score, scoreType, mateIn, depth } = evaluation;
  const pct    = evalToPercent(score, scoreType, mateIn);
  const label  = formatScore(score, scoreType, mateIn);
  const white  = pct;
  const black  = 100 - pct;

  return (
    <div className="flex flex-col items-center shrink-0" style={{ width: 28 }}>
      {/* Score label */}
      <span className="text-xs font-bold mb-1 font-mono"
        style={{ color: score >= 0 ? '#f5f5f5' : ACCENT, fontSize: 10 }}>
        {label}
      </span>

      {/* Bar */}
      <div
        className="rounded overflow-hidden relative"
        style={{ width: 14, height: height - 40, background: DARK_SQ }}
      >
        {/* White's share — fills from top */}
        <div
          className="absolute top-0 left-0 w-full transition-all duration-500"
          style={{ height: `${black}%`, background: '#1a1a1a' }}
        />
        <div
          className="absolute bottom-0 left-0 w-full transition-all duration-500"
          style={{
            height: `${white}%`,
            background: 'linear-gradient(180deg, #e8e8e8 0%, #f5f5f5 100%)',
          }}
        />
        {/* Centre line */}
        <div className="absolute left-0 w-full" style={{ top: '50%', height: 1, background: '#333' }} />
      </div>

      {/* Depth */}
      <span className="text-xs mt-1 font-mono" style={{ color: '#444', fontSize: 9 }}>
        d{depth}
      </span>
    </div>
  );
}

/* ─── MoveList ───────────────────────────────────────────────── */
function MoveList({ moves, currentIndex, onNavigate, evaluation, engineReady }) {
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [moves.length]);

  const pairs = useMemo(() => {
    const result = [];
    for (let i = 0; i < moves.length; i += 2) {
      result.push({ n: Math.floor(i / 2) + 1, white: moves[i], black: moves[i + 1] });
    }
    return result;
  }, [moves]);

  return (
    <div className="flex flex-col" style={{ minHeight: 0 }}>
      {/* Current player indicator */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border shrink-0">
        <div className="w-3 h-3 rounded-full border border-border"
          style={{
            background: moves.length % 2 === 0 ? '#f5f5f5' : '#111',
            boxShadow: moves.length % 2 === 0 ? '0 0 6px rgba(255,255,255,0.3)' : 'none',
          }}
        />
        <span className="text-xs text-muted font-medium">
          {moves.length % 2 === 0 ? 'White' : 'Black'} to move
        </span>
      </div>

      {/* Moves */}
      <div ref={listRef} className="flex-1 overflow-y-auto p-2" style={{ maxHeight: 240 }}>
        {pairs.length === 0 && (
          <p className="text-muted text-xs text-center py-4">No moves yet</p>
        )}
        {pairs.map(({ n, white, black }) => (
          <div key={n} className="flex items-center text-xs font-mono gap-1 mb-0.5">
            <span className="text-muted w-5 shrink-0">{n}.</span>
            {white && (
              <button
                onClick={() => onNavigate?.(n * 2 - 2)}
                className="flex items-center gap-0.5 px-1.5 py-0.5 rounded transition-colors hover:bg-white/8"
                style={{
                  color: currentIndex === n * 2 - 2 ? ACCENT : '#f5f5f5',
                  background: currentIndex === n * 2 - 2 ? 'rgba(0,212,255,0.1)' : 'transparent',
                  minWidth: 52,
                }}
              >
                <span>{white.san}</span>
                {white.annotation && (
                  <span style={{ color: white.annotation.color, fontSize: 9 }} title={white.annotation.label}>
                    {white.annotation.sym}
                  </span>
                )}
              </button>
            )}
            {black && (
              <button
                onClick={() => onNavigate?.(n * 2 - 1)}
                className="flex items-center gap-0.5 px-1.5 py-0.5 rounded transition-colors hover:bg-white/8"
                style={{
                  color: currentIndex === n * 2 - 1 ? ACCENT : '#f5f5f5',
                  background: currentIndex === n * 2 - 1 ? 'rgba(0,212,255,0.1)' : 'transparent',
                  minWidth: 52,
                }}
              >
                <span>{black.san}</span>
                {black.annotation && (
                  <span style={{ color: black.annotation.color, fontSize: 9 }} title={black.annotation.label}>
                    {black.annotation.sym}
                  </span>
                )}
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Best move */}
      <div className="border-t border-border px-3 py-2 shrink-0">
        <p className="text-xs text-muted uppercase tracking-wider mb-1">Best move</p>
        {!engineReady ? (
          <p className="text-xs" style={{ color: '#444' }}>Engine loading…</p>
        ) : evaluation.bestMove ? (
          <div className="flex items-center gap-2">
            <div
              className="w-2 h-2 rounded-full"
              style={{ background: ACCENT, boxShadow: `0 0 6px ${ACCENT}` }}
            />
            <code className="font-mono font-bold" style={{ color: ACCENT, fontSize: 13 }}>
              {evaluation.bestMove}
            </code>
            <span className="text-xs" style={{ color: '#555' }}>
              {formatScore(evaluation.score, evaluation.scoreType, evaluation.mateIn)}
            </span>
          </div>
        ) : (
          <p className="text-xs" style={{ color: '#444' }}>Analyzing…</p>
        )}
        <div className="flex items-center gap-1.5 mt-1">
          <div className="w-1.5 h-1.5 rounded-full" style={{ background: '#333' }} />
          <span style={{ color: '#444', fontSize: 10 }}>depth {evaluation.depth}</span>
        </div>
      </div>
    </div>
  );
}

/* ─── Board Controls ─────────────────────────────────────────── */
function BoardControls({ onFlip, onReset, onCopyFen, arrowMode, onToggleArrows, fen }) {
  const [copied, setCopied] = useState(false);

  function handleCopy() {
    navigator.clipboard.writeText(fen).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
    onCopyFen();
  }

  const btnBase = "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all duration-150";
  const btnNorm = `${btnBase} border-border text-muted hover:text-primary hover:border-accent/30`;
  const btnActv = `${btnBase} text-accent border-accent/40 bg-accent/8`;

  return (
    <div className="flex items-center gap-2 flex-wrap mt-3">
      <button onClick={onFlip} className={btnNorm} title="Flip board">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>
        </svg>
        Flip
      </button>
      <button onClick={onReset} className={btnNorm} title="Reset to start">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4.5"/>
        </svg>
        Reset
      </button>
      <button onClick={handleCopy} className={copied ? btnActv : btnNorm} title="Copy FEN">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
        </svg>
        {copied ? 'Copied!' : 'Copy FEN'}
      </button>
      <button onClick={onToggleArrows} className={arrowMode ? btnActv : btnNorm} title="Toggle arrow drawing (right-click drag)">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
        </svg>
        Arrows {arrowMode ? 'ON' : 'OFF'}
      </button>
    </div>
  );
}

/* ─── Main ChessBoard ────────────────────────────────────────── */
export default function ChessBoard() {
  const { ready, engineError, evaluation, analyze, getBestMove, stop } = useStockfish();

  const [mode,        setMode]        = useState('analysis');
  const [game,        setGame]        = useState(() => new Chess());
  const [fen,         setFen]         = useState('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
  const [orientation, setOrientation] = useState('white');
  const [moves,       setMoves]       = useState([]); // { san, annotation }
  const [lastMove,    setLastMove]    = useState(null);
  const [selectedSq,  setSelectedSq]  = useState(null);
  const [legalTargets,setLegalTargets]= useState([]);
  const [arrowMode,   setArrowMode]   = useState(false);
  const [arrows,      setArrows]      = useState([]);
  const [navIndex,    setNavIndex]    = useState(-1);

  // Analysis mode
  const [fenInput,    setFenInput]    = useState('');

  // Play mode
  const [playerColor, setPlayerColor] = useState('white');
  const [aiElo,       setAiElo]       = useState(1200);
  const [gameState,   setGameState]   = useState('idle'); // idle|playing|over
  const [gameResult,  setGameResult]  = useState('');
  const aiThinking    = useRef(false);
  const scoreHistory  = useRef([]); // [{fen, score}] for annotations

  // Puzzle mode
  const [puzzleIdx,   setPuzzleIdx]   = useState(0);
  const [puzzleStatus,setPuzzleStatus]= useState('playing'); // playing|correct|wrong
  const [puzzleAttempts, setPuzzleAttempts] = useState(0);

  // Review mode
  const [pgnInput,    setPgnInput]    = useState('');
  const [reviewMoves, setReviewMoves] = useState([]);
  const [reviewIdx,   setReviewIdx]   = useState(-1);

  // Current puzzle
  const puzzle = PUZZLES[puzzleIdx];

  /* — Board size via ref — */
  const boardRef  = useRef(null);
  const boardSize = BOARD_SIZE;

  /* ── Square highlighting ── */
  const customSquareStyles = useMemo(() => {
    const styles = {};
    if (lastMove) {
      styles[lastMove.from] = { backgroundColor: 'rgba(0,212,255,0.18)' };
      styles[lastMove.to]   = { backgroundColor: 'rgba(0,212,255,0.30)' };
    }
    if (selectedSq) {
      styles[selectedSq] = {
        backgroundColor: 'rgba(0,212,255,0.15)',
        boxShadow: `inset 0 0 0 2px rgba(0,212,255,0.7)`,
      };
      legalTargets.forEach(sq => {
        const occupied = game.get(sq);
        styles[sq] = occupied
          ? { background: `radial-gradient(circle, rgba(0,212,255,0.45) 60%, transparent 60%)`, }
          : { background: `radial-gradient(circle, rgba(0,212,255,0.55) 26%, transparent 26%)`, };
      });
    }
    return styles;
  }, [lastMove, selectedSq, legalTargets, game]);

  /* ── Square click (click-to-move) ── */
  function onSquareClick(sq) {
    // If a square is selected, try to move there
    if (selectedSq) {
      const result = tryMove(selectedSq, sq);
      if (!result) {
        // Try selecting the new square instead
        selectSquare(sq);
      }
      return;
    }
    selectSquare(sq);
  }

  function selectSquare(sq) {
    const piece = game.get(sq);
    if (!piece) { setSelectedSq(null); setLegalTargets([]); return; }
    // Only select pieces of current turn
    const isMyTurn = (mode === 'play')
      ? (playerColor[0] === game.turn())
      : true;
    if (!isMyTurn) return;
    if (piece.color !== game.turn()) return;

    setSelectedSq(sq);
    const legal = game.moves({ square: sq, verbose: true }).map(m => m.to);
    setLegalTargets(legal);
  }

  function tryMove(from, to, promotionPiece = 'q') {
    if (mode === 'analysis' || mode === 'review') {
      const newGame = new Chess(game.fen());
      const move = newGame.move({ from, to, promotion: promotionPiece });
      if (!move) return false;
      commitMove(newGame, move);
      return true;
    }
    if (mode === 'play' && gameState === 'playing') {
      if (playerColor[0] !== game.turn()) return false;
      const newGame = new Chess(game.fen());
      const prevFen = newGame.fen();
      const move = newGame.move({ from, to, promotion: promotionPiece });
      if (!move) return false;
      // Record score before for annotation
      const prevScore = evaluation.score;
      commitMove(newGame, move);
      scoreHistory.current.push({ fen: prevFen, score: prevScore });
      checkGameOver(newGame, move);
      return true;
    }
    if (mode === 'puzzle' && puzzleStatus === 'playing') {
      const uci = from + to + (promotionPiece !== 'q' ? promotionPiece : '');
      const uciShort = from + to;
      if (uciShort === puzzle.solution || uci === puzzle.solution) {
        const newGame = new Chess(game.fen());
        const move = newGame.move({ from, to, promotion: promotionPiece });
        if (!move) return false;
        commitMove(newGame, move);
        setPuzzleStatus('correct');
      } else {
        setPuzzleStatus('wrong');
        setTimeout(() => setPuzzleStatus('playing'), 1500);
      }
      return true;
    }
    return false;
  }

  function commitMove(newGame, move) {
    setGame(newGame);
    setFen(newGame.fen());
    setLastMove({ from: move.from, to: move.to });
    setSelectedSq(null);
    setLegalTargets([]);
    setMoves(prev => [...prev, { san: move.san, annotation: null }]);
    setNavIndex(prev => prev + 1);
    if (mode === 'analysis') analyze(newGame.fen());
  }

  function checkGameOver(g, lastMoveObj) {
    if (g.isGameOver()) {
      let result = 'Game over';
      if (g.isCheckmate()) result = g.turn() === 'w' ? 'Black wins by checkmate' : 'White wins by checkmate';
      else if (g.isDraw()) result = 'Draw';
      else if (g.isStalemate()) result = 'Stalemate — Draw';
      setGameResult(result);
      setGameState('over');
    }
  }

  /* ── Piece drop (drag & drop) ── */
  function onPieceDrop(from, to, piece) {
    const ok = tryMove(from, to);
    setSelectedSq(null);
    setLegalTargets([]);
    return ok;
  }

  /* ── AI move loop ── */
  useEffect(() => {
    if (mode !== 'play' || gameState !== 'playing' || aiThinking.current) return;
    const aiColor = playerColor === 'white' ? 'b' : 'w';
    if (game.turn() !== aiColor) return;
    if (game.isGameOver()) return;

    aiThinking.current = true;
    getBestMove(game.fen(), { eloLimit: aiElo, movetime: 800 }).then(uci => {
      aiThinking.current = false;
      if (!uci) return;
      const m = uciToMove(uci);
      const newGame = new Chess(game.fen());
      const move = newGame.move(m);
      if (!move) return;
      commitMove(newGame, move);
      checkGameOver(newGame, move);
    });
  }, [fen, mode, gameState, playerColor, aiElo, game, getBestMove]);

  /* ── Auto-analyze on FEN change (Analysis mode) ── */
  useEffect(() => {
    if (mode === 'analysis' && ready) {
      analyze(fen);
    }
  }, [fen, mode, ready]);

  /* ── Reset helpers ── */
  function resetBoard(newFen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1') {
    const g = new Chess(newFen);
    setGame(g);
    setFen(newFen);
    setMoves([]);
    setLastMove(null);
    setSelectedSq(null);
    setLegalTargets([]);
    setNavIndex(-1);
    setArrows([]);
    stop();
  }

  /* ── Load Analysis FEN ── */
  function loadFen() {
    try {
      const g = new Chess(fenInput.trim() || undefined);
      resetBoard(g.fen());
      setFenInput(g.fen());
      analyze(g.fen());
    } catch { /* invalid FEN */ }
  }

  /* ── Start Play mode ── */
  function startGame() {
    resetBoard();
    setGameState('playing');
    setGameResult('');
    scoreHistory.current = [];
    aiThinking.current = false;
    if (playerColor === 'black') {
      // AI plays first as white
    }
  }

  /* ── Load puzzle ── */
  function loadPuzzle(idx) {
    const p = PUZZLES[idx];
    const g = new Chess(p.fen);
    setGame(g);
    setFen(p.fen);
    setMoves([]);
    setLastMove(null);
    setSelectedSq(null);
    setLegalTargets([]);
    setPuzzleStatus('playing');
    setPuzzleAttempts(0);
    setArrows([]);
    stop();
    setOrientation(p.fen.includes(' w ') ? 'white' : 'black');
  }

  useEffect(() => {
    if (mode === 'puzzle') loadPuzzle(puzzleIdx);
  }, [puzzleIdx, mode]);

  /* ── Load PGN for review ── */
  function loadPgn() {
    try {
      const g = new Chess();
      g.loadPgn(pgnInput.trim());
      const hist = g.history({ verbose: true });
      if (!hist.length) return;
      // Build FEN snapshots
      const snapshots = [];
      const tmp = new Chess();
      snapshots.push(tmp.fen());
      hist.forEach(m => { tmp.move(m); snapshots.push(tmp.fen()); });

      setReviewMoves(hist.map((m, i) => ({ san: m.san, fen: snapshots[i + 1] })));
      setReviewIdx(-1);
      const g2 = new Chess();
      setGame(g2);
      setFen(g2.fen());
      setMoves([]);
      setLastMove(null);
      setArrows([]);
    } catch { /* invalid PGN */ }
  }

  function reviewNavigate(dir) {
    const next = reviewIdx + dir;
    if (next < -1 || next >= reviewMoves.length) return;
    setReviewIdx(next);
    if (next === -1) {
      const g = new Chess();
      setGame(g); setFen(g.fen()); setLastMove(null); setMoves([]);
    } else {
      const targetFen = reviewMoves[next].fen;
      const g = new Chess(targetFen);
      setGame(g); setFen(targetFen);
      setMoves(reviewMoves.slice(0, next + 1));
      const m = reviewMoves[next];
      if (next > 0) {
        const prev = reviewMoves[next - 1];
        setLastMove(null); // chess.js doesn't give from/to in history easily
      }
      if (ready) analyze(targetFen);
    }
  }

  /* ── Mode switch ── */
  function switchMode(m) {
    setMode(m);
    stop();
    if (m === 'analysis') resetBoard();
    if (m === 'play') { resetBoard(); setGameState('idle'); }
    if (m === 'puzzle') { setPuzzleIdx(0); loadPuzzle(0); }
    if (m === 'review') resetBoard();
  }

  /* ── Sidebar content per mode ── */
  function SidePanel() {
    if (mode === 'analysis') return (
      <div className="space-y-3">
        <div>
          <label className="text-xs text-muted uppercase tracking-wider block mb-1.5">Load FEN</label>
          <input
            value={fenInput}
            onChange={e => setFenInput(e.target.value)}
            placeholder="Paste FEN position…"
            className="input-field w-full text-xs font-mono"
            onKeyDown={e => e.key === 'Enter' && loadFen()}
          />
          <button onClick={loadFen} className="btn-primary w-full mt-2 py-1.5 text-xs">
            Analyze Position
          </button>
        </div>
        <MoveList
          moves={moves}
          currentIndex={navIndex}
          onNavigate={null}
          evaluation={evaluation}
          engineReady={ready}
        />
      </div>
    );

    if (mode === 'play') return (
      <div className="space-y-3">
        {gameState === 'idle' ? (
          <>
            <div>
              <label className="text-xs text-muted uppercase tracking-wider block mb-2">Play as</label>
              <div className="flex gap-2">
                {['white', 'black'].map(c => (
                  <button key={c} onClick={() => setPlayerColor(c)}
                    className="flex-1 py-2 text-xs rounded-lg border font-medium capitalize transition-all"
                    style={playerColor === c
                      ? { borderColor: 'rgba(0,212,255,0.5)', color: ACCENT, background: 'rgba(0,212,255,0.08)' }
                      : { borderColor: '#1e1e1e', color: '#888' }
                    }>
                    {c === 'white' ? '♔' : '♚'} {c}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1.5">
                <label className="text-xs text-muted uppercase tracking-wider">AI Strength</label>
                <span className="text-xs font-bold" style={{ color: ACCENT }}>ELO {aiElo}</span>
              </div>
              <input type="range" min={600} max={2800} step={50} value={aiElo}
                onChange={e => setAiElo(+e.target.value)}
                className="w-full accent-cyan-400" style={{ accentColor: ACCENT }}
              />
              <div className="flex justify-between text-xs text-muted mt-1">
                <span>600</span><span>Beginner</span><span>2800</span>
              </div>
            </div>
            <button onClick={startGame} className="btn-primary w-full py-2.5">
              Start Game
            </button>
          </>
        ) : gameState === 'over' ? (
          <div className="space-y-3">
            <div className="rounded-lg p-3 text-center" style={{ background: 'rgba(0,212,255,0.07)', border: '1px solid rgba(0,212,255,0.2)' }}>
              <p className="text-xs text-muted mb-1">Result</p>
              <p className="font-bold text-sm" style={{ color: ACCENT }}>{gameResult}</p>
            </div>
            <MoveList moves={moves} currentIndex={navIndex} evaluation={evaluation} engineReady={ready} />
            <button onClick={() => { resetBoard(); setGameState('idle'); }}
              className="btn-secondary w-full py-2 text-xs">New Game</button>
          </div>
        ) : (
          <>
            <div className="rounded-lg px-3 py-2 flex items-center gap-2 mb-1"
              style={{ background: '#0a0a0a', border: '1px solid #1e1e1e' }}>
              <div className="w-3 h-3 rounded-full border border-border"
                style={{ background: game.turn() === 'w' ? '#f5f5f5' : '#111' }} />
              <span className="text-xs text-muted">
                {game.turn() === playerColor[0] ? 'Your turn' : 'AI thinking…'}
              </span>
              {game.isCheck() && (
                <span className="text-xs font-bold ml-auto" style={{ color: '#ef4444' }}>CHECK!</span>
              )}
            </div>
            <MoveList moves={moves} currentIndex={navIndex} evaluation={evaluation} engineReady={ready} />
            <button onClick={() => { stop(); setGameState('idle'); resetBoard(); }}
              className="btn-secondary w-full py-1.5 text-xs mt-1">Resign</button>
          </>
        )}
      </div>
    );

    if (mode === 'puzzle') return (
      <div className="space-y-3">
        <div>
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs text-muted">Puzzle {puzzleIdx + 1}/{PUZZLES.length}</span>
            <span className="text-xs px-2 py-0.5 rounded-full border"
              style={{ borderColor: 'rgba(0,212,255,0.3)', color: ACCENT }}>
              {puzzle.difficulty}
            </span>
          </div>
          <p className="text-primary font-semibold text-sm">{puzzle.title}</p>
          <p className="text-muted text-xs mt-1 leading-relaxed">{puzzle.desc}</p>
          <div className="mt-2 flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full" style={{ background: ACCENT }} />
            <span className="text-xs" style={{ color: ACCENT }}>{puzzle.theme}</span>
          </div>
        </div>

        {/* Status */}
        {puzzleStatus === 'correct' && (
          <div className="rounded-lg p-3 text-center"
            style={{ background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)' }}>
            <p className="font-bold text-sm" style={{ color: '#22c55e' }}>✓ Correct!</p>
          </div>
        )}
        {puzzleStatus === 'wrong' && (
          <div className="rounded-lg p-3 text-center"
            style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)' }}>
            <p className="font-bold text-sm" style={{ color: '#ef4444' }}>✗ Try again</p>
          </div>
        )}

        {/* Navigation */}
        <div className="flex gap-2">
          <button onClick={() => setPuzzleIdx(i => Math.max(0, i - 1))}
            disabled={puzzleIdx === 0}
            className="btn-secondary flex-1 py-1.5 text-xs disabled:opacity-30">← Prev</button>
          <button
            onClick={() => { loadPuzzle(puzzleIdx); }}
            className="btn-secondary flex-1 py-1.5 text-xs">↺ Reset</button>
          <button onClick={() => setPuzzleIdx(i => Math.min(PUZZLES.length - 1, i + 1))}
            disabled={puzzleIdx === PUZZLES.length - 1}
            className="btn-secondary flex-1 py-1.5 text-xs disabled:opacity-30">Next →</button>
        </div>

        {puzzleStatus === 'correct' && (
          <button onClick={() => setPuzzleIdx(i => Math.min(PUZZLES.length - 1, i + 1))}
            className="btn-primary w-full py-2 text-xs">Next Puzzle →</button>
        )}
      </div>
    );

    if (mode === 'review') return (
      <div className="space-y-3">
        <div>
          <label className="text-xs text-muted uppercase tracking-wider block mb-1.5">Paste PGN</label>
          <textarea value={pgnInput} onChange={e => setPgnInput(e.target.value)}
            placeholder={'1. e4 e5 2. Nf3 Nc6 3. Bb5 a6…'}
            className="input-field w-full text-xs font-mono resize-none"
            style={{ minHeight: 80 }}
          />
          <button onClick={loadPgn} className="btn-primary w-full mt-2 py-1.5 text-xs">
            Load PGN
          </button>
        </div>
        {reviewMoves.length > 0 && (
          <>
            <MoveList
              moves={reviewMoves.slice(0, Math.max(0, reviewIdx + 1))}
              currentIndex={reviewIdx}
              onNavigate={i => { setReviewIdx(i); reviewNavigate(i - reviewIdx); }}
              evaluation={evaluation}
              engineReady={ready}
            />
            <div className="flex gap-2">
              <button onClick={() => reviewNavigate(-10)} className="btn-secondary flex-1 py-1.5 text-xs">⟪</button>
              <button onClick={() => reviewNavigate(-1)} className="btn-secondary flex-1 py-1.5 text-xs">←</button>
              <button onClick={() => reviewNavigate(1)} className="btn-secondary flex-1 py-1.5 text-xs">→</button>
              <button onClick={() => reviewNavigate(10)} className="btn-secondary flex-1 py-1.5 text-xs">⟫</button>
            </div>
            <p className="text-xs text-center text-muted">
              Move {Math.max(0, reviewIdx + 1)} / {reviewMoves.length}
            </p>
          </>
        )}
      </div>
    );

    return null;
  }

  const TABS = [
    { id: 'analysis', label: 'Analysis' },
    { id: 'play',     label: 'Play vs AI' },
    { id: 'puzzle',   label: 'Puzzle' },
    { id: 'review',   label: 'Review' },
  ];

  return (
    <div className="space-y-4">
      {/* Tabs */}
      <div className="flex gap-1 bg-elevated border border-border rounded-xl p-1 w-fit">
        {TABS.map(t => (
          <button key={t.id} onClick={() => switchMode(t.id)}
            className="px-4 py-2 rounded-lg text-sm font-medium transition-all duration-150"
            style={mode === t.id
              ? { background: 'rgba(0,212,255,0.1)', color: ACCENT, boxShadow: '0 0 12px rgba(0,212,255,0.1)' }
              : { color: '#888' }
            }>
            {t.label}
          </button>
        ))}
      </div>

      {/* Engine status */}
      {engineError && (
        <div className="text-xs px-3 py-2 rounded-lg border border-error/30 text-error bg-error/8">
          Engine: {engineError}
        </div>
      )}

      {/* Board + Eval + Side panel */}
      <div className="flex gap-4 items-start">
        {/* Eval bar */}
        <EvalBar evaluation={evaluation} height={boardSize} />

        {/* Board */}
        <div
          ref={boardRef}
          style={{
            width: boardSize,
            boxShadow: '0 0 0 1px #1e1e1e, 0 0 32px rgba(0,212,255,0.06)',
            borderRadius: 8,
            overflow: 'hidden',
            flexShrink: 0,
          }}
        >
          <Chessboard
            id="main-board"
            boardWidth={boardSize}
            position={fen}
            boardOrientation={orientation}
            onPieceDrop={onPieceDrop}
            onSquareClick={onSquareClick}
            customSquareStyles={customSquareStyles}
            customDarkSquareStyle={{ backgroundColor: DARK_SQ }}
            customLightSquareStyle={{ backgroundColor: LIGHT_SQ }}
            animationDuration={200}
            arePiecesDraggable={
              mode === 'analysis' ||
              (mode === 'play' && gameState === 'playing' && game.turn() === playerColor[0]) ||
              (mode === 'puzzle' && puzzleStatus === 'playing')
            }
            customArrows={arrows}
            onArrowsChange={setArrows}
            showBoardNotation={true}
            customBoardStyle={{
              borderRadius: '8px',
            }}
          />
        </div>

        {/* Side panel */}
        <div
          className="card flex flex-col"
          style={{ width: 220, minWidth: 220, minHeight: boardSize }}
        >
          <div className="p-3 flex-1 overflow-y-auto">
            <SidePanel />
          </div>
        </div>
      </div>

      {/* Controls */}
      <BoardControls
        onFlip={() => setOrientation(o => o === 'white' ? 'black' : 'white')}
        onReset={() => {
          if (mode === 'puzzle') loadPuzzle(puzzleIdx);
          else resetBoard();
        }}
        onCopyFen={() => {}}
        arrowMode={arrowMode}
        onToggleArrows={() => setArrowMode(a => !a)}
        fen={fen}
      />
    </div>
  );
}
