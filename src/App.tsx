import { Routes, Route, useLocation, Navigate } from 'react-router-dom';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { WebActivity } from './components/WebActivity';
import { TimersLimits } from './components/TimersLimits';
import { BedtimeFocus } from './components/BedtimeFocus';
import { MonthlyRecap } from './components/MonthlyRecap';
import { Architecture } from './components/Architecture';
import { Profile } from './components/Profile';
import { Login } from './components/Login';
import { Register } from './components/Register';
import { Onboarding } from './components/Onboarding';
import { useAuth } from './contexts/AuthContext';

import { useState } from 'react';

function AppShell() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const location = useLocation();

  return (
    <div className="flex h-screen bg-bg text-text-main font-sans overflow-hidden transition-colors">
      <Sidebar isOpen={isSidebarOpen} toggleSidebar={() => setIsSidebarOpen((open) => !open)} />
      <main className="flex-1 overflow-y-auto scrollbar-thin px-2 py-3 sm:px-4 sm:py-4">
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
