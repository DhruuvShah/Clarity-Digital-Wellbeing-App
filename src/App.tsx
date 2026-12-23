import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './pages/Dashboard';
import { WebActivity } from './pages/WebActivity';
import { TimersLimits } from './pages/TimersLimits';
import { BedtimeFocus, Reminders } from './pages/BedtimeFocus';
import { MonthlyRecap } from './pages/MonthlyRecap';
import { Architecture } from './pages/Architecture';
import { Profile } from './pages/Profile';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Onboarding } from './pages/Onboarding';
import { useAuth } from './contexts/AuthContext';

import { useState } from 'react';

function AppShell() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const location = useLocation();

  return (
    <div className="workspace flex h-screen bg-bg text-text-main font-sans overflow-hidden transition-colors">
      <Reminders/>
      <Sidebar isOpen={isSidebarOpen} toggleSidebar={() => setIsSidebarOpen((open) => !open)} />
      <main className="flex-1 min-w-0 overflow-y-auto scrollbar-thin">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/web-activity" element={<WebActivity />} />
          <Route path="/timers" element={<TimersLimits />} />
          <Route path="/bedtime-focus" element={<BedtimeFocus />} />
          <Route path="/recap" element={<MonthlyRecap />} />
          <Route path="/architecture" element={<Architecture />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return <><div className="caption"/><Session/></>
}

function Session() {
  const { status, user } = useAuth();

  if (status === 'loading') {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-bg">
        <div className="w-8 h-8 border-4 border-google-blue border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (status === 'unauthenticated') {
    return (
      <Routes>
        <Route path="/register" element={<Register />} />
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  if (user && !user.onboarded) {
    return (
      <Routes>
        <Route path="*" element={<Onboarding />} />
      </Routes>
    );
  }

  return <AppShell />;
}
