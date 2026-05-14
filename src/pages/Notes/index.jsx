import { useState, useEffect, useRef, useCallback } from 'react';
import { Chessboard } from 'react-chessboard';
import * as d3 from 'd3';

// ── Constants ─────────────────────────────────────────────────────────────────

const NOTE_TYPES = {
  video:    { label: 'Video Note',        emoji: '📺', border: 'border-blue-500/40',  bg: 'bg-blue-500/8',  text: 'text-blue-400',  dot: '#3b82f6' },
  analysis: { label: 'Position Analysis', emoji: '♟',  border: 'border-red-500/40',   bg: 'bg-red-500/8',   text: 'text-red-400',   dot: '#ef4444' },
  concept:  { label: 'Concept',           emoji: '💡', border: 'border-accent/40',     bg: 'bg-accent/8',    text: 'text-accent',    dot: '#00d4ff' },
  opening:  { label: 'Opening',           emoji: '📖', border: 'border-green-500/40', bg: 'bg-green-500/8', text: 'text-green-400', dot: '#22c55e' },
};

const TOPIC_OPTIONS = [
  'Tactics', 'Endgame', 'Opening', 'Middlegame', 'Strategy',
  'Calculation', 'Pattern', 'Mistake Review', 'Video Note', 'Other',
];

// ── Helpers ───────────────────────────────────────────────────────────────────

function genId() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function loadNotes() {
  try { return JSON.parse(localStorage.getItem('zchess_notes') || '[]'); }
  catch { return []; }
}

function persistNotes(notes) {
  localStorage.setItem('zchess_notes', JSON.stringify(notes));
}

function exportNotes(notes) {
  const lines = notes.map(n => {
    const div = document.createElement('div');
    div.innerHTML = n.content || '';
    const text = div.innerText;
    const date = new Date(n.createdAt).toLocaleDateString();
    return `=== ${n.title || 'Untitled'} [${NOTE_TYPES[n.type]?.label || n.type}] — ${date} ===\n${text}\n`;
  });
  const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = 'zchess_notes.txt'; a.click();
  URL.revokeObjectURL(url);
}

function extractBoldTerms(notes) {
  const parser = new DOMParser();
  const map = new Map(); // term → Set<noteId>
  notes.forEach(note => {
    const doc = parser.parseFromString(note.content || '', 'text/html');
    doc.querySelectorAll('b, strong').forEach(el => {
      const term = el.textContent.trim();
      if (term.length >= 2 && term.length <= 40) {
        if (!map.has(term)) map.set(term, new Set());
        map.get(term).add(note.id);
      }
    });
  });
  return map;
}

async function callOllama(prompt) {
  const res = await fetch('http://localhost:11434/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ model: 'llama3.2', prompt, stream: false }),
  });
  const data = await res.json();
  return data.response || '';
}

// ── NoteListItem ──────────────────────────────────────────────────────────────

