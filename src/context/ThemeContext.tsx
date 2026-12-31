import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ThemeMode, ThemePalette, ThemePalettes } from '@/src/constants/theme';

const THEME_STORAGE_KEY = 'civentral_theme_mode';

function isValidThemeMode(value: string | null): value is ThemeMode {
  return value === 'light' || value === 'blue-dark' || value === 'neutral-dark';
}

interface ThemeContextType {
  themeMode: ThemeMode;
  setThemeMode: (mode: ThemeMode) => void;
  palette: ThemePalette;
  isDarkMode: boolean;
  isNeutralDark: boolean;
  setIsDarkMode: (val: boolean) => void;
  toggleDarkMode: () => void;
}

const ThemeContext = createContext<ThemeContextType>({
  themeMode: 'light',
  setThemeMode: () => {},
  palette: ThemePalettes.light,
  isDarkMode: false,
  isNeutralDark: false,
  setIsDarkMode: () => {},
  toggleDarkMode: () => {},
});

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>('light');
  const hasUserChangedRef = useRef(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((stored) => {
        if (mounted && !hasUserChangedRef.current && isValidThemeMode(stored)) {
          setThemeModeState(stored);
        }
      })
      .catch(() => {
        // Ignore storage read errors; keep default light mode
      });
    return () => {
      mounted = false;
    };
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    hasUserChangedRef.current = true;
    setThemeModeState(mode);
    void AsyncStorage.setItem(THEME_STORAGE_KEY, mode).catch(() => {});
  }, []);

  const setIsDarkMode = useCallback(
    (val: boolean) => {
      setThemeMode(val ? 'blue-dark' : 'light');
    },
    [setThemeMode],
  );

  const toggleDarkMode = useCallback(() => {
    hasUserChangedRef.current = true;
    setThemeModeState((prev) => {
      const next: ThemeMode = prev === 'light' ? 'blue-dark' : 'light';
      void AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const isDarkMode = themeMode !== 'light';
  const isNeutralDark = themeMode === 'neutral-dark';
  const palette = ThemePalettes[themeMode];

  return (
    <ThemeContext.Provider
      value={{
        themeMode,
        setThemeMode,
        palette,
        isDarkMode,
        isNeutralDark,
        setIsDarkMode,
        toggleDarkMode,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
