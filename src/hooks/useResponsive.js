/**
 * useResponsive Hook
 *
 * Uses React Native's `useWindowDimensions` so layouts adapt dynamically to
 * small (320px-359px), medium (360px-419px), and large (420px+) Android
 * screens as well as orientation changes.
 */

import { useWindowDimensions } from 'react-native';

export function useResponsive() {
  const { width, height } = useWindowDimensions();

  const isSmallScreen = width < 360;
  const isLargeScreen = width >= 420;

  const horizontalPadding = isSmallScreen ? 14 : isLargeScreen ? 24 : 20;
  const cardPadding = isSmallScreen ? 14 : 18;

  const scaleFont = (size) => (isSmallScreen ? Math.round(size * 0.92) : size);

  return {
    width,
    height,
    isSmallScreen,
    isLargeScreen,
    horizontalPadding,
    cardPadding,
    scaleFont,
  };
}