function NoteListItem({ note, selected, onClick }) {
  const t = NOTE_TYPES[note.type] || NOTE_TYPES.concept;
  const date = new Date(note.updatedAt || note.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  return (
    <button
      onClick={onClick}
      className={`w-full text-left px-4 py-3 border-l-2 transition-all duration-150 ${
        selected ? 'bg-elevated border-accent' : 'border-transparent hover:bg-elevated/50 hover:border-accent/30'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <span className="text-base flex-shrink-0 mt-0.5">{t.emoji}</span>
        <div className="min-w-0 flex-1">
          <p className={`text-sm font-medium truncate ${selected ? 'text-primary' : 'text-primary/80'}`}>
            {note.title || 'Untitled note'}
          </p>
          <div className="flex items-center gap-1.5 mt-0.5">
            <span className={`text-xs ${t.text}`}>{t.label}</span>
            {note.topic && <span className="text-muted text-xs">· {note.topic}</span>}
            <span className="text-muted text-xs ml-auto">{date}</span>
          </div>
        </div>
      </div>
    </button>
  );
}

// ── Board Snapshot Modal ──────────────────────────────────────────────────────

function BoardSnapshotModal({ initialFen, onAttach, onClose }) {
  const START_FEN = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const [fen, setFen] = useState(initialFen || START_FEN);
  const [fenInput, setFenInput] = useState(initialFen || START_FEN);
  const [fenError, setFenError] = useState('');

  const applyFen = () => {
    const trimmed = fenInput.trim();
    if (!trimmed.includes('/')) { setFenError('Invalid FEN — paste a valid FEN string'); return; }
    setFen(trimmed);
    setFenError('');
  };

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-surface border border-border rounded-2xl w-full max-w-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-primary font-semibold">Board Snapshot</h3>
          <button onClick={onClose} className="text-muted hover:text-primary transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>

        <div className="mb-4">
          <Chessboard
            position={fen}
            isDraggablePiece={() => false}
            customBoardStyle={{ borderRadius: '6px' }}
            customDarkSquareStyle={{ backgroundColor: '#1a1a2e' }}
            customLightSquareStyle={{ backgroundColor: '#2a2a4a' }}
          />
        </div>

        <div className="mb-4">
          <label className="text-xs text-muted mb-1.5 block">Paste FEN string</label>
          <div className="flex gap-2">
            <input
              value={fenInput}
              onChange={e => setFenInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && applyFen()}
              placeholder="e.g. rnbqkbnr/pp..."
              className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-xs font-mono text-primary focus:outline-none focus:border-accent/50"
            />
            <button onClick={applyFen} className="px-3 py-2 bg-elevated border border-border rounded-lg text-xs text-muted hover:text-accent hover:border-accent/30 transition-all">
              Apply
            </button>
          </div>
          {fenError && <p className="text-red-400 text-xs mt-1">{fenError}</p>}
          <button onClick={() => { setFenInput(START_FEN); setFen(START_FEN); }} className="text-xs text-muted hover:text-accent transition-colors mt-1">
            Reset to start
          </button>
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-2.5 border border-border rounded-lg text-sm text-muted hover:text-primary transition-all">
            Cancel
          </button>
          <button onClick={() => onAttach(fen)} className="flex-1 py-2.5 bg-accent text-background rounded-lg text-sm font-semibold hover:bg-accent/90 transition-all">
            Attach to Note
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Kotov Analysis Modal ──────────────────────────────────────────────────────

function KotovModal({ boardFen, onSave, onClose }) {
  const [fields, setFields] = useState({ imbalances: '', threats: '', candidates: '', chosenMove: '', chosenReason: '', missed: '', ollamaEval: '' });
  const [loadingEval, setLoadingEval] = useState(false);

  const set = (key, val) => setFields(f => ({ ...f, [key]: val }));

  const fetchEval = async () => {
    setLoadingEval(true);
    try {
      const prompt = `You are a chess coach. Give a 2-3 sentence evaluation.${boardFen ? ` FEN: ${boardFen}.` : ''} Candidates considered: ${fields.candidates || 'not specified'}. Move chosen: ${fields.chosenMove || 'not specified'}. Be concise and educational.`;
      set('ollamaEval', (await callOllama(prompt)).trim());
    } catch {
      set('ollamaEval', 'AI features require Ollama running locally. All other features work fully.');
    } finally {
      setLoadingEval(false);
    }
  };

  const handleSave = () => {
    const date = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    const content = [
      `<p><strong>📍 POSITION ANALYSIS — ${date}</strong></p>`,
      `<p><strong>Imbalances I see:</strong> ${fields.imbalances || '—'}</p>`,
      `<p><strong>Threats I must address:</strong> ${fields.threats || '—'}</p>`,
      `<p><strong>My candidate moves:</strong> ${fields.candidates || '—'}</p>`,
      `<p><strong>Move I chose:</strong> <b>${fields.chosenMove || '—'}</b> <em>because</em> ${fields.chosenReason || '—'}</p>`,
      `<p><strong>What I actually missed:</strong> ${fields.missed || '—'}</p>`,
      `<p><strong>Ollama's evaluation:</strong> ${fields.ollamaEval || '—'}</p>`,
    ].join('');
    onSave({ content, boardFen });
  };

  const ia = "w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-primary focus:outline-none focus:border-accent/50 placeholder:text-muted/40 resize-none";

  return (
    <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4">
      <div className="bg-surface border border-red-500/20 rounded-2xl w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-1">
          <h3 className="text-primary font-semibold">Kotov Analysis</h3>
          <button onClick={onClose} className="text-muted hover:text-primary transition-colors">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>
        </div>
        <p className="text-muted text-xs mb-5">Based on Kotov's "Think Like a Grandmaster" — structured position analysis</p>

        <div className="space-y-3">
          {[
            { key: 'imbalances', label: 'Imbalances I see', rows: 2, ph: 'e.g. I have the bishop pair, opponent has doubled pawns on c-file...' },
            { key: 'threats',    label: 'Threats I must address', rows: 2, ph: 'e.g. Opponent threatens Rxf7+ followed by Ng5+...' },
            { key: 'candidates', label: 'My candidate moves', rows: 2, ph: 'e.g. 1. Nd5  2. Rxe4  3. f4 — list every move you considered' },
          ].map(({ key, label, rows, ph }) => (
            <div key={key}>
              <label className="text-xs text-muted mb-1 block">{label}</label>
              <textarea rows={rows} value={fields[key]} onChange={e => set(key, e.target.value)} placeholder={ph} className={ia} />
            </div>
          ))}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-muted mb-1 block">Move I chose</label>
              <input value={fields.chosenMove} onChange={e => set('chosenMove', e.target.value)} placeholder="e.g. Nd5" className={ia} />
            </div>
            <div>
              <label className="text-xs text-muted mb-1 block">Because...</label>
              <input value={fields.chosenReason} onChange={e => set('chosenReason', e.target.value)} placeholder="e.g. it forks both rooks" className={ia} />
            </div>
          </div>

          <div>
            <label className="text-xs text-muted mb-1 block">What I actually missed</label>
            <textarea rows={2} value={fields.missed} onChange={e => set('missed', e.target.value)} placeholder="e.g. After Nd5, Black has Bxd5 winning tempo..." className={ia} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs text-muted">Ollama's evaluation</label>
              <button onClick={fetchEval} disabled={loadingEval} className="text-xs text-accent hover:text-accent/80 disabled:opacity-50 transition-colors flex items-center gap-1">
                {loadingEval
                  ? <><span className="w-3 h-3 border border-accent/40 border-t-accent rounded-full spin-loader inline-block" /> Thinking...</>
                  : '⚡ Ask Ollama'}
              </button>
            </div>
            <textarea rows={3} value={fields.ollamaEval} onChange={e => set('ollamaEval', e.target.value)} placeholder="Click 'Ask Ollama' to auto-fill, or type manually..." className={`${ia} text-accent/80`} />
          </div>
        </div>

        <div className="flex gap-3 mt-5">
          <button onClick={onClose} className="flex-1 py-2.5 border border-border rounded-lg text-sm text-muted hover:text-primary transition-all">
            Cancel
          </button>
          <button onClick={handleSave} className="flex-1 py-2.5 bg-red-500/10 border border-red-500/30 text-red-400 rounded-lg text-sm font-semibold hover:bg-red-500/20 transition-all">
            Save Analysis
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Concept Map ───────────────────────────────────────────────────────────────

function ConceptMap({ notes, onNodeClick }) {
  const svgRef = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;

    const conceptMap = extractBoldTerms(notes);
    if (conceptMap.size === 0) return;

    const width = containerRef.current.clientWidth || 600;
    const height = containerRef.current.clientHeight || 480;

    const nodes = [...conceptMap.entries()].map(([text, noteIds]) => ({
      id: text, text, noteIds: [...noteIds], count: noteIds.size,
    }));

    // Co-occurrence links (concepts sharing a note)
    const noteToTerms = new Map();
    [...conceptMap.entries()].forEach(([text, noteIds]) => {
      noteIds.forEach(nid => {
        if (!noteToTerms.has(nid)) noteToTerms.set(nid, []);
        noteToTerms.get(nid).push(text);
      });
    });
    const links = [];
    const seen = new Set();
    noteToTerms.forEach(terms => {
      for (let i = 0; i < terms.length; i++) {
        for (let j = i + 1; j < terms.length; j++) {
          const key = [terms[i], terms[j]].sort().join('||');
          if (!seen.has(key)) { seen.add(key); links.push({ source: terms[i], target: terms[j] }); }
        }
      }
    });

    const svgEl = d3.select(svgRef.current);
    svgEl.selectAll('*').remove();
    svgEl.attr('width', width).attr('height', height);

    const g = svgEl.append('g');
    svgEl.call(d3.zoom().scaleExtent([0.2, 4]).on('zoom', e => g.attr('transform', e.transform)));

    const simulation = d3.forceSimulation(nodes)
      .force('link', d3.forceLink(links).id(d => d.id).distance(100).strength(0.25))
      .force('charge', d3.forceManyBody().strength(-280))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide(48));

    const link = g.append('g')
      .selectAll('line').data(links).join('line')
      .attr('stroke', '#1e1e1e').attr('stroke-width', 1.5);

    const nodeG = g.append('g')
      .selectAll('g').data(nodes).join('g')
      .style('cursor', 'pointer')
      .on('click', (_, d) => onNodeClick(d))
      .call(
        d3.drag()
          .on('start', (e, d) => { if (!e.active) simulation.alphaTarget(0.3).restart(); d.fx = d.x; d.fy = d.y; })
          .on('drag',  (e, d) => { d.fx = e.x; d.fy = e.y; })
          .on('end',   (e, d) => { if (!e.active) simulation.alphaTarget(0); d.fx = null; d.fy = null; })
      );

    nodeG.append('circle')
      .attr('r', d => 14 + d.count * 4)
      .attr('fill', '#00d4ff12')
      .attr('stroke', '#00d4ff')
      .attr('stroke-width', 1.5)
      .on('mouseover', function() { d3.select(this).attr('fill', '#00d4ff22').attr('stroke-width', 2.5); })
      .on('mouseout',  function() { d3.select(this).attr('fill', '#00d4ff12').attr('stroke-width', 1.5); });

    nodeG.append('text')
      .text(d => d.text.length > 15 ? d.text.slice(0, 14) + '…' : d.text)
      .attr('text-anchor', 'middle').attr('dy', '0.35em')
      .attr('fill', '#00d4ff').attr('font-size', '11px').attr('font-family', 'Inter, sans-serif')
      .style('pointer-events', 'none').style('user-select', 'none');

    nodeG.filter(d => d.count > 1).append('text')
      .text(d => `×${d.count}`)
      .attr('text-anchor', 'middle').attr('dy', d => 20 + d.count * 4)
      .attr('fill', '#00d4ff55').attr('font-size', '9px').attr('font-family', 'Inter, sans-serif')
      .style('pointer-events', 'none');

    simulation.on('tick', () => {
      link
        .attr('x1', d => d.source.x).attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x).attr('y2', d => d.target.y);
      nodeG.attr('transform', d => `translate(${d.x},${d.y})`);
    });

    return () => simulation.stop();
  }, [notes]);

  const conceptMap = extractBoldTerms(notes);

  if (conceptMap.size === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center text-center p-8">
        <div className="w-16 h-16 rounded-2xl bg-accent/5 border border-accent/10 flex items-center justify-center mb-4">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#00d4ff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3"/><circle cx="3" cy="6" r="2"/><circle cx="21" cy="6" r="2"/>
            <circle cx="3" cy="18" r="2"/><circle cx="21" cy="18" r="2"/>
            <line x1="5" y1="6.5" x2="10" y2="11"/><line x1="19" y1="6.5" x2="14" y2="11"/>
            <line x1="5" y1="17.5" x2="10" y2="13"/><line x1="19" y1="17.5" x2="14" y2="13"/>
          </svg>
        </div>
        <p className="text-primary font-medium mb-2">No concepts mapped yet</p>
        <p className="text-muted text-sm max-w-xs">
          Use the <span className="text-accent font-semibold">B (Bold)</span> button in the editor on key terms like <em>fork</em>, <em>pin</em>, <em>fianchetto</em>. Each bolded term becomes a node.
        </p>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="h-full relative">
      <div className="absolute top-3 right-3 z-10 text-xs text-muted bg-elevated border border-border rounded-lg px-3 py-1.5 pointer-events-none">
        {conceptMap.size} concepts · drag · scroll to zoom · click to filter
      </div>
      <svg ref={svgRef} className="w-full h-full" />
    </div>
  );
}

