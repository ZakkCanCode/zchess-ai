import { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { useStore } from '../store/useStore';

const NAV_ITEMS = [
  {
    path: '/',
    label: 'Dashboard',
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  },
  {
    path: '/tactics',
    label: 'Tactics',
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2v-4M9 21H5a2 2 0 0 1-2-2v-4m0 0h18"/></svg>,
  },
  {
    path: '/openings',
    label: 'Openings',
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg>,
  },
  {
    path: '/analytics',
    label: 'Analytics',
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
  },
  {
    path: '/tutor',
    label: 'AI Tutor',
    tourId: 'tour-ai-tutor',
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
  },
  {
    path: '/videos',
    label: 'Videos',
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="23 7 16 12 23 17 23 7"/><rect x="1" y="5" width="15" height="14" rx="2" ry="2"/></svg>,
  },
  {
    path: '/notes',
    label: 'Notes',
    badge: null, // set dynamically for reading style
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>,
  },
  {
    path: '/tournaments',
    label: 'Tournaments',
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2z"/></svg>,
  },
  {
    path: '/leaderboard',
    label: 'Leaderboard',
    icon: <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>,
  },
];

const CollapseIcon = ({ collapsed }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
    style={{ transform: collapsed ? 'rotate(180deg)' : 'none', transition: 'transform 150ms' }}>
    <polyline points="15 18 9 12 15 6"/>
  </svg>
);

export default function Sidebar({ collapsed, onToggle }) {
  const storeLearningStyle = useStore((s) => s.learningStyle);
  const [learningStyle, setLearningStyle] = useState(storeLearningStyle);

  // Sync from localStorage on mount (handles page reload after onboarding)
  useEffect(() => {
    if (!storeLearningStyle) {
      try {
        const profile = JSON.parse(localStorage.getItem('zchess_profile') || '{}');
        if (profile.learningStyle) setLearningStyle(profile.learningStyle);
      } catch {}
    } else {
      setLearningStyle(storeLearningStyle);
    }
  }, [storeLearningStyle]);

  const isVideoLearner = learningStyle === 'video';
  const isReader       = learningStyle === 'reading';

  return (
    <aside
      className="fixed top-0 left-0 h-full bg-surface border-r border-border flex flex-col z-40 transition-all duration-200"
      style={{ width: collapsed ? '64px' : '220px' }}
    >
      {/* Logo */}
      <div className="px-4 h-14 border-b border-border flex items-center overflow-hidden shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="shrink-0 w-7 h-7 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#00d4ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M8 2v4M16 2v4M3 10h18M3 6h18a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1z"/>
            </svg>
          </div>
          {!collapsed && (
            <span className="text-primary font-bold text-base tracking-tight whitespace-nowrap">
              Z<span className="text-accent">Chess</span>.ai
            </span>
          )}
        </div>
      </div>

      {/* Nav */}
      <nav id="tour-sidebar-nav" className="flex-1 px-2 py-3 overflow-y-auto overflow-x-hidden">
        <ul className="space-y-0.5">

          {/* "Your Course" — video learners only */}
          {isVideoLearner && (
            <li>
              <NavLink to="/videos"
                title={collapsed ? 'Your Course' : undefined}
                className={({ isActive }) =>
                  `relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 overflow-hidden ${
                    isActive ? 'text-accent bg-accent/8' : 'text-muted hover:text-primary hover:bg-white/4'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-accent rounded-full" />}
                    <span className={`shrink-0 text-base ${isActive ? 'text-accent' : ''}`}>📺</span>
                    {!collapsed && (
                      <span className="truncate flex-1">Your Course</span>
                    )}
                    {!collapsed && (
                      <span style={{
                        fontSize: 9, fontWeight: 800, padding: '2px 6px', borderRadius: 20,
                        background: 'rgba(0,212,255,0.15)', color: '#00d4ff',
                        border: '1px solid rgba(0,212,255,0.3)', letterSpacing: '0.04em',
                        textTransform: 'uppercase', flexShrink: 0
                      }}>COURSE</span>
                    )}
                  </>
                )}
              </NavLink>
            </li>
          )}

          {NAV_ITEMS.map(({ path, label, icon, tourId }) => (
            <li key={path}>
              <NavLink
                to={path}
                end={path === '/'}
                id={tourId}
                title={collapsed ? label : undefined}
                className={({ isActive }) =>
                  `relative flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-150 group overflow-hidden ${
                    isActive ? 'text-accent bg-accent/8' : 'text-muted hover:text-primary hover:bg-white/4'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-5 bg-accent rounded-full" />}
                    <span className={`shrink-0 transition-colors duration-150 ${isActive ? 'text-accent' : 'group-hover:text-primary'}`}>
                      {icon}
                    </span>
                    {!collapsed && (
                      <span className="truncate flex-1">{label}</span>
                    )}
                    {/* "Start Here" badge for reading learners on Notes */}
                    {!collapsed && isReader && label === 'Notes' && (
                      <span style={{
                        fontSize: 9, fontWeight: 800, padding: '2px 6px', borderRadius: 20,
                        background: 'rgba(0,212,255,0.15)', color: '#00d4ff',
                        border: '1px solid rgba(0,212,255,0.3)', letterSpacing: '0.04em',
                        textTransform: 'uppercase', flexShrink: 0
                      }}>START</span>
                    )}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      {/* Toggle button */}
      <div className="px-2 py-3 border-t border-border shrink-0">
        <button onClick={onToggle}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-muted hover:text-primary hover:bg-white/4 transition-all duration-150 text-sm"
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}>
          <CollapseIcon collapsed={collapsed} />
          {!collapsed && <span className="text-xs">Collapse</span>}
        </button>
      </div>
    </aside>
  );
}
