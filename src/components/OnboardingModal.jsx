import { useState, useEffect, useRef } from 'react';
import { useStore } from '../store/useStore';

/* ─── Data ──────────────────────────────────────────────────── */
const ELO_PRESETS = [
  { label: "I'm brand new", value: 300 },
  { label: 'Under 400',     value: 350 },
  { label: '400–800',       value: 600 },
  { label: '800–1200',      value: 1000 },
  { label: '1200+',         value: 1300 },
];

const GOALS = [
  {
    id: 'tactical', label: 'Tactical Sharpness', desc: 'Combinations, puzzles & calculation',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/></svg>,
  },
  {
    id: 'positional', label: 'Positional Play', desc: 'Structure, space & long-term plans',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  },
  {
    id: 'openings', label: 'Opening Mastery', desc: 'Build a sharp, consistent repertoire',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>,
  },
  {
    id: 'allaround', label: 'All-Around Growth', desc: 'Balanced, complete chess improvement',
    icon: <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
  },
];

const LEARNING_STYLES = [
  { id: 'video',    emoji: '🎥', label: 'Video Learner', desc: 'I learn best by watching someone explain and demonstrate.' },
  { id: 'reading',  emoji: '📖', label: 'Reader',        desc: 'I prefer reading explanations, guides, and written breakdowns.' },
  { id: 'tactical', emoji: '🧩', label: 'Puzzle Solver', desc: 'I learn by doing — give me positions and let me figure it out.' },
  { id: 'mixed',    emoji: '🔀', label: 'Mixed',         desc: 'I like a combination of everything.' },
];

const QUIZ = [
  { q: 'Do you prefer attacking or solid defensive play?',        opts: ['Attacking chess', 'Solid defense', 'Flexible — both'] },
  { q: 'Quick combinations or long strategic plans?',             opts: ['Sharp tactics', 'Strategic maneuvering', 'Either works'] },
  { q: 'Do you study chess outside of playing?',                  opts: ['Yes, regularly', 'Sometimes', 'Rarely / Never'] },
  { q: 'Have you ever memorized an opening sequence?',            opts: ['Several openings', 'One or two', 'Not really'] },
  { q: 'How do you feel after losing a game?',                    opts: ['I analyze the loss', 'I get frustrated', 'I move on fast'] },
];

const PHASES = [
  { n: 1, title: 'Foundations',         range: '300 → 500 ELO', weeks: 'Weeks 1–4',   items: ['Basic tactical patterns', 'Piece development', 'Simple endgames'] },
  { n: 2, title: 'Pattern Recognition', range: '500 → 700 ELO', weeks: 'Weeks 5–8',   items: ['Tactical motifs library', 'Opening principles', 'Pawn structure basics'] },
  { n: 3, title: 'Thinking System',     range: '700 → 1000 ELO', weeks: 'Weeks 9–12', items: ['Candidate moves method', 'Strategic planning', 'Clock management'] },
];

/* ─── Helpers ───────────────────────────────────────────────── */
function useAnimatedStep(step) {
  const [display, setDisplay] = useState(step);
  const [cls, setCls]         = useState('step-slide-fwd');
  const prev = useRef(step);

  useEffect(() => {
    if (step === prev.current) return;
    const forward = step > prev.current;
    setCls(forward ? 'step-slide-fwd' : 'step-slide-bwd');
    setDisplay(step);
    prev.current = step;
  }, [step]);

  return { display, cls };
}