// ── Toolbar ───────────────────────────────────────────────────────────────────

function Toolbar({ onFormat, isRecording, onToggleRecording, onOpenBoard, onOpenKotov }) {
  const btn = "w-7 h-7 rounded flex items-center justify-center transition-all duration-100";
  return (
    <div className="px-5 pb-3 flex items-center gap-2 flex-wrap flex-shrink-0">
      {/* Format group */}
      <div className="flex items-center gap-0.5 bg-elevated border border-border rounded-lg p-1">
        <button onClick={() => onFormat('bold')} title="Bold — move notation" className={`${btn} text-sm font-bold text-primary hover:bg-accent/10 hover:text-accent`}>B</button>
        <button onClick={() => onFormat('underline')} title="Underline — definitions" className={`${btn} text-sm underline text-primary hover:bg-accent/10 hover:text-accent`}>U</button>
        <div className="w-px h-4 bg-border mx-0.5" />
        <button onClick={() => onFormat('hiliteColor', '#854d0e')} title="Yellow — key concepts" className={`${btn} hover:scale-110`}>
          <span className="w-4 h-4 rounded-sm bg-amber-600 border border-amber-500/30" />
        </button>
        <button onClick={() => onFormat('hiliteColor', '#1e3a8a')} title="Blue — tactic names" className={`${btn} hover:scale-110`}>
          <span className="w-4 h-4 rounded-sm bg-blue-700 border border-blue-500/30" />
        </button>
        <button onClick={() => onFormat('hiliteColor', '#7f1d1d')} title="Red — mistakes / warnings" className={`${btn} hover:scale-110`}>
          <span className="w-4 h-4 rounded-sm bg-red-900 border border-red-500/30" />
        </button>
        <button onClick={() => onFormat('removeFormat')} title="Clear formatting" className={`${btn} text-xs text-muted hover:text-primary`}>✕</button>
      </div>

      {/* Action group */}
      <div className="flex items-center gap-0.5 bg-elevated border border-border rounded-lg p-1">
        <button
          onClick={onToggleRecording}
          title={isRecording ? 'Stop recording' : 'Voice dictation'}
          className={`${btn} ${isRecording ? 'bg-red-500/15 text-red-400' : 'text-muted hover:bg-accent/10 hover:text-accent'}`}
        >
          {isRecording
            ? <span className="w-2.5 h-2.5 rounded-sm bg-red-400" />
            : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/>
                <path d="M19 10v2a7 7 0 0 1-14 0v-2"/>
                <line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
              </svg>}
        </button>
        <button onClick={onOpenBoard} title="Attach board position" className={`${btn} text-muted hover:bg-accent/10 hover:text-accent`}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="3" width="18" height="18" rx="2"/>
            <path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>
          </svg>
        </button>
      </div>

      <button
        onClick={onOpenKotov}
        className="text-xs px-3 py-1.5 rounded-lg border border-red-500/20 text-red-400 hover:bg-red-500/8 transition-all flex items-center gap-1.5"
      >
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
        </svg>
        Analyze Position
      </button>
    </div>
  );
}

