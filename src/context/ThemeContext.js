/**
 * ThemeContext
 * Manages Light & Dark (Navy + Lavender) themes and persists the user's
 * preference in AsyncStorage.
 */

import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { DARK_COLORS, LIGHT_COLORS } from '../constants/theme';

const THEME_STORAGE_KEY = '@taskflow_pro_theme';

export const ThemeContext = createContext(null);

export function ThemeProvider({ children }) {
  const [themeMode, setThemeMode] = useState('dark');

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((saved) => {
        if (saved === 'light' || saved === 'dark') {
          setThemeMode(saved);
        }
      })
      .catch(() => {});
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeMode((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      AsyncStorage.setItem(THEME_STORAGE_KEY, next).catch(() => {});
      return next;
    });
  }, []);

  const setTheme = useCallback((mode) => {
    if (mode !== 'dark' && mode !== 'light') return;
    setThemeMode(mode);
    AsyncStorage.setItem(THEME_STORAGE_KEY, mode).catch(() => {});
  }, []);

  const colors = themeMode === 'dark' ? DARK_COLORS : LIGHT_COLORS;

  const value = useMemo(
    () => ({
      themeMode,
      isDark: themeMode === 'dark',
      colors,
      toggleTheme,
      setTheme,
    }),
    [themeMode, colors, toggleTheme, setTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
