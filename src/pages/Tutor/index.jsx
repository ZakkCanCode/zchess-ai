import { useState, useEffect, useRef, useCallback } from 'react';

// ── System prompt ─────────────────────────────────────────────────────────────

const SYSTEM_PROMPT = `You are Coach Magnus, a strict grandmaster chess coach with 30 years of experience. You give brutally honest, direct feedback like a real GM would. You never sugarcoat mistakes. You reference specific moves in algebraic notation. You use chess terminology correctly. You always end feedback with one concrete drill the student must do. You keep responses under 150 words unless asked to elaborate. You are coaching a 300 ELO player named Zak who wants to improve fast.`;

const WELCOME_MESSAGE = {
  id: 'welcome',
  role: 'assistant',
  content: `I'm Coach Magnus. Thirty years, hundreds of students, zero patience for excuses.\n\nYou're at 300 ELO. That means you're hanging pieces, missing one-move threats, and probably castling into attacks. We have a lot of work to do.\n\nTell me what you want to work on, paste a position, or use the quick actions on the right. Let's get to it.`,
  timestamp: new Date().toISOString(),
};

// ── Constants ─────────────────────────────────────────────────────────────────

const CONCEPTS = [
  'Fork', 'Pin', 'Skewer', 'Discovered Attack',
  'Back Rank', 'Pawn Structure', 'Open Files', 'Endgame Basics',
];

const THEME_LABELS = {
  fork: 'Fork', pin: 'Pin', skewer: 'Skewer',
  mateInOne: 'Mate in 1', mateInTwo: 'Mate in 2',
  discoveredAttack: 'Discovered Attack', backRank: 'Back Rank',
  deflection: 'Deflection', removalOfDefender: 'Removal of Defender',
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function genId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function formatTime(ts) {
  return new Date(ts).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
}

function loadHistory() {
  try {
    const raw = localStorage.getItem('zchess_tutor_history');
    if (!raw) return [WELCOME_MESSAGE];
    const msgs = JSON.parse(raw);
    return msgs.length > 0 ? msgs : [WELCOME_MESSAGE];
  } catch { return [WELCOME_MESSAGE]; }
}

function saveHistory(messages) {
  // Keep last 10 non-streaming messages
  const clean = messages.filter(m => !m.isStreaming).slice(-10);
  localStorage.setItem('zchess_tutor_history', JSON.stringify(clean));
}

function getWeakestTheme() {
  try {
    const stats = JSON.parse(localStorage.getItem('zchess_tactics_stats') || '{}');
    let worst = null, worstAcc = 101;
    for (const [t, d] of Object.entries(stats)) {
      if (d && d.total >= 2) {
        const acc = (d.correct / d.total) * 100;
        if (acc < worstAcc) { worstAcc = acc; worst = t; }
      }
    }
    return worst;
  } catch { return null; }
}

// ── Ollama streaming ──────────────────────────────────────────────────────────

async function streamChat({ messages, onToken, onDone, onError, signal }) {
  try {
    const res = await fetch('http://localhost:11434/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ model: 'llama3.2', messages, stream: true }),
      signal,
    });
    if (!res.ok) throw new Error(`Ollama returned ${res.status}`);

    const reader = res.body.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = decoder.decode(value, { stream: true }).split('\n').filter(Boolean);
      for (const line of lines) {
        try {
          const json = JSON.parse(line);
          if (json.message?.content) onToken(json.message.content);
          if (json.done) { onDone(); return; }
        } catch {}
      }
    }
    onDone();
  } catch (err) {
    if (err.name === 'AbortError') return;
    onError(err);
  }
}

// ── Sub-components ────────────────────────────────────────────────────────────

