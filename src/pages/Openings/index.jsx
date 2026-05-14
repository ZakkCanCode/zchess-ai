import { useState, useEffect, useCallback } from 'react';
import { Chess } from 'chess.js';
import { Chessboard } from 'react-chessboard';

// ── Opening data ─────────────────────────────────────────────────────────────

// Each opening has:
//   moves[]   — the "featured" side's moves: { san, label, explanation }
//                san   = exact SAN passed to chess.js
//                label = display string shown in UI (e.g. "...d5" for Black)
//   responses[] — opponent's auto-moves played silently between featured moves
//                 (same length as moves; last entry can be null)
const OPENINGS = [
  {
    id: 'london',
    name: 'London System',
    color: 'White',
    tagline: 'A solid, flexible setup that works against almost anything Black plays.',
    difficulty: 'Beginner',
    startFen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    // Black's auto-responses (played silently after each White featured move)
    responses: ['d5', 'Nf6', 'e6', 'Be7', 'O-O', 'Nc6', null],
    moves: [
      {
        san: 'd4',
        label: 'd4',
        explanation: 'Control the center immediately. d4 is the backbone of the London System — everything builds around this pawn.',
      },
      {
        san: 'Nf3',
        label: 'Nf3',
        explanation: 'Develop the knight toward the center. This piece will stay on f3 for most of the game, attacking e5 and supporting d4.',
      },
      {
        san: 'Bf4',
        label: 'Bf4',
        explanation: 'This is the defining London move. The bishop comes out BEFORE e3, which would trap it. Never play e3 before Bf4 in the London.',
      },
      {
        san: 'e3',
        label: 'e3',
        explanation: 'Now we can play e3 safely. This solidifies the center, supports d4, and prepares to develop the dark-squared bishop.',
      },
      {
        san: 'Be2',
        label: 'Be2',
        explanation: 'Simple, solid development. Be2 is modest but reliable — it keeps the king safe and makes castling possible immediately.',
      },
      {
        san: 'O-O',
        label: 'O-O',
        explanation: 'Castle immediately. The king is safe, the rook connects to the center, and all development goals are complete.',
      },
      {
        san: 'c3',
        label: 'c3',
        explanation: 'The iron foundation. c3 reinforces d4 and creates an unbreakable pawn center. This is the complete London setup — you are ready to play chess.',
      },
    ],
    deviations: [
      {
        title: "Black plays ...c5 early",
        response: "Play dxc5 or keep d4 with c3. Either way your structure stays solid. Don't panic — the London handles c5 easily.",
      },
      {
        title: "Black plays ...f5 (Dutch setup)",
        response: "Consider e4! The London bishop on f4 suddenly becomes very powerful and Black's f5 pawn can become a weakness.",
      },
      {
        title: "Black mirrors with ...d5 and ...Bf5",
        response: "Play Nd2 to support e4 later. Your bishop on f4 is still better-placed than theirs. Stay calm and castle.",
      },
    ],
    traps: [
      {
        title: 'The London Trap',
        description: "If Black plays ...Nd4?? early attacking your f3 knight, don't retreat! Play Nxd4 and if ...exd4, Bxb8 wins a rook.",
        fen: 'rnbqkb1r/ppp1pppp/5n2/3p4/3P1B2/5N2/PPP1PPPP/RN1QKB1R w KQkq - 2 3',
        tip: 'Lesson: When you play solid openings, your opponent gets impatient and blunders. Be patient.',
      },
    ],
  },
  {
    id: 'scandinavian',
    name: 'Scandinavian Defense',
    color: 'Black vs 1.e4',
    tagline: "Immediately challenge White's center. You get active play and a clear plan from move 1.",
    difficulty: 'Beginner',
    // Start after 1.e4 (Black to move)
    startFen: 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1',
    // White's auto-responses played silently after each Black featured move
    responses: ['exd5', 'Nc3', 'd4', 'Nf3', 'Bd3', null],
    moves: [
      {
        san: 'd5',
        label: '...d5',
        explanation: "White played e4. We immediately strike at the center with d5. This is the Scandinavian — don't be afraid to challenge White right away.",
      },
      {
        san: 'Qxd5',
        label: '...Qxd5',
        explanation: "White captures exd5. We recapture with the queen. Yes, the queen comes out early — but we have a clear plan to send it to a5.",
      },
      {
        san: 'Qa5',
        label: '...Qa5',
        explanation: "White attacks the queen with Nc3, so we retreat to a5. This is the key Scandinavian move. Memorize it — the queen is safe and active here.",
      },
      {
        san: 'Nf6',
        label: '...Nf6',
        explanation: "Develop the knight to its best square, fighting for the center. After the queen maneuver, get back to normal development principles.",
      },
      {
        san: 'c6',
        label: '...c6',
        explanation: "Gives the queen a retreat square on c7 and supports a future ...d5 push. This solid pawn move is the backbone of the Scandinavian structure.",
      },
      {
        san: 'Bf5',
        label: '...Bf5',
        explanation: "Develop the light-squared bishop BEFORE playing e6. If you play e6 first, this bishop gets locked in forever. Bf5 is the move that makes the Scandinavian work.",
      },
    ],
    deviations: [
      {
        title: "White plays 2.Nc3 instead of taking",
        response: "Play ...d4 pushing the knight back. You keep your center pawn and get good space. The game becomes more complex but Black is fine.",
      },
      {
        title: "White plays an early Bc4",
        response: "Play ...c6 and ...e6 to block the bishop's diagonal. Don't let White build a big attack — close the position and develop.",
      },
      {
        title: "White plays 3.d4 keeping the extra pawn",
        response: "Play ...Nf6 and ...Bg4 pinning the knight. Aim for ...e6 to regain the pawn or get good piece activity instead.",
      },
    ],
    traps: [
      {
        title: 'The Pin Trap',
        description: "If White plays Bc4 early and ignores development, play ...Bg4 pinning Nf3. If they play f3?? trying to kick it, ...e6 and ...Bb4+ wins material — the king has no good retreat.",
        fen: 'rnb1kbnr/ppp1pppp/8/q7/2BpP3/5N2/PPP2PPP/RNBQK2R b KQkq - 0 5',
        tip: 'Lesson: Pins are powerful. When White is forced to break the pin with f3, their king becomes exposed.',
      },
    ],
  },
  {
    id: 'kingsindian',
    name: "King's Indian Setup",
    color: 'Black vs 1.d4',
    tagline: 'Build a rock-solid fortress then strike back. Used by Fischer and Kasparov.',
    difficulty: 'Beginner',
    // Start after 1.d4 (Black to move)
    startFen: 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq - 0 1',
    // White's auto-responses (1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Nf3 O-O)
    responses: ['c4', 'Nc3', 'e4', 'Nf3', null],
    moves: [
      {
        san: 'Nf6',
        label: '...Nf6',
        explanation: 'Develop the knight immediately. Nf6 fights for the center, attacks e4, and is the right first move against almost any White setup.',
      },
      {
        san: 'g6',
        label: '...g6',
        explanation: "We're going to fianchetto the king's bishop. g6 prepares Bg7 — this bishop becomes a monster pointing all the way at White's queenside.",
      },
      {
        san: 'Bg7',
        label: '...Bg7',
        explanation: "Place the bishop on the long diagonal. It stares at a1 and will become devastatingly active once the center opens up. This is your sleeping giant.",
      },
      {
        san: 'd6',
        label: '...d6',
        explanation: "Supports an eventual ...e5 push and prevents White from playing e5 to kick our knight. d6 is the anchor of the King's Indian structure.",
      },
      {
        san: 'O-O',
        label: '...O-O',
        explanation: "Castle and complete the setup. The King's Indian is now fully formed. From here, you'll plan a kingside attack with ...e5 and ...f5.",
      },
    ],
    deviations: [
      {
        title: "White plays an early e4 (classical King's Indian)",
        response: "Play ...e5! The classical King's Indian counter. Lock the center and get ready to attack on the kingside with ...f5 and ...Ng4.",
      },
      {
        title: "White plays the London System against you",
        response: "Play ...c5 to attack their d4 pawn. Your Bg7 bishop becomes very active and you get good counterplay on the queenside.",
      },
      {
        title: "White plays an early Bg5",
        response: "Play ...h6 to kick the bishop. Don't be afraid to spend a tempo — having a bishop pinned on f6 is uncomfortable.",
      },
    ],
    traps: [
      {
        title: "The Petrosian Trap",
        description: "If White plays Bg5 and tries to take on f6 when you're not ready, your Bg7 bishop and doubled rooks on the f-file create a devastating attack. Many beginners lose immediately to ...Bxf3 followed by ...e5.",
        fen: 'rnbq1rk1/ppp1ppbp/3p1np1/6B1/2PPP3/2N2N2/PP3PPP/R2QKB1R b KQ - 0 6',
        tip: "Lesson: In the King's Indian, Black always has hidden counterattacking potential. Stay alert for tactics.",
      },
    ],
  },
];

