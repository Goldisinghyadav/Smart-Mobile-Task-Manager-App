import { useContext } from 'react';
import { FocusContext } from '../context/FocusContext';

export function useFocus() {
  const ctx = useContext(FocusContext);
  if (!ctx) {
    throw new Error('useFocus must be used within a FocusProvider');
  }
  return ctx;
}