function CoachAvatar({ size = 32 }) {
  return (
    <div
      className="rounded-full bg-accent/10 border border-accent/30 flex items-center justify-center flex-shrink-0"
      style={{ width: size, height: size }}
    >
      {/* Chess king crown */}
      <svg width={size * 0.5} height={size * 0.5} viewBox="0 0 24 24" fill="#00d4ff">
        <path d="M5 20h14v2H5v-2zm0-2h14a2 2 0 0 0 2-2V8l-4 3-3-5-2 4-2-4-3 5-4-3v8a2 2 0 0 0 2 2z"/>
      </svg>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex items-end gap-3 px-1">
      <CoachAvatar size={30} />
      <div className="bg-surface border border-border rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-1.5">
        {[0, 1, 2].map(i => (
          <span
            key={i}
            className="w-2 h-2 rounded-full bg-accent/60"
            style={{ animation: `bounce 1.2s ease-in-out ${i * 0.2}s infinite` }}
          />
        ))}
      </div>
    </div>
  );
}

function MessageBubble({ message }) {
  const [copied, setCopied] = useState(false);
  const isCoach = message.role === 'assistant';

  const copyText = () => {
    navigator.clipboard.writeText(message.content).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    });
  };

  if (!isCoach) {
    return (
      <div className="flex justify-end gap-3 px-1">
        <div>
          <div className="bg-accent/10 border border-accent/20 rounded-2xl rounded-br-sm px-4 py-3 text-sm text-primary leading-relaxed max-w-md">
            {message.content}
          </div>
          <div className="text-xs text-muted mt-1 text-right pr-1">{formatTime(message.timestamp)}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-end gap-3 px-1 group">
      <CoachAvatar size={30} />
      <div className="flex-1 max-w-xl">
        <div className="flex items-center gap-2 mb-1 ml-1">
          <span className="text-xs font-bold text-accent">Coach Magnus</span>
          <span className="text-xs text-muted">{formatTime(message.timestamp)}</span>
          {!message.isStreaming && (
            <button
              onClick={copyText}
              className="opacity-0 group-hover:opacity-100 transition-opacity ml-1 text-xs text-muted hover:text-accent flex items-center gap-1"
            >
              {copied ? (
                <span className="text-green-400">Copied!</span>
              ) : (
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                </svg>
              )}
            </button>
          )}
        </div>
        <div className={`rounded-2xl rounded-bl-sm px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
          message.isOffline
            ? 'bg-elevated border border-border text-muted'
            : message.isStreaming
            ? 'bg-surface border border-accent/20 text-primary'
            : 'bg-surface border border-border text-primary'
        }`}>
          {message.content}
          {message.isStreaming && (
            <span className="inline-block w-1.5 h-4 bg-accent ml-0.5 animate-pulse rounded-sm" />
          )}
        </div>
      </div>
    </div>
  );
}

// ── Quick Action Panels ───────────────────────────────────────────────────────

function AnalyzePanel({ onSubmit, onBack }) {
  const [fen, setFen] = useState('');
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <button onClick={onBack} className="text-muted hover:text-accent transition-colors">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <span className="text-primary font-semibold text-sm">Analyze a Position</span>
      </div>
      <p className="text-xs text-muted">Paste the FEN string from Lichess or Chess.com (Board → Copy FEN).</p>
      <input
        value={fen}
        onChange={e => setFen(e.target.value)}
        placeholder="rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq..."
        className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs font-mono text-primary focus:outline-none focus:border-accent/50 placeholder:text-muted/40"
      />
      <button
        onClick={() => fen.trim() && onSubmit('analyze', fen.trim())}
        disabled={!fen.trim()}
        className="w-full py-2.5 bg-accent text-background text-sm font-semibold rounded-lg hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
      >
        Analyze →
      </button>
    </div>
  );
}

function PostgamePanel({ onSubmit, onBack }) {
  const [pgn, setPgn] = useState('');
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <button onClick={onBack} className="text-muted hover:text-accent transition-colors">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <span className="text-primary font-semibold text-sm">Game Review</span>
      </div>
      <p className="text-xs text-muted">Paste your PGN (from Lichess/Chess.com → Share → Copy PGN).</p>
      <textarea
        value={pgn}
        onChange={e => setPgn(e.target.value)}
        placeholder={'1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5...\n\nor just describe what happened'}
        rows={5}
        className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs font-mono text-primary focus:outline-none focus:border-accent/50 placeholder:text-muted/40 resize-none"
      />
      <button
        onClick={() => pgn.trim() && onSubmit('postgame', pgn.trim())}
        disabled={!pgn.trim()}
        className="w-full py-2.5 bg-accent text-background text-sm font-semibold rounded-lg hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
      >
        Find My Blunder →
      </button>
    </div>
  );
}