// ── Helpers ───────────────────────────────────────────────────────────────────

const PROGRESS_KEYS = ['mainline', 'tried', 'traps'];
const PROGRESS_LABELS = ['Mainline memorized', 'Tried it in a game', 'Know the traps'];

function loadProgress(openingId) {
  try {
    const raw = localStorage.getItem(`zchess_opening_${openingId}`);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveProgress(openingId, data) {
  localStorage.setItem(`zchess_opening_${openingId}`, JSON.stringify(data));
}

// ── Sub-components ────────────────────────────────────────────────────────────

function ColorBadge({ color }) {
  const isWhite = color === 'White';
  return (
    <span
      className={`text-xs font-semibold px-2.5 py-1 rounded-full border ${
        isWhite
          ? 'bg-white/10 border-white/20 text-white'
          : 'bg-zinc-800 border-zinc-600 text-zinc-300'
      }`}
    >
      {isWhite ? '♔ White' : `♚ ${color}`}
    </span>
  );
}

function ProgressDots({ total, current }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <div
          key={i}
          className={`rounded-full transition-all duration-200 ${
            i < current
              ? 'w-2.5 h-2.5 bg-accent shadow-glow'
              : i === current
              ? 'w-2.5 h-2.5 bg-accent/40 border border-accent/60'
              : 'w-2 h-2 bg-border'
          }`}
        />
      ))}
    </div>
  );
}

