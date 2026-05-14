import { useState } from 'react';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

const EXPANDED = 220;
const COLLAPSED = 64;

export default function Layout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const sidebarWidth = collapsed ? COLLAPSED : EXPANDED;

  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div
        className="flex-1 flex flex-col transition-all duration-200"
        style={{ marginLeft: sidebarWidth }}
      >
        <TopBar sidebarWidth={sidebarWidth} />
        <main className="flex-1 p-6 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