/* ─── Progress bar ──────────────────────────────────────────── */
function ProgressBar({ step, total = 5 }) {
  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <span className="text-accent text-xs font-semibold uppercase tracking-widest">Step {step} of {total}</span>
        <div className="flex gap-1.5">
          {Array.from({ length: total }, (_, i) => (
            <div
              key={i}
              className="h-1 rounded-full transition-all duration-300"
              style={{
                width: i < step ? '22px' : '8px',
                backgroundColor: i < step ? '#00d4ff' : '#1e1e1e',
                boxShadow: i < step ? '0 0 6px rgba(0,212,255,0.5)' : 'none',
              }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ─── Step 1: Welcome + ELO ──────────────────────────────────── */
function Step1({ onNext }) {
  const [eloInput, setEloInput] = useState('');
  const [selected, setSelected] = useState(null);

  function pickPreset(preset) {
    setSelected(preset.label);
    setEloInput(String(preset.value));
  }

  const canNext = eloInput.trim() !== '' && !isNaN(parseInt(eloInput, 10));

  return (
    <div>
      <ProgressBar step={1} />
      <div className="text-center mb-8">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-accent/10 border border-accent/20 mb-4" style={{ boxShadow: '0 0 32px rgba(0,212,255,0.15)' }}>
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#00d4ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M8 2v4M16 2v4M3 10h18M3 6h18a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z"/>
          </svg>
        </div>
        <h1 className="text-primary font-bold mb-1" style={{ fontSize: 26 }}>
          Welcome to Z<span style={{ color: '#00d4ff' }}>Chess</span>.ai
        </h1>
        <p className="text-muted text-sm">Your personal path to chess mastery</p>
      </div>

      <div className="mb-4">
        <label className="block text-primary text-sm font-medium mb-2">What's your current ELO rating?</label>
        <input
          type="number"
          value={eloInput}
          onChange={(e) => { setEloInput(e.target.value); setSelected(null); }}
          placeholder="e.g. 750"
          className="input-field w-full text-base py-3"
          style={{ fontSize: 16 }}
          min={0} max={3000}
        />
      </div>

      <div className="flex flex-wrap gap-2 mb-8">
        {ELO_PRESETS.map((p) => (
          <button key={p.label} onClick={() => pickPreset(p)}
            className="text-xs px-3 py-1.5 rounded-full border transition-all duration-150 font-medium"
            style={selected === p.label
              ? { borderColor: 'rgba(0,212,255,0.5)', color: '#00d4ff', backgroundColor: 'rgba(0,212,255,0.08)', boxShadow: '0 0 8px rgba(0,212,255,0.15)' }
              : { borderColor: '#1e1e1e', color: '#888' }
            }
          >{p.label}</button>
        ))}
      </div>

      <button onClick={() => onNext({ elo: parseInt(eloInput, 10) })} disabled={!canNext}
        className="btn-primary w-full py-3 text-base disabled:opacity-40 disabled:cursor-not-allowed"
        style={{ fontSize: 15 }}>
        Continue →
      </button>
    </div>
  );
}

/* ─── Step 2: Goal Setting ───────────────────────────────────── */
function Step2({ onNext, onBack }) {
  const [goal, setGoal] = useState(null);
  const [time, setTime] = useState(null);

  return (
    <div>
      <ProgressBar step={2} />
      <div className="mb-6">
        <h2 className="text-primary font-bold mb-1" style={{ fontSize: 20 }}>Set your goals</h2>
        <p className="text-muted text-sm">We'll tailor your training plan around what matters most to you.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-6">
        {GOALS.map((g) => (
          <button key={g.id} onClick={() => setGoal(g.id)}
            className="text-left p-4 rounded-xl border transition-all duration-150"
            style={goal === g.id
              ? { borderColor: 'rgba(0,212,255,0.4)', backgroundColor: 'rgba(0,212,255,0.07)', boxShadow: '0 0 16px rgba(0,212,255,0.1)' }
              : { borderColor: '#1e1e1e', backgroundColor: '#0a0a0a' }
            }
          >
            <div style={{ color: goal === g.id ? '#00d4ff' : '#888', marginBottom: 8 }}>{g.icon}</div>
            <p className="text-primary text-xs font-semibold mb-0.5">{g.label}</p>
            <p className="text-xs" style={{ color: '#666', lineHeight: 1.4 }}>{g.desc}</p>
          </button>
        ))}
      </div>

      <div className="mb-7">
        <p className="text-primary text-sm font-medium mb-2.5">How much time per day?</p>
        <div className="flex gap-2">
          {['15 min', '30 min', '60 min'].map((t) => (
            <button key={t} onClick={() => setTime(t)}
              className="flex-1 py-2.5 rounded-lg border text-sm font-medium transition-all duration-150"
              style={time === t
                ? { borderColor: 'rgba(0,212,255,0.4)', color: '#00d4ff', backgroundColor: 'rgba(0,212,255,0.07)' }
                : { borderColor: '#1e1e1e', color: '#888' }
              }
            >{t}</button>
          ))}
        </div>
      </div>

      <div className="flex gap-3">
        <button onClick={onBack} className="btn-secondary px-5 py-3">← Back</button>
        <button onClick={() => onNext({ goal, time })} disabled={!goal || !time}
          className="btn-primary flex-1 py-3 disabled:opacity-40 disabled:cursor-not-allowed">
          Continue →
        </button>
      </div>
    </div>
  );
}

/* ─── Step 3: Learning Style (NEW) ──────────────────────────── */
function Step3({ onNext, onBack }) {
  const [selected, setSelected] = useState(null);

  return (
    <div>
      <ProgressBar step={3} />
      <div className="mb-6">
        <h2 className="text-primary font-bold mb-1" style={{ fontSize: 20 }}>How do you learn best?</h2>
        <p className="text-muted text-sm">We'll build your curriculum around how <em style={{ color: '#f5f5f5', fontStyle: 'normal', fontWeight: 600 }}>YOUR</em> brain works.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 mb-7">
        {LEARNING_STYLES.map((s) => (
          <button key={s.id} onClick={() => setSelected(s.id)}
            className="text-left p-5 rounded-xl border transition-all duration-200"
            style={selected === s.id
              ? { borderColor: 'rgba(0,212,255,0.45)', backgroundColor: 'rgba(0,212,255,0.08)', boxShadow: '0 0 20px rgba(0,212,255,0.12)' }
              : { borderColor: '#1e1e1e', backgroundColor: '#0a0a0a' }
            }
          >
            <div style={{ fontSize: 28, marginBottom: 10, lineHeight: 1 }}>{s.emoji}</div>
            <p className="font-semibold mb-1" style={{ fontSize: 13, color: selected === s.id ? '#00d4ff' : '#f5f5f5' }}>
              {s.label}
            </p>
            <p style={{ fontSize: 12, color: '#666', lineHeight: 1.45 }}>{s.desc}</p>
            {selected === s.id && (
              <div style={{ marginTop: 10, width: 20, height: 20, borderRadius: '50%', background: 'rgba(0,212,255,0.15)', border: '1.5px solid #00d4ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#00d4ff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              </div>
            )}
          </button>
        ))}
      </div>

      <div className="flex gap-3">
        <button onClick={onBack} className="btn-secondary px-5 py-3">← Back</button>
        <button onClick={() => selected && onNext({ learningStyle: selected })} disabled={!selected}
          className="btn-primary flex-1 py-3 disabled:opacity-40 disabled:cursor-not-allowed">
          Continue →
        </button>
      </div>
    </div>
  );
}

/* ─── Step 4: Playstyle Quiz ─────────────────────────────────── */
function Step4({ onNext, onBack }) {
  const [qi, setQi]         = useState(0);
  const [answers, setAnswers] = useState([]);
  const [animKey, setAnimKey] = useState(0);

  function answer(opt) {
    const next = [...answers, opt];
    setAnswers(next);
    if (qi < QUIZ.length - 1) {
      setAnimKey((k) => k + 1);
      setTimeout(() => setQi((q) => q + 1), 0);
    } else {
      onNext({ quizAnswers: next });
    }
  }

  const q = QUIZ[qi];

  return (
    <div>
      <ProgressBar step={4} />
      <div className="mb-5">
        <h2 className="text-primary font-bold mb-1" style={{ fontSize: 20 }}>Playstyle quiz</h2>
        <p className="text-muted text-sm">5 quick questions to understand how you think about chess.</p>
      </div>

      <div className="mb-6">
        <div className="flex justify-between text-xs text-muted mb-2">
          <span>Question {qi + 1} of {QUIZ.length}</span>
          <span>{qi + 1}/{QUIZ.length}</span>
        </div>
        <div className="h-0.5 bg-border rounded-full overflow-hidden">
          <div className="h-full rounded-full transition-all duration-300"
            style={{ width: `${((qi + 1) / QUIZ.length) * 100}%`, backgroundColor: '#00d4ff' }} />
        </div>
      </div>

      <div key={animKey} className="step-slide-fwd">
        <p className="text-primary font-semibold mb-5 leading-snug" style={{ fontSize: 16 }}>{q.q}</p>
        <div className="space-y-2.5 mb-6">
          {q.opts.map((opt) => (
            <button key={opt} onClick={() => answer(opt)}
              className="w-full text-left px-4 py-3 rounded-xl border border-border text-sm text-muted hover:border-accent/30 hover:text-primary hover:bg-white/3 transition-all duration-150 font-medium">
              {opt}
            </button>
          ))}
        </div>
      </div>

      <button onClick={onBack} className="btn-secondary px-5 py-2.5 text-sm">← Back</button>
    </div>
  );
}

/* ─── Step 5: Roadmap ────────────────────────────────────────── */
function Step5({ onFinish, profile }) {
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setLoaded(true), 2200);
    return () => clearTimeout(t);
  }, []);

  const styleLabel = {
    video: '🎥 Video Learner',
    reading: '📖 Reader',
    tactical: '🧩 Puzzle Solver',
    mixed: '🔀 Mixed',
  }[profile.learningStyle] || '';

  return (
    <div>
      <ProgressBar step={5} />

      {!loaded ? (
        <div className="flex flex-col items-center justify-center py-12 fade-up">
          <div className="w-14 h-14 rounded-full border-2 border-border spin-loader mb-6"
            style={{ borderTopColor: '#00d4ff' }} />
          <p className="text-primary font-semibold mb-2" style={{ fontSize: 16 }}>Generating your roadmap…</p>
          <p className="text-muted text-sm text-center">Our AI is analyzing your profile and building a personalized 12-week plan.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {['Analyzing playstyle', 'Mapping weak points', 'Building curriculum'].map((s, i) => (
              <span key={s} className="text-xs text-muted border border-border rounded-full px-2.5 py-1"
                style={{ animation: `fadeInUp 0.4s ease ${i * 0.2}s both` }}>{s}</span>
            ))}
          </div>
        </div>
      ) : (
        <div className="step-slide-fwd">
          <div className="text-center mb-6">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-accent/10 border border-accent/20 mb-3">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#00d4ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
            <h2 className="text-primary font-bold mb-1" style={{ fontSize: 20 }}>Your 12-week roadmap is ready</h2>
            <p className="text-muted text-sm">ELO {profile.elo} · {profile.time} daily · {styleLabel}</p>
          </div>

          <div className="space-y-3 mb-6">
            {PHASES.map((p, i) => (
              <div key={p.n} className="flex gap-4 p-4 rounded-xl border border-border"
                style={{ backgroundColor: '#0a0a0a', animation: `fadeInUp 0.35s ease ${i * 0.1}s both` }}>
                <div className="shrink-0 w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold"
                  style={{ backgroundColor: 'rgba(0,212,255,0.08)', border: '1px solid rgba(0,212,255,0.2)', color: '#00d4ff' }}>
                  {p.n}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2 mb-1">
                    <p className="text-primary text-sm font-semibold">{p.title}</p>
                    <span className="text-accent text-xs shrink-0">{p.range}</span>
                  </div>
                  <p className="text-muted text-xs mb-2">{p.weeks}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {p.items.map((it) => (
                      <span key={it} className="text-xs text-muted border border-border rounded-md px-2 py-0.5">{it}</span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          <button onClick={onFinish} className="btn-primary w-full py-3.5 text-base font-semibold"
            style={{ fontSize: 15, boxShadow: '0 0 24px rgba(0,212,255,0.25)' }}>
            Start Training →
          </button>
        </div>
      )}
    </div>
  );
}

/* ─── Root Modal ─────────────────────────────────────────────── */
export default function OnboardingModal() {
  const [visible, setVisible] = useState(false);
  const [step, setStep]       = useState(1);
  const [profile, setProfile] = useState({});
  const { cls }               = useAnimatedStep(step);
  const setElo                = useStore((s) => s.setElo);
  const setLearningStyle      = useStore((s) => s.setLearningStyle);

  useEffect(() => {
    if (!localStorage.getItem('zchess_onboarded')) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  function merge(data) { setProfile((p) => ({ ...p, ...data })); }
  function goNext(data) { merge(data); setStep((s) => s + 1); }
  function goBack()     { setStep((s) => s - 1); }

  function finish() {
    const final = { ...profile };
    localStorage.setItem('zchess_profile', JSON.stringify(final));
    localStorage.setItem('zchess_onboarded', 'true');
    if (final.elo) setElo(final.elo);
    if (final.learningStyle) setLearningStyle(final.learningStyle);
    setVisible(false);
  }

  return (
    <div className="modal-overlay fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(6px)' }}>
      <div className="modal-card w-full bg-surface border border-border rounded-2xl p-8 overflow-hidden"
        style={{ maxWidth: 520, boxShadow: '0 24px 80px rgba(0,0,0,0.7), 0 0 0 1px rgba(0,212,255,0.06)' }}>
        <div key={step} className={cls}>
          {step === 1 && <Step1 onNext={goNext} />}
          {step === 2 && <Step2 onNext={goNext} onBack={goBack} />}
          {step === 3 && <Step3 onNext={goNext} onBack={goBack} />}
          {step === 4 && <Step4 onNext={goNext} onBack={goBack} />}
          {step === 5 && <Step5 onFinish={finish} profile={profile} />}
        </div>
      </div>
    </div>
  );
}