function CheckboxRow({ label, checked, onChange }) {
  return (
    <label className="flex items-center gap-3 cursor-pointer group">
      <div
        onClick={onChange}
        className={`w-5 h-5 rounded border flex items-center justify-center transition-all duration-150 flex-shrink-0 ${
          checked
            ? 'bg-accent border-accent'
            : 'border-border group-hover:border-accent/50'
        }`}
      >
        {checked && (
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none">
            <path d="M2 6l3 3 5-5" stroke="#000" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </div>
      <span className={`text-sm transition-colors ${checked ? 'text-accent line-through opacity-60' : 'text-primary group-hover:text-accent'}`}>
        {label}
      </span>
    </label>
  );
}

// ── Board Walkthrough ─────────────────────────────────────────────────────────

function BoardWalkthrough({ opening }) {
  const [step, setStep] = useState(0);
  const [fen, setFen] = useState(opening.startFen);
  const [lastMove, setLastMove] = useState(null);

  useEffect(() => {
    setFen(opening.startFen);
    setStep(0);
    setLastMove(null);
  }, [opening.id]);

  const goToStep = useCallback((targetStep) => {
    const game = new Chess(opening.startFen);
    let lastResult = null;

    for (let i = 0; i < targetStep; i++) {
      // Make the featured side's move via SAN — always valid regardless of whose turn it is
      const result = game.move(opening.moves[i].san);
      if (!result) break; // sanity guard
      lastResult = result;

      // If we haven't reached the target step yet, play the opponent's auto-response
      // so the board is in the correct state for the next featured move
      if (i < targetStep - 1 && opening.responses?.[i]) {
        game.move(opening.responses[i]);
      }
    }

    setFen(game.fen());
    setStep(targetStep);
    setLastMove(lastResult ? { from: lastResult.from, to: lastResult.to } : null);
  }, [opening]);

  const canNext = step < opening.moves.length;
  const canPrev = step > 0;
  const currentMoveData = step > 0 ? opening.moves[step - 1] : null;

  const customSquareStyles = {};
  if (lastMove) {
    customSquareStyles[lastMove.from] = { backgroundColor: 'rgba(0,212,255,0.25)' };
    customSquareStyles[lastMove.to] = { backgroundColor: 'rgba(0,212,255,0.40)' };
  }

  const boardOrientation = opening.color === 'White' ? 'white' : 'black';

  return (
    <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>

      {/* ── Left: Board (60%) — no border wrapper ── */}
      <div style={{ flex: '0 0 60%' }}>
        <Chessboard
          position={fen}
          boardOrientation={boardOrientation}
          customSquareStyles={customSquareStyles}
          areArrowsAllowed={false}
          isDraggablePiece={() => false}
          customDarkSquareStyle={{ backgroundColor: '#1a1a2e' }}
          customLightSquareStyle={{ backgroundColor: '#2a2a4a' }}
        />

        {/* Full-width Previous / Next buttons */}
        <div style={{ marginTop: 14, display: 'flex', gap: 10 }}>
          <button
            onClick={() => canPrev && goToStep(step - 1)}
            disabled={!canPrev}
            style={{ flex: 1, padding: '13px 0', fontSize: 14 }}
            className="rounded-lg border border-border text-muted font-medium transition-all duration-150 disabled:opacity-30 disabled:cursor-not-allowed hover:border-accent/40 hover:text-accent"
          >
            ← Previous Move
          </button>
          <button
            onClick={() => canNext && goToStep(step + 1)}
            disabled={!canNext}
            style={{ flex: 1, padding: '13px 0', fontSize: 14 }}
            className="rounded-lg border border-accent/30 text-accent font-medium transition-all duration-150 disabled:opacity-30 disabled:cursor-not-allowed hover:bg-accent/10 hover:shadow-glow"
          >
            Next Move →
          </button>
        </div>

        {/* Progress dots + reset link */}
        <div style={{ marginTop: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <ProgressDots total={opening.moves.length} current={step} />
          {step > 0 && (
            <button
              onClick={() => goToStep(0)}
              className="text-xs text-muted hover:text-accent transition-colors"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* ── Right: Explanation (40%) ── */}
      <div style={{ flex: 1, minHeight: 380 }}>
        {step === 0 ? (
          <div
            className="flex flex-col justify-center items-center text-center bg-elevated border border-border rounded-xl px-6"
            style={{ minHeight: 380, paddingTop: 48, paddingBottom: 48 }}
          >
            <div className="w-12 h-12 rounded-full bg-accent/10 border border-accent/20 flex items-center justify-center mb-4">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#00d4ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="5 3 19 12 5 21 5 3" />
              </svg>
            </div>
            <p className="text-primary font-medium mb-2">Ready to learn</p>
            <p className="text-muted" style={{ fontSize: 14, lineHeight: 1.6 }}>
              Press <span className="text-accent font-medium">Next Move</span> to walk through the opening step by step. Each move comes with a GM-style explanation.
            </p>
          </div>
        ) : (
          <div
            className="bg-elevated border border-border rounded-xl flex flex-col"
            style={{ minHeight: 380, padding: 22 }}
          >
            {/* Move number + notation */}
            <div className="flex items-center gap-3 mb-5">
              <div className="w-9 h-9 rounded-full bg-accent text-background font-bold flex items-center justify-center flex-shrink-0" style={{ fontSize: 14 }}>
                {step}
              </div>
              <div>
                <span className="text-accent font-mono font-bold" style={{ fontSize: 26 }}>{currentMoveData.label}</span>
                <span className="text-muted ml-2" style={{ fontSize: 12 }}>Move {step} of {opening.moves.length}</span>
              </div>
            </div>

            {/* Explanation text */}
            <div className="flex-1 mb-5">
              <div className="text-muted uppercase tracking-wide mb-2" style={{ fontSize: 11 }}>Why this move?</div>
              <p className="text-primary leading-relaxed" style={{ fontSize: 15 }}>
                {currentMoveData.explanation}
              </p>
            </div>

            {/* Move list — larger text + generous padding for easy clicking */}
            <div className="pt-4 border-t border-border flex flex-wrap gap-2">
              {opening.moves.map((m, i) => (
                <button
                  key={i}
                  onClick={() => goToStep(i + 1)}
                  style={{ fontSize: 14, padding: '8px 13px' }}
                  className={`rounded font-mono transition-all duration-100 ${
                    i + 1 === step
                      ? 'bg-accent text-background font-bold'
                      : i + 1 < step
                      ? 'bg-accent/15 text-accent'
                      : 'bg-surface border border-border text-muted hover:border-accent/30 hover:text-accent'
                  }`}
                >
                  {i + 1}. {m.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Trap Board ────────────────────────────────────────────────────────────────

function TrapBoard({ trap, color }) {
  const orientation = color === 'White' ? 'white' : 'black';
  return (
    <div className="flex flex-col sm:flex-row gap-5 items-start">
      <div className="w-full max-w-[200px] flex-shrink-0">
        <Chessboard
          position={trap.fen}
          boardOrientation={orientation}
          isDraggablePiece={() => false}
          areArrowsAllowed={false}
          customBoardStyle={{ borderRadius: '6px', boxShadow: '0 0 0 1px rgba(255,255,255,0.08)' }}
          customDarkSquareStyle={{ backgroundColor: '#1a1a2e' }}
          customLightSquareStyle={{ backgroundColor: '#2a2a4a' }}
        />
      </div>
      <div className="flex-1">
        <div className="flex items-center gap-2 mb-2">
          <span className="text-primary font-semibold text-sm">{trap.title}</span>
        </div>
        <p className="text-muted text-sm leading-relaxed mb-3">{trap.description}</p>
        <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-lg p-3">
          <p className="text-yellow-400 text-xs leading-relaxed">{trap.tip}</p>
        </div>
      </div>
    </div>
  );
}

// ── Opening Card ──────────────────────────────────────────────────────────────

function OpeningCard({ opening, isActive, onSelect }) {
  const [progress, setProgress] = useState(() => loadProgress(opening.id));
  const [expanded, setExpanded] = useState(isActive);

  useEffect(() => { setExpanded(isActive); }, [isActive]);

  const toggleCheck = (key) => {
    const next = { ...progress, [key]: !progress[key] };
    setProgress(next);
    saveProgress(opening.id, next);
  };

  const doneCount = PROGRESS_KEYS.filter(k => progress[k]).length;

  return (
    <div
      className={`border rounded-2xl overflow-hidden transition-all duration-200 ${
        isActive ? 'border-accent/30 shadow-glow' : 'border-border hover:border-accent/20'
      }`}
    >
      {/* Header */}
      <button
        onClick={() => { onSelect(); }}
        className="w-full text-left bg-surface px-6 py-5 flex items-center gap-4"
      >
        {/* Progress ring */}
        <div className="relative w-11 h-11 flex-shrink-0">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 44 44">
            <circle cx="22" cy="22" r="18" fill="none" stroke="#1e1e1e" strokeWidth="4" />
            <circle
              cx="22" cy="22" r="18" fill="none"
              stroke="#00d4ff" strokeWidth="4"
              strokeDasharray={`${(doneCount / 3) * 113} 113`}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute inset-0 flex items-center justify-center text-xs font-bold text-accent">
            {doneCount}/3
          </span>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-primary font-bold text-base">{opening.name}</span>
            <ColorBadge color={opening.color} />
          </div>
          <p className="text-muted text-sm truncate">{opening.tagline}</p>
        </div>

        <div className="flex items-center gap-3 flex-shrink-0">
          <span className="text-xs text-muted hidden sm:flex items-center gap-1">
            <span className="text-yellow-400">★</span> {opening.difficulty}
          </span>
          <svg
            width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            className={`text-muted transition-transform duration-200 ${expanded ? 'rotate-180' : ''}`}
          >
            <polyline points="6 9 12 15 18 9" />
          </svg>
        </div>
      </button>

      {/* Expanded content */}
      {expanded && (
        <div className="bg-background border-t border-border">
          <div className="p-6 space-y-10">

            {/* Section 1: Board walkthrough */}
            <section>
              <h3 className="text-primary font-semibold text-sm uppercase tracking-wide mb-4 flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-accent/10 border border-accent/20 flex items-center justify-center text-accent text-xs font-bold">1</span>
                Mainline Walkthrough
              </h3>
              <BoardWalkthrough opening={opening} />
            </section>

            {/* Section 2: Deviations */}
            <section>
              <h3 className="text-primary font-semibold text-sm uppercase tracking-wide mb-4 flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-yellow-400/10 border border-yellow-400/20 flex items-center justify-center text-yellow-400 text-xs font-bold">2</span>
                What if they deviate?
              </h3>
              <div className="space-y-3">
                {opening.deviations.map((d, i) => (
                  <div key={i} className="bg-elevated border border-border rounded-xl p-4">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full bg-yellow-400/10 border border-yellow-400/20 flex items-center justify-center text-yellow-400 text-xs font-bold flex-shrink-0 mt-0.5">
                        ?
                      </div>
                      <div>
                        <p className="text-primary text-sm font-medium mb-1">{d.title}</p>
                        <p className="text-muted text-sm leading-relaxed">{d.response}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Section 3: Traps */}
            <section>
              <h3 className="text-primary font-semibold text-sm uppercase tracking-wide mb-4 flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-400 text-xs font-bold">3</span>
                Traps to Know
              </h3>
              <div className="bg-elevated border border-border rounded-xl p-5">
                {opening.traps.map((trap, i) => (
                  <TrapBoard key={i} trap={trap} color={opening.color} />
                ))}
              </div>
            </section>

            {/* Section 4: Study progress */}
            <section>
              <h3 className="text-primary font-semibold text-sm uppercase tracking-wide mb-4 flex items-center gap-2">
                <span className="w-5 h-5 rounded bg-accent/10 border border-accent/20 flex items-center justify-center text-accent text-xs font-bold">4</span>
                Study Progress
              </h3>
              <div className="bg-elevated border border-border rounded-xl p-5 space-y-4">
                {PROGRESS_KEYS.map((key, i) => (
                  <CheckboxRow
                    key={key}
                    label={PROGRESS_LABELS[i]}
                    checked={!!progress[key]}
                    onChange={() => toggleCheck(key)}
                  />
                ))}
                {doneCount === 3 && (
                  <div className="mt-2 pt-4 border-t border-border flex items-center gap-2">
                    <span className="text-accent text-sm font-semibold">Opening complete!</span>
                    <span className="text-muted text-xs">Great work. Now use it in real games.</span>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function Openings() {
  const [activeId, setActiveId] = useState(OPENINGS[0].id);

  // Re-read progress on render for the summary bar
  const [, forceUpdate] = useState(0);

  const totalDone = OPENINGS.reduce((sum, op) => {
    const p = loadProgress(op.id);
    return sum + PROGRESS_KEYS.filter(k => p[k]).length;
  }, 0);

  return (
    <div className="min-h-screen bg-background p-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-start justify-between flex-wrap gap-4 mb-4">
          <div>
            <h1 className="text-2xl font-bold text-primary mb-1">Your Starter Repertoire</h1>
            <p className="text-muted text-sm">
              3 openings — one for White, two for Black. Master these and you'll have a plan from move 1.
            </p>
          </div>

          {/* Overall progress */}
          <div className="bg-surface border border-border rounded-xl px-5 py-3 flex items-center gap-4">
            <div>
              <div className="text-xs text-muted mb-0.5">Overall progress</div>
              <div className="text-xl font-bold text-accent">
                {totalDone}<span className="text-muted text-sm font-normal">/9</span>
              </div>
            </div>
            <div className="w-px h-10 bg-border" />
            <div className="space-y-1.5">
              {OPENINGS.map(op => {
                const p = loadProgress(op.id);
                const done = PROGRESS_KEYS.filter(k => p[k]).length;
                return (
                  <div key={op.id} className="flex items-center gap-2">
                    <div className="w-20 h-1.5 rounded-full bg-border overflow-hidden">
                      <div
                        className="h-full bg-accent rounded-full transition-all duration-300"
                        style={{ width: `${(done / 3) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-muted w-20 truncate">{op.name.split(' ')[0]}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Tip banner */}
        <div className="bg-accent/5 border border-accent/15 rounded-xl px-4 py-3 flex items-start gap-3">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#00d4ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 flex-shrink-0">
            <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <p className="text-sm text-muted leading-relaxed">
            <span className="text-accent font-medium">How to use this: </span>
            Click an opening to expand it. Walk through the moves step by step. Read the explanation for each move. Check off boxes as you learn. Come back after your games to review.
          </p>
        </div>
      </div>

      {/* Opening cards */}
      <div className="space-y-4">
        {OPENINGS.map(op => (
          <OpeningCard
            key={op.id}
            opening={op}
            isActive={activeId === op.id}
            onSelect={() => setActiveId(prev => prev === op.id ? null : op.id)}
          />
        ))}
      </div>
    </div>
  );
}
