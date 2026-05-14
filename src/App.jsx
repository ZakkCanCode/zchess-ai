import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import OnboardingModal from './components/OnboardingModal';
import TourTooltip from './components/TourTooltip';
import Dashboard from './pages/Dashboard';
import Onboarding from './pages/Onboarding';
import Tactics from './pages/Tactics';
import Videos from './pages/Videos';
import Notes from './pages/Notes';
import Tutor from './pages/Tutor';
import Openings from './pages/Openings';
import Analytics from './pages/Analytics';
import Tournaments from './pages/Tournaments';
import Leaderboard from './pages/Leaderboard';

export default function App() {
  return (
    <BrowserRouter>
      <OnboardingModal />
      <TourTooltip />
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="/tactics" element={<Tactics />} />
          <Route path="/openings" element={<Openings />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/tutor" element={<Tutor />} />
          <Route path="/videos" element={<Videos />} />
          <Route path="/notes" element={<Notes />} />
          <Route path="/tournaments" element={<Tournaments />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