// ── Note Editor ───────────────────────────────────────────────────────────────

function NoteEditor({ note, onUpdate, onDelete, allNotes }) {
  const editorRef   = useRef(null);
  const saveTimerRef = useRef(null);
  const speechRef   = useRef(null);
  const [activeTab, setActiveTab]     = useState('editor');
  const [isRecording, setIsRecording] = useState(false);
  const [voiceStatus, setVoiceStatus] = useState('');
  const [showBoardModal, setShowBoardModal]   = useState(false);
  const [showKotovModal, setShowKotovModal]   = useState(false);
  const [conceptFilter, setConceptFilter]     = useState(null);

  // Set editor HTML when note changes
  useEffect(() => {
    if (editorRef.current) editorRef.current.innerHTML = note.content || '';
  }, [note.id]);

  // Flush save on unmount
  useEffect(() => () => {
    clearTimeout(saveTimerRef.current);
    if (editorRef.current) onUpdate({ content: editorRef.current.innerHTML });
  }, []); // eslint-disable-line

  const debounceSave = useCallback(() => {
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => {
      if (editorRef.current) onUpdate({ content: editorRef.current.innerHTML });
    }, 300);
  }, [onUpdate]);

  const format = useCallback((cmd, value) => {
    editorRef.current?.focus();
    document.execCommand(cmd, false, value || null);
    debounceSave();
  }, [debounceSave]);

  const handlePaste = (e) => {
    e.preventDefault();
    document.execCommand('insertText', false, e.clipboardData.getData('text/plain'));
  };

  // Voice dictation
  const toggleRecording = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { alert('Voice dictation requires Chrome or Edge.'); return; }

    if (isRecording) { speechRef.current?.stop(); setIsRecording(false); return; }

    const rec = new SR();
    rec.continuous = true; rec.interimResults = true; rec.lang = 'en-US';
    speechRef.current = rec;

    let finalText = '';
    rec.onresult = (e) => {
      let interim = '';
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript;
        else interim += e.results[i][0].transcript;
      }
      setVoiceStatus(`"${(finalText + interim).slice(-80)}"`);
    };

    rec.onend = async () => {
      setIsRecording(false);
      if (!finalText.trim()) { setVoiceStatus(''); return; }

      setVoiceStatus('Formatting with Ollama...');
      try {
        const prompt = `You are a chess learning assistant. Format this voice transcript into a clean chess note. Use <b>bold</b> for key chess terms and moves. Return only clean HTML (no markdown, no code blocks, no outer tags).\n\nTranscript: "${finalText}"`;
        const formatted = await callOllama(prompt);
        if (editorRef.current) {
          const range = document.createRange();
          range.selectNodeContents(editorRef.current);
          range.collapse(false);
          const sel = window.getSelection();
          sel.removeAllRanges(); sel.addRange(range);
          document.execCommand('insertHTML', false, '<br>' + formatted);
          debounceSave();
        }
        setVoiceStatus('');
      } catch {
        if (editorRef.current) { document.execCommand('insertText', false, '\n' + finalText); debounceSave(); }
        setVoiceStatus('Ollama offline — added as plain text');
        setTimeout(() => setVoiceStatus(''), 3000);
      }
    };

    rec.start(); setIsRecording(true); setVoiceStatus('Listening...');
  };

  const handleAttachBoard = (fen) => { onUpdate({ boardFen: fen }); setShowBoardModal(false); };

  const handleKotovSave = ({ content, boardFen }) => {
    const current = editorRef.current?.innerHTML || '';
    const merged = current + (current ? '<br><br>' : '') + content;
    if (editorRef.current) editorRef.current.innerHTML = merged;
    onUpdate({ content: merged, type: 'analysis', boardFen: boardFen || note.boardFen });
    setShowKotovModal(false);
  };

  const conceptFilteredNotes = conceptFilter
    ? allNotes.filter(n => {
        const div = document.createElement('div');
        div.innerHTML = n.content || '';
        return [...div.querySelectorAll('b, strong')].some(el => el.textContent.trim() === conceptFilter);
      })
    : [];

  const t = NOTE_TYPES[note.type] || NOTE_TYPES.concept;

  return (
    <div className="h-full flex flex-col overflow-hidden">

      {/* Tab bar */}
      <div className="flex items-center gap-1 px-5 pt-4 border-b border-border flex-shrink-0">
        {[{ id: 'editor', label: 'Editor' }, { id: 'map', label: 'Concept Map' }].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-all ${
              activeTab === tab.id ? 'text-accent border-accent' : 'text-muted border-transparent hover:text-primary'
            }`}
          >
            {tab.label}
          </button>
        ))}
        <div className="ml-auto mb-1">
          <button
            onClick={() => onDelete(note.id)}
            className="text-xs px-3 py-1.5 rounded-lg border border-border text-muted hover:text-red-400 hover:border-red-500/20 transition-all"
          >
            Delete
          </button>
        </div>
      </div>

      {/* Concept Map */}
      {activeTab === 'map' && (
        <div className="flex-1 overflow-hidden relative">
          <ConceptMap notes={allNotes} onNodeClick={d => setConceptFilter(d.text)} />
          {conceptFilter && (
            <div className="absolute bottom-0 left-0 right-0 bg-background border-t border-border p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-accent font-medium text-sm">Concept: <strong>{conceptFilter}</strong></span>
                <button onClick={() => setConceptFilter(null)} className="text-muted hover:text-primary text-xs transition-colors">Clear ✕</button>
              </div>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {conceptFilteredNotes.length === 0
                  ? <p className="text-muted text-xs">No notes contain this concept.</p>
                  : conceptFilteredNotes.map(n => {
                      const nt = NOTE_TYPES[n.type] || NOTE_TYPES.concept;
                      return (
                        <span key={n.id} className={`flex-shrink-0 text-xs px-3 py-1.5 rounded-lg border ${nt.border} ${nt.bg} ${nt.text}`}>
                          {nt.emoji} {n.title || 'Untitled'}
                        </span>
                      );
                    })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Editor */}
      {activeTab === 'editor' && (
        <div className="flex-1 overflow-y-auto flex flex-col">

          {/* Title + meta */}
          <div className="px-6 pt-5 pb-3 flex-shrink-0">
            <input
              value={note.title}
              onChange={e => onUpdate({ title: e.target.value })}
              placeholder="Note title..."
              className="w-full bg-transparent text-primary font-bold text-2xl placeholder:text-border/60 focus:outline-none"
            />
            <div className="flex items-center gap-2 mt-3 flex-wrap">
              <span className={`text-xs px-2.5 py-1 rounded-full border ${t.border} ${t.bg} ${t.text}`}>{t.emoji} {t.label}</span>
              <select value={note.type} onChange={e => onUpdate({ type: e.target.value })} className="text-xs bg-elevated border border-border rounded-lg px-2 py-1 text-muted focus:outline-none focus:border-accent/40">
                {Object.entries(NOTE_TYPES).map(([val, meta]) => <option key={val} value={val}>{meta.label}</option>)}
              </select>
              <select value={note.topic || ''} onChange={e => onUpdate({ topic: e.target.value })} className="text-xs bg-elevated border border-border rounded-lg px-2 py-1 text-muted focus:outline-none focus:border-accent/40">
                <option value="">Topic...</option>
                {TOPIC_OPTIONS.map(tp => <option key={tp} value={tp}>{tp}</option>)}
              </select>
              <span className="text-xs text-muted ml-auto">
                {new Date(note.updatedAt || note.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </span>
            </div>
          </div>

          {/* Toolbar */}
          <Toolbar
            onFormat={format}
            isRecording={isRecording}
            onToggleRecording={toggleRecording}
            onOpenBoard={() => setShowBoardModal(true)}
            onOpenKotov={() => setShowKotovModal(true)}
          />

          {/* Voice status */}
          {(isRecording || voiceStatus) && (
            <div className={`mx-5 mb-3 px-4 py-2.5 rounded-xl border text-sm flex items-center gap-2.5 flex-shrink-0 ${
              isRecording ? 'bg-red-500/5 border-red-500/20 text-red-400' : 'bg-accent/5 border-accent/15 text-accent'
            }`}>
              {isRecording && <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse flex-shrink-0" />}
              <span className="truncate text-xs">{voiceStatus}</span>
              {isRecording && <button onClick={toggleRecording} className="ml-auto text-xs opacity-70 hover:opacity-100 flex-shrink-0">Stop</button>}
            </div>
          )}

          <div className="mx-5 border-t border-border mb-1 flex-shrink-0" />

          {/* ContentEditable editor */}
          <div
            ref={editorRef}
            contentEditable
            suppressContentEditableWarning
            onInput={debounceSave}
            onPaste={handlePaste}
            data-placeholder="Start writing... Use Bold for move notation (Nf3, e4), Underline for definitions, and color highlights for key concepts."
            className="flex-1 px-6 py-3 pb-8 text-primary text-sm leading-7 focus:outline-none min-h-[280px]"
            style={{ fontFamily: 'Inter, sans-serif', wordBreak: 'break-word' }}
          />

          {/* Board snapshot */}
          {note.boardFen && (
            <div className="mx-5 mb-5 p-4 bg-elevated border border-border rounded-xl flex-shrink-0">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs text-muted font-medium">Board snapshot</span>
                <button onClick={() => onUpdate({ boardFen: null })} className="text-xs text-muted hover:text-red-400 transition-colors">Remove</button>
              </div>
              <div className="flex items-start gap-4 flex-wrap">
                <div className="w-[180px] flex-shrink-0">
                  <Chessboard
                    position={note.boardFen}
                    isDraggablePiece={() => false}
                    customBoardStyle={{ borderRadius: '4px' }}
                    customDarkSquareStyle={{ backgroundColor: '#1a1a2e' }}
                    customLightSquareStyle={{ backgroundColor: '#2a2a4a' }}
                  />
                </div>
                <p className="text-xs text-muted/50 font-mono mt-1 break-all max-w-xs">{note.boardFen}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {showBoardModal && <BoardSnapshotModal initialFen={note.boardFen} onAttach={handleAttachBoard} onClose={() => setShowBoardModal(false)} />}
      {showKotovModal && <KotovModal boardFen={note.boardFen} onSave={handleKotovSave} onClose={() => setShowKotovModal(false)} />}
    </div>
  );
}

// ── Main Notes Page ───────────────────────────────────────────────────────────

export default function Notes() {
  const [notes, setNotes]       = useState(loadNotes);
  const [selectedId, setSelectedId] = useState(null);
  const [search, setSearch]     = useState('');

  useEffect(() => { persistNotes(notes); }, [notes]);

  const createNote = () => {
    const note = {
      id: genId(), title: '', content: '', type: 'concept', topic: '',
      boardFen: null, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(),
    };
    setNotes(prev => [note, ...prev]);
    setSelectedId(note.id);
  };

  const updateNote = useCallback((updates) => {
    setNotes(prev => prev.map(n =>
      n.id === selectedId ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n
    ));
  }, [selectedId]);

  const deleteNote = useCallback((id) => {
    setNotes(prev => {
      const updated = prev.filter(n => n.id !== id);
      setSelectedId(sid => sid === id ? (updated[0]?.id || null) : sid);
      return updated;
    });
  }, []);

  const selectedNote = notes.find(n => n.id === selectedId) || null;

  const filtered = notes.filter(n => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (n.title || '').toLowerCase().includes(q)
      || (n.topic || '').toLowerCase().includes(q)
      || (NOTE_TYPES[n.type]?.label || '').toLowerCase().includes(q);
  });

  return (
    <div className="flex bg-background overflow-hidden" style={{ height: 'calc(100vh - 56px)' }}>

      {/* ── Left panel ── */}
      <div className="w-[280px] flex-shrink-0 border-r border-border flex flex-col">

        <div className="p-4 border-b border-border space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-primary font-semibold text-sm">My Notes</h2>
            <button onClick={() => exportNotes(notes)} title="Export all as .txt" className="w-7 h-7 rounded-lg border border-border text-muted hover:text-accent hover:border-accent/30 flex items-center justify-center transition-all">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
            </button>
          </div>

          <div className="relative">
            <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search notes..." className="w-full bg-elevated border border-border rounded-lg pl-7 pr-3 py-2 text-sm text-primary placeholder:text-muted/50 focus:outline-none focus:border-accent/40" />
          </div>

          <button onClick={createNote} className="w-full py-2 bg-accent text-background text-sm font-semibold rounded-lg hover:bg-accent/90 transition-all flex items-center justify-center gap-1.5">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            New Note
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filtered.length === 0
            ? <div className="p-6 text-center"><p className="text-muted text-sm">{search ? 'No notes match your search.' : 'No notes yet — create one!'}</p></div>
            : filtered.map(note => (
                <NoteListItem key={note.id} note={note} selected={note.id === selectedId} onClick={() => setSelectedId(note.id)} />
              ))}
        </div>

        <div className="p-3 border-t border-border">
          <div className="flex items-center justify-between text-xs text-muted">
            <span>{notes.length} note{notes.length !== 1 ? 's' : ''}</span>
            <div className="flex items-center gap-2">
              {Object.entries(NOTE_TYPES).map(([key, meta]) => {
                const count = notes.filter(n => n.type === key).length;
                if (!count) return null;
                return <span key={key} className={`flex items-center gap-0.5 ${meta.text}`}><span>{meta.emoji}</span><span>{count}</span></span>;
              })}
            </div>
          </div>
        </div>
      </div>

      {/* ── Right panel ── */}
      <div className="flex-1 overflow-hidden">
        {selectedNote ? (
          <NoteEditor
            key={selectedNote.id}
            note={selectedNote}
            onUpdate={updateNote}
            onDelete={deleteNote}
            allNotes={notes}
          />
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-8">
            <div className="w-20 h-20 rounded-2xl bg-accent/5 border border-accent/10 flex items-center justify-center mb-5">
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#00d4ff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>
                <polyline points="10 9 9 9 8 9"/>
              </svg>
            </div>
            <h3 className="text-primary font-semibold text-lg mb-2">Your learning companion</h3>
            <p className="text-muted text-sm max-w-sm leading-relaxed mb-6">
              Take notes while watching videos or analyzing positions. Dictate with your voice, attach board snapshots, and map your concepts.
            </p>
            <button onClick={createNote} className="px-6 py-3 bg-accent text-background font-semibold rounded-xl hover:bg-accent/90 transition-all">
              Create your first note
            </button>

            <div className="mt-8 grid grid-cols-3 gap-3 max-w-md">
              {[
                { icon: '🎤', title: 'Voice dictation', desc: 'Speak your notes, Ollama formats them automatically' },
                { icon: '🕸', title: 'Concept map', desc: 'Bold terms become a D3.js knowledge graph' },
                { icon: '♟', title: 'Kotov analysis', desc: 'Think Like a Grandmaster structured form' },
              ].map(f => (
                <div key={f.title} className="bg-elevated border border-border rounded-xl p-3 text-left">
                  <div className="text-base mb-1">{f.icon}</div>
                  <div className="text-primary font-medium text-xs mb-0.5">{f.title}</div>
                  <div className="text-muted text-xs">{f.desc}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
