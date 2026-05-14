import { useStore } from '../store/useStore';

export default function TopBar({ sidebarWidth }) {
  const { elo, streak } = useStore();

  return (
    <header
      className="h-14 bg-surface border-b border-border flex items-center justify-between px-5 sticky top-0 z-30 transition-all duration-200"
      style={{ paddingLeft: '20px' }}
    >
      {/* Left — Logo wordmark */}
      <div className="flex items-center gap-2">
        <span className="text-primary font-bold text-base tracking-tight select-none">
          Z<span className="text-accent">Chess</span>.ai
        </span>
      </div>

      {/* Right — ELO + streak + settings */}
      <div className="flex items-center gap-3">
        {/* Streak */}
        <div className="flex items-center gap-1.5 bg-background border border-border rounded-lg px-3 py-1.5 glow-hover">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="#00d4ff" strokeWidth="0">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
          </svg>
          <span className="text-accent text-sm font-semibold">{streak}</span>
          <span className="text-muted text-xs">day streak</span>
        </div>

        {/* ELO */}
        <div id="tour-elo-badge" className="flex items-center gap-1.5 bg-accent/8 border border-accent/20 rounded-lg px-3 py-1.5 glow-hover">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#00d4ff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
          </svg>
          <span className="text-accent text-sm font-bold">ELO: {elo}</span>
        </div>

        {/* Settings */}
        <button className="w-8 h-8 rounded-lg border border-border text-muted hover:text-accent hover:border-accent/30 flex items-center justify-center transition-all duration-150 hover:shadow-glow">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
        </button>
      </div>
    </header>
  );
}
