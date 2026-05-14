import { useState, useEffect, useLayoutEffect, useRef } from 'react';

const TOUR_STEPS = [
  {
    targetId: 'tour-sidebar-nav',
    side: 'right',
    title: 'Your navigation',
    body: 'Everything lives here — Dashboard, Tactics, Videos, Notes, and more.',
    cta: 'Got it →',
  },
  {
    targetId: 'tour-daily-mission',
    side: 'top',
    title: 'Start here every day',
    body: 'Your Daily Mission tracks the 3 habits that will raise your rating fastest.',
    cta: 'Got it →',
  },
  {
    targetId: 'tour-elo-badge',
    side: 'bottom',
    title: 'Your ELO tracker',
    body: 'This number goes up as you improve. Complete missions and solve tactics to climb.',
    cta: 'Got it →',
  },
  {
    targetId: 'tour-ai-tutor',
    side: 'right',
    title: 'Ask Coach Magnus anything',
    body: 'AI Tutor is available 24/7 — chess questions, game analysis, opening advice.',
    cta: 'Start Training →',
  },
];

function getRect(id) {
  const el = document.getElementById(id);
  if (!el) return null;
  return el.getBoundingClientRect();
}

function Tooltip({ rect, step, total, onNext, onSkip }) {
  const { side, title, body, cta } = TOUR_STEPS[step];
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const tooltipRef = useRef(null);

  useLayoutEffect(() => {
    if (!rect || !tooltipRef.current) return;
    const TW = tooltipRef.current.offsetWidth || 280;
    const TH = tooltipRef.current.offsetHeight || 120;
    const GAP = 16;

    let top, left;
    if (side === 'right') {
      top = rect.top + rect.height / 2 - TH / 2;
      left = rect.right + GAP;
    } else if (side === 'left') {
      top = rect.top + rect.height / 2 - TH / 2;
      left = rect.left - TW - GAP;
    } else if (side === 'bottom') {
      top = rect.bottom + GAP;
      left = rect.left + rect.width / 2 - TW / 2;
    } else { // top
      top = rect.top - TH - GAP;
      left = rect.left + rect.width / 2 - TW / 2;
    }

    // Clamp to viewport
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    left = Math.max(12, Math.min(left, vw - TW - 12));
    top  = Math.max(12, Math.min(top, vh - TH - 12));
    setPos({ top, left });
  }, [rect, side]);

  // Arrow direction
  const arrowStyle = {
    position: 'absolute',
    width: 10,
    height: 10,
    background: '#1a1a1a',
    border: '1px solid rgba(0,212,255,0.3)',
    transform: 'rotate(45deg)',
    ...(side === 'right'  ? { left: -6,  top: '50%', marginTop: -5, borderRight: 'none', borderTop: 'none' } : {}),
    ...(side === 'left'   ? { right: -6, top: '50%', marginTop: -5, borderLeft: 'none', borderBottom: 'none' } : {}),
    ...(side === 'bottom' ? { top: -6,   left: '50%', marginLeft: -5, borderBottom: 'none', borderRight: 'none' } : {}),
    ...(side === 'top'    ? { bottom: -6, left: '50%', marginLeft: -5, borderTop: 'none', borderLeft: 'none' } : {}),
  };

  return (
    <div ref={tooltipRef} style={{
      position: 'fixed',
      top: pos.top,
      left: pos.left,
      width: 284,
      background: '#1a1a1a',
      border: '1px solid rgba(0,212,255,0.3)',
      borderRadius: 10,
      padding: '16px 18px',
      boxShadow: '0 8px 32px rgba(0,0,0,0.6), 0 0 0 1px rgba(0,212,255,0.08)',
      zIndex: 10000,
    }}>
      <div style={arrowStyle} />
      {/* Step indicator */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
        <div style={{ display: 'flex', gap: 4 }}>
          {Array.from({ length: total }, (_, i) => (
            <div key={i} style={{
              width: i === step ? 16 : 6,
              height: 4,
              borderRadius: 2,
              background: i === step ? '#00d4ff' : '#333',
              transition: 'width 0.2s',
            }} />
          ))}
        </div>
        <button onClick={onSkip} style={{ fontSize: 11, color: '#555', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
          Skip tour
        </button>
      </div>
      <p style={{ fontSize: 14, fontWeight: 700, color: '#f5f5f5', margin: '0 0 6px' }}>{title}</p>
      <p style={{ fontSize: 13, color: '#888', lineHeight: 1.5, margin: '0 0 14px' }}>{body}</p>
      <button onClick={onNext} style={{
        width: '100%', padding: '8px 0',
        background: '#00d4ff', color: '#0a0a0a',
        border: 'none', borderRadius: 6,
        fontSize: 13, fontWeight: 700, cursor: 'pointer',
      }}>{cta}</button>
    </div>
  );
}

export default function TourTooltip() {
  const [visible, setVisible] = useState(false);
  const [step, setStep] = useState(0);
  const [rect, setRect] = useState(null);
  const rafRef = useRef(null);

  useEffect(() => {
    const onboarded = localStorage.getItem('zchess_onboarded') === 'true';
    const tourDone  = localStorage.getItem('zchess_tour_complete') === 'true';
    if (onboarded && !tourDone) {
      // Small delay so layout settles
      const t = setTimeout(() => setVisible(true), 800);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    const updateRect = () => {
      const r = getRect(TOUR_STEPS[step].targetId);
      setRect(r);
      rafRef.current = requestAnimationFrame(updateRect);
    };
    rafRef.current = requestAnimationFrame(updateRect);
    return () => cancelAnimationFrame(rafRef.current);
  }, [visible, step]);

  function finish() {
    localStorage.setItem('zchess_tour_complete', 'true');
    setVisible(false);
  }

  function advance() {
    if (step >= TOUR_STEPS.length - 1) { finish(); return; }
    setStep(s => s + 1);
  }

  if (!visible) return null;

  const stepData = TOUR_STEPS[step];

  return (
    <>
      {/* Overlay */}
      <div style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        pointerEvents: 'none',
      }}>
        {/* Darken everything */}
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.6)' }} />
        {/* Cutout for highlighted element */}
        {rect && (
          <div style={{
            position: 'absolute',
            top: rect.top - 4,
            left: rect.left - 4,
            width: rect.width + 8,
            height: rect.height + 8,
            borderRadius: 8,
            boxShadow: '0 0 0 4000px rgba(0,0,0,0.6)',
            border: '1.5px solid rgba(0,212,255,0.6)',
            background: 'transparent',
            zIndex: 9998,
            animation: 'pulse-border 1.5s ease-in-out infinite',
          }} />
        )}
      </div>

      {/* Tooltip — outside overlay so pointer-events work */}
      {rect && (
        <Tooltip
          rect={rect}
          step={step}
          total={TOUR_STEPS.length}
          onNext={advance}
          onSkip={finish}
        />
      )}

      <style>{`
        @keyframes pulse-border {
          0%, 100% { border-color: rgba(0,212,255,0.6); box-shadow: 0 0 0 4000px rgba(0,0,0,0.6), 0 0 16px rgba(0,212,255,0.3); }
          50%       { border-color: rgba(0,212,255,1);   box-shadow: 0 0 0 4000px rgba(0,0,0,0.6), 0 0 24px rgba(0,212,255,0.6); }
        }
      `}</style>
    </>
  );
}
