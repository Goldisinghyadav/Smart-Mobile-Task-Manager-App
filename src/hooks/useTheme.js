import { useContext } from 'react';
import { ThemeContext } from '../context/ThemeContext';
import { DARK_COLORS } from '../constants/theme';

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    return {
      themeMode: 'dark',
      isDark: true,
      colors: DARK_COLORS,
      toggleTheme: () => {},
      setTheme: () => {},
    };
  }
  return context;
}