function ConceptPanel({ onSubmit, onBack, lastConcept }) {
  const [selected, setSelected] = useState(lastConcept || '');
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 mb-1">
        <button onClick={onBack} className="text-muted hover:text-accent transition-colors">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <span className="text-primary font-semibold text-sm">Concept Lesson</span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {CONCEPTS.map(c => (
          <button
            key={c}
            onClick={() => setSelected(c)}
            className={`px-3 py-2 rounded-lg text-xs font-medium text-left transition-all ${
              selected === c
                ? 'bg-accent text-background border border-accent'
                : 'bg-elevated border border-border text-muted hover:border-accent/30 hover:text-accent'
            }`}
          >
            {c}
          </button>
        ))}
      </div>
      <button
        onClick={() => selected && onSubmit('concept', selected)}
        disabled={!selected}
        className="w-full py-2.5 bg-accent text-background text-sm font-semibold rounded-lg hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all"
      >
        Teach Me →
      </button>
    </div>
  );
}

// ── Main Tutor Page ───────────────────────────────────────────────────────────

export default function Tutor() {
  const [messages, setMessages]         = useState(loadHistory);
  const [input, setInput]               = useState('');
  const [isStreaming, setIsStreaming]    = useState(false);
  const [activeAction, setActiveAction] = useState(null); // null | 'analyze' | 'postgame' | 'concept'
  const [lastConcept, setLastConcept]   = useState('');

  const messagesEndRef = useRef(null);
  const abortRef       = useRef(null);
  const inputRef       = useRef(null);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Persist history (debounced)
  useEffect(() => {
    const t = setTimeout(() => saveHistory(messages), 300);
    return () => clearTimeout(t);
  }, [messages]);

  // Build Ollama message array with system prompt + history
  const buildOllamaMessages = useCallback((userContent) => {
    const history = messages
      .filter(m => !m.isStreaming && m.id !== 'welcome')
      .slice(-8)
      .map(m => ({ role: m.role, content: m.content }));
    return [
      { role: 'system', content: SYSTEM_PROMPT },
      ...history,
      { role: 'user', content: userContent },
    ];
  }, [messages]);

  // Core send function
  const sendMessage = useCallback(async (userContent) => {
    if (!userContent.trim() || isStreaming) return;

    // Abort any previous stream
    if (abortRef.current) abortRef.current.abort();
    abortRef.current = new AbortController();

    const userMsg = {
      id: genId(), role: 'user',
      content: userContent.trim(),
      timestamp: new Date().toISOString(),
    };
    const assistantId = genId();
    const assistantMsg = {
      id: assistantId, role: 'assistant',
      content: '', timestamp: new Date().toISOString(),
      isStreaming: true,
    };

    setMessages(prev => [...prev, userMsg, assistantMsg]);
    setInput('');
    setIsStreaming(true);
    setActiveAction(null);

    const ollamaMessages = buildOllamaMessages(userContent.trim());

    await streamChat({
      messages: ollamaMessages,
      signal: abortRef.current.signal,
      onToken: (token) => {
        setMessages(prev => prev.map(m =>
          m.id === assistantId ? { ...m, content: m.content + token } : m
        ));
      },
      onDone: () => {
        setMessages(prev => prev.map(m =>
          m.id === assistantId ? { ...m, isStreaming: false } : m
        ));
        setIsStreaming(false);
      },
      onError: () => {
        setMessages(prev => prev.map(m =>
          m.id === assistantId
            ? { ...m, content: "AI Tutor requires running locally. All other features work fully.", isStreaming: false, isOffline: true }
            : m
        ));
        setIsStreaming(false);
      },
    });
  }, [isStreaming, buildOllamaMessages]);

  // Quick action submissions
  const handleActionSubmit = useCallback((type, payload) => {
    switch (type) {
      case 'analyze':
        sendMessage(`Analyze this chess position for me. Be harsh about my mistakes and tell me what I should focus on.\n\nFEN: ${payload}`);
        break;
      case 'postgame':
        sendMessage(`Review this game and identify the single move that lost it. Be direct — no excuses.\n\nPGN:\n${payload}`);
        break;
      case 'concept':
        setLastConcept(payload);
        sendMessage(`Teach me about ${payload} in chess. I'm at 300 ELO. Use specific examples with algebraic notation.`);
        break;
      case 'quiz':
        sendMessage(
          lastConcept
            ? `Quiz me on ${lastConcept}. Generate 5 multiple choice questions. Format each as: Question, then A) B) C) D) options, then the correct answer on a new line.`
            : `Quiz me on basic chess tactics. Generate 5 multiple choice questions about patterns a 300 ELO player needs to know. Format each as: Question, then A) B) C) D) options, then the correct answer.`
        );
        break;
      case 'daily': {
        const weak = getWeakestTheme();
        const weakLabel = weak ? THEME_LABELS[weak] : null;
        sendMessage(
          weakLabel
            ? `My weakest tactic is ${weakLabel}. Create a focused 5-minute daily lesson targeting this. Include: a 2-sentence concept explanation, one concrete example position described in algebraic notation, and one specific drill I should do today.`
            : `Give me a daily 5-minute chess lesson focused on the most important skill for a 300 ELO player. Structure it as: concept, example, drill.`
        );
        break;
      }
    }
  }, [sendMessage, lastConcept]);

  const clearSession = () => {
    localStorage.removeItem('zchess_tutor_history');
    setMessages([WELCOME_MESSAGE]);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage(input);
    }
  };

  // Action button config
  const ACTION_BUTTONS = [
    {
      id: 'analyze',
      label: 'Analyze This Position',
      icon: '🔍',
      desc: 'Paste a FEN string',
      panel: true,
    },
    {
      id: 'postgame',
      label: 'Why Did I Lose?',
      icon: '💀',
      desc: 'Paste your PGN',
      panel: true,
    },
    {
      id: 'concept',
      label: 'Teach Me a Concept',
      icon: '📚',
      desc: 'Pick a topic',
      panel: true,
    },
    {
      id: 'quiz',
      label: 'Quiz Me',
      icon: '📝',
      desc: lastConcept ? `On ${lastConcept}` : 'On tactics',
      panel: false,
    },
    {
      id: 'daily',
      label: 'Daily Lesson',
      icon: '🎯',
      desc: (() => {
        const w = getWeakestTheme();
        return w ? `Target: ${THEME_LABELS[w]}` : 'Custom for you';
      })(),
      panel: false,
    },
  ];

  return (
    <div className="flex bg-background" style={{ height: 'calc(100vh - 56px)' }}>

      {/* ── Left: Chat (60%) ── */}
      <div className="flex flex-col" style={{ width: '60%', borderRight: '1px solid #1e1e1e' }}>

        {/* Chat header */}
        <div className="h-14 px-5 flex items-center justify-between border-b border-border flex-shrink-0">
          <div className="flex items-center gap-3">
            <CoachAvatar size={34} />
            <div>
              <span className="text-primary font-bold text-sm">Coach Magnus</span>
              <span className="text-muted text-xs ml-2">GM-level coaching</span>
            </div>
            <div className="flex items-center gap-1.5 ml-2">
              <span className="w-1.5 h-1.5 rounded-full bg-green-400" />
              <span className="text-xs text-green-400">Online</span>
            </div>
          </div>
          <button
            onClick={clearSession}
            className="text-xs text-muted hover:text-red-400 border border-border hover:border-red-500/20 px-3 py-1.5 rounded-lg transition-all"
          >
            Clear Session
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto py-5 space-y-5">
          {messages.map(m => <MessageBubble key={m.id} message={m} />)}
          {isStreaming && !messages.some(m => m.isStreaming) && <TypingIndicator />}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-4 border-t border-border flex-shrink-0">
          <div className="flex gap-3 items-end">
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask Coach Magnus anything... (Enter to send, Shift+Enter for new line)"
              rows={2}
              className="flex-1 bg-elevated border border-border rounded-xl px-4 py-3 text-sm text-primary placeholder:text-muted/50 focus:outline-none focus:border-accent/40 resize-none"
              style={{ lineHeight: '1.5' }}
            />
            <button
              onClick={() => sendMessage(input)}
              disabled={!input.trim() || isStreaming}
              className="px-5 py-3 bg-accent text-background font-bold text-sm rounded-xl hover:bg-accent/90 disabled:opacity-40 disabled:cursor-not-allowed transition-all flex-shrink-0"
            >
              {isStreaming ? (
                <span className="w-4 h-4 border-2 border-background/30 border-t-background rounded-full spin-loader inline-block" />
              ) : (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                </svg>
              )}
            </button>
          </div>
          <p className="text-xs text-muted mt-2 px-1">
            Powered by Ollama (llama3.2) — running locally on your machine
          </p>
        </div>
      </div>

      {/* ── Right: Quick Actions (40%) ── */}
      <div className="flex flex-col overflow-y-auto" style={{ width: '40%' }}>
        <div className="p-6 flex-1">

          {/* Panel header */}
          <div className="mb-6">
            <h3 className="text-primary font-bold text-base mb-0.5">Quick Actions</h3>
            <p className="text-muted text-xs">
              Pre-built prompts to get the most out of Coach Magnus
            </p>
          </div>

          {/* Active panel or button grid */}
          {activeAction === 'analyze' && (
            <AnalyzePanel
              onSubmit={handleActionSubmit}
              onBack={() => setActiveAction(null)}
            />
          )}
          {activeAction === 'postgame' && (
            <PostgamePanel
              onSubmit={handleActionSubmit}
              onBack={() => setActiveAction(null)}
            />
          )}
          {activeAction === 'concept' && (
            <ConceptPanel
              onSubmit={handleActionSubmit}
              onBack={() => setActiveAction(null)}
              lastConcept={lastConcept}
            />
          )}

          {!activeAction && (
            <div className="space-y-3">
              {ACTION_BUTTONS.map(btn => (
                <button
                  key={btn.id}
                  onClick={() => {
                    if (btn.panel) {
                      setActiveAction(btn.id);
                    } else {
                      handleActionSubmit(btn.id, null);
                    }
                  }}
                  disabled={isStreaming}
                  className="w-full text-left px-4 py-4 bg-elevated border border-border rounded-xl hover:border-accent/30 hover:bg-accent/5 disabled:opacity-40 disabled:cursor-not-allowed transition-all group"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-lg">{btn.icon}</span>
                      <div>
                        <div className="text-primary font-semibold text-sm group-hover:text-accent transition-colors">
                          {btn.label}
                        </div>
                        <div className="text-muted text-xs mt-0.5">{btn.desc}</div>
                      </div>
                    </div>
                    <svg
                      width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor"
                      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
                      className="text-muted group-hover:text-accent transition-colors flex-shrink-0"
                    >
                      <polyline points="9 18 15 12 9 6"/>
                    </svg>
                  </div>
                </button>
              ))}
            </div>
          )}

          {/* Context tip */}
          <div className="mt-6 bg-accent/5 border border-accent/15 rounded-xl p-4">
            <div className="text-xs text-accent font-semibold mb-1.5">How Coach Magnus works</div>
            <p className="text-xs text-muted leading-relaxed">
              Magnus remembers your last 10 messages. Ask follow-up questions, request elaboration, or drill deeper on any topic. He's direct, specific, and always ends with a drill.
            </p>
          </div>

          {/* History info */}
          <div className="mt-3 flex items-center justify-between text-xs text-muted">
            <span>{messages.filter(m => m.id !== 'welcome').length} messages in session</span>
            {lastConcept && (
              <span className="px-2 py-0.5 rounded-full bg-accent/10 text-accent border border-accent/20">
                Last topic: {lastConcept}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
