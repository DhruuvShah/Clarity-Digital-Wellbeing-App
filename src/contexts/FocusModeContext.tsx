import React, { createContext, useContext, useState, useEffect } from 'react';

type FocusModeContextType = {
  isFocusModeEnabled: boolean;
  toggleFocusMode: () => void;
};

const FocusModeContext = createContext<FocusModeContextType | undefined>(undefined);

export function FocusModeProvider({ children }: { children: React.ReactNode }) {
  const [isFocusModeEnabled, setIsFocusModeEnabled] = useState(false);

  useEffect(() => {
    if (isFocusModeEnabled) {
      document.body.classList.add('focus-mode-active');
    } else {
      document.body.classList.remove('focus-mode-active');
    }
  }, [isFocusModeEnabled]);

  const toggleFocusMode = () => {
    setIsFocusModeEnabled(!isFocusModeEnabled);
  };

  return (
    <FocusModeContext.Provider value={{ isFocusModeEnabled, toggleFocusMode }}>
      {children}
    </FocusModeContext.Provider>
  );
}

export function useFocusMode() {
  const context = useContext(FocusModeContext);
  if (context === undefined) {
    throw new Error('useFocusMode must be used within a FocusModeProvider');
  }
  return context;
}
