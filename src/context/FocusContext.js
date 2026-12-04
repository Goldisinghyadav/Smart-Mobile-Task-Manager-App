/**
 * FocusContext (Pomodoro Focus Timer + SQLite Session History)
 * Supports 25m Focus, 5m Short Break, and 15m Long Break modes with
 * accurate countdown tracking, task linking, and local persistence.
 */

import React, { createContext, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { databaseService } from '../services/databaseService';
import { getTodayISO } from '../utils/dateUtils';

export const FOCUS_MODES = {
  focus: { id: 'focus', label: 'Focus', minutes: 25 },
  shortBreak: { id: 'shortBreak', label: 'Short Break', minutes: 5 },
  longBreak: { id: 'longBreak', label: 'Long Break', minutes: 15 },
};

export const FocusContext = createContext(null);

export function FocusProvider({ children }) {
  const { user } = useAuth();
  const [mode, setMode] = useState('focus');
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_MODES.focus.minutes * 60);
  const [isRunning, setIsRunning] = useState(false);
  const [selectedTask, setSelectedTask] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [lastCompletedSession, setLastCompletedSession] = useState(null);

  const endTimestampRef = useRef(null);

  useEffect(() => {
    if (!user?.id) {
      setSessions([]);
      return;
    }
    databaseService
      .getFocusSessions(user.id)
      .then((loaded) => setSessions(loaded))
      .catch((err) => console.warn('[FocusContext] Failed to load sessions:', err.message));
  }, [user?.id]);

  const recordCompletedSession = useCallback(
    async (completedMode, taskObj) => {
      if (!user?.id) return;
      const now = new Date();
      const session = {
        id: `focus-${Date.now()}`,
        taskId: taskObj?.id || null,
        taskTitle: taskObj?.title || 'General Deep Work',
        mode: completedMode,
        durationMinutes: FOCUS_MODES[completedMode].minutes,
        completedAt: now.toISOString(),
        dateISO: getTodayISO(),
      };

      setSessions((prev) => [session, ...prev]);
      setLastCompletedSession(session);
      await databaseService.addFocusSession(user.id, session).catch(() => {});
    },
    [user?.id]
  );

  useEffect(() => {
    if (!isRunning) {
      endTimestampRef.current = null;
      return;
    }

    endTimestampRef.current = Date.now() + secondsLeft * 1000;

    const timer = setInterval(() => {
      if (!endTimestampRef.current) return;
      const remaining = Math.max(0, Math.round((endTimestampRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);

      if (remaining <= 0) {
        clearInterval(timer);
        endTimestampRef.current = null;
        setIsRunning(false);
        recordCompletedSession(mode, selectedTask);
      }
    }, 500);

    return () => clearInterval(timer);
  }, [isRunning, mode, selectedTask, recordCompletedSession]);

  const switchMode = useCallback((nextMode) => {
    if (!FOCUS_MODES[nextMode]) return;
    setIsRunning(false);
    setMode(nextMode);
    setSecondsLeft(FOCUS_MODES[nextMode].minutes * 60);
  }, []);

  const startOrResume = useCallback(() => {
    if (secondsLeft <= 0) {
      setSecondsLeft(FOCUS_MODES[mode].minutes * 60);
    }
    setIsRunning(true);
  }, [secondsLeft, mode]);

  const pause = useCallback(() => {
    setIsRunning(false);
  }, []);

  const reset = useCallback(() => {
    setIsRunning(false);
    setSecondsLeft(FOCUS_MODES[mode].minutes * 60);
  }, [mode]);

  const todayFocusMinutes = useMemo(() => {
    const today = getTodayISO();
    return sessions
      .filter((s) => s.mode === 'focus' && s.dateISO === today)
      .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
  }, [sessions]);

  const value = useMemo(
    () => ({
      mode,
      secondsLeft,
      totalSeconds: FOCUS_MODES[mode].minutes * 60,
      isRunning,
      selectedTask,
      sessions,
      todayFocusMinutes,
      lastCompletedSession,
      setSelectedTask,
      switchMode,
      startOrResume,
      pause,
      reset,
      clearLastCompletedSession: () => setLastCompletedSession(null),
    }),
    [
      mode,
      secondsLeft,
      isRunning,
      selectedTask,
      sessions,
      todayFocusMinutes,
      lastCompletedSession,
      switchMode,
      startOrResume,
      pause,
      reset,
    ]
  );

  return <FocusContext.Provider value={value}>{children}</FocusContext.Provider>;
}
