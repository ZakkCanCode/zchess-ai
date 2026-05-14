import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useStore } from '../../store/useStore';

const steps = [
  {
    title: 'Welcome to ZChess.ai',
    description: "The AI-powered chess training platform. Let's set up your personalized plan — it only takes a minute.",
    field: null,
  },
  {
    title: "What's your current level?",
    description: 'This helps us tailor your puzzles and lessons.',
    field: 'level',
    options: ['Complete Beginner', 'Casual Player', 'Club Player', 'Tournament Player'],
  },
  {
    title: 'What are your goals?',
    description: 'Select all that apply.',
    field: 'goals',
    options: ['Improve Tactics', 'Learn Openings', 'Master Endgames', 'Beat Friends', 'Compete in Tournaments'],
  },
  {
    title: 'How much time can you commit?',
    description: 'Daily study time helps us build your schedule.',
    field: 'time',
    options: ['15 min/day', '30 min/day', '1 hour/day', '2+ hours/day'],
  },
];

export default function Onboarding() {
  const [step, setStep] = useState(0);
  const [selections, setSelections] = useState({});
  const navigate = useNavigate();
  const { setElo } = useStore();

  function select(field, value) {
    setSelections((prev) => ({ ...prev, [field]: value }));
  }

  function next() {
    if (step < steps.length - 1) setStep((s) => s + 1);
    else { setElo(300); navigate('/'); }
  }

  const current = steps[step];
  const progress = ((step + 1) / steps.length) * 100;

  return (
    <div className="max-w-lg mx-auto py-12">
      {/* Progress */}
      <div className="mb-8">
        <div className="flex justify-between text-xs text-muted mb-2">
          <span>Step {step + 1} of {steps.length}</span>
          <span className="text-accent">{Math.round(progress)}%</span>
        </div>
        <div className="h-1 bg-border rounded-full overflow-hidden">
          <div
            className="h-full bg-accent rounded-full transition-all duration-300"
            style={{ width: `${progress}%`, boxShadow: '0 0 8px rgba(0,212,255,0.5)' }}
          />
        </div>
      </div>

      <div className="card p-8">
        <div className="mb-6">
          <div className="w-10 h-10 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center text-accent font-bold mb-4 text-sm">
            {step + 1}
          </div>
          <h2 className="text-primary font-bold" style={{ fontSize: 20 }}>{current.title}</h2>
          <p className="text-muted text-sm mt-2">{current.description}</p>
        </div>

        {current.options && (
          <div className="space-y-2 mb-8">
            {current.options.map((o) => (
              <button
                key={o}
                onClick={() => select(current.field, o)}
                className={`w-full text-left px-4 py-3 rounded-lg border text-sm transition-all duration-150 ${
                  selections[current.field] === o
                    ? 'bg-accent/8 border-accent/40 text-accent'
                    : 'border-border text-muted hover:border-accent/20 hover:text-primary hover:bg-white/3'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all ${
                    selections[current.field] === o ? 'border-accent bg-accent' : 'border-border'
                  }`}>
                    {selections[current.field] === o && (
                      <div className="w-1.5 h-1.5 rounded-full bg-background" />
                    )}
                  </div>
                  {o}
                </div>
              </button>
            ))}
          </div>
        )}

        {!current.options && <div className="mb-8 h-16" />}

        <button onClick={next} className="btn-primary w-full py-3 text-center block">
          {step === steps.length - 1 ? 'Start Training' : 'Continue'}
        </button>
      </div>
    </div>
  );
}
