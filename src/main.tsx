import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import './index.css';
import { FocusModeProvider } from './contexts/FocusModeContext';
import { AuthProvider } from './contexts/AuthContext';

const theme = localStorage.getItem('theme');
if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
  document.documentElement.classList.add('dark');
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <FocusModeProvider>
          <App />
        </FocusModeProvider>
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
