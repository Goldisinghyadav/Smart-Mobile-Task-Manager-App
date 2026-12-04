/**
 * HabitContext (Habit Tracking + Streaks + Gamification XP/Badges)
 * Backed by Expo SQLite and reactive to user task/focus/habit activity.
 */

import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { databaseService } from '../services/databaseService';
import { getTodayISO } from '../utils/dateUtils';
import { calculateHabitStreak } from '../utils/productivityHelpers';

export const HabitContext = createContext(null);

const STARTER_HABITS = [
  {
    id: 'habit-starter-1',
    title: 'Plan top 3 priorities',
    frequency: 'daily',
    streak: 0,
    bestStreak: 0,
    completedDates: [],
    createdAt: new Date().toISOString(),
  },
  {
    id: 'habit-starter-2',
    title: '25m distraction-free deep work',
    frequency: 'daily',
    streak: 0,
    bestStreak: 0,
    completedDates: [],
    createdAt: new Date().toISOString(),
  },
];

export function HabitProvider({ children }) {
  const { user } = useAuth();
  const [habits, setHabits] = useState([]);
  const [celebrationMessage, setCelebrationMessage] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!user?.id) {
        setHabits([]);
        return;
      }
      try {
        const stored = await databaseService.getHabits(user.id);
        if (!mounted) return;
        if (stored.length > 0) {
          setHabits(stored);
        } else {
          for (const h of STARTER_HABITS) {
            await databaseService.upsertHabit(user.id, h);
          }
          if (mounted) setHabits(STARTER_HABITS);
        }
      } catch (err) {
        console.warn('[HabitContext] Load failed:', err.message);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const addHabit = useCallback(
    async (title) => {
      const trimmed = (title || '').trim();
      if (!user?.id || !trimmed) return null;
      const newHabit = {
        id: `habit-${Date.now()}`,
        title: trimmed,
        frequency: 'daily',
        streak: 0,
        bestStreak: 0,
        completedDates: [],
        createdAt: new Date().toISOString(),
      };
      setHabits((prev) => [newHabit, ...prev]);
      await databaseService.upsertHabit(user.id, newHabit).catch(() => {});
      return newHabit;
    },
    [user?.id]
  );

  const toggleHabitToday = useCallback(
    async (habitId) => {
      if (!user?.id) return;
      const today = getTodayISO();
      const target = habits.find((h) => h.id === habitId);
      if (!target) return;

      const alreadyDone = target.completedDates.includes(today);
      const nextDates = alreadyDone
        ? target.completedDates.filter((d) => d !== today)
        : [...target.completedDates, today];

      const nextStreak = calculateHabitStreak(nextDates, today);
      const nextBest = Math.max(target.bestStreak || 0, nextStreak);

      const updated = {
        ...target,
        completedDates: nextDates,
        streak: nextStreak,
        bestStreak: nextBest,
      };

      setHabits((prev) => prev.map((h) => (h.id === habitId ? updated : h)));
      await databaseService.upsertHabit(user.id, updated).catch(() => {});

      if (!alreadyDone) {
        setCelebrationMessage(
          nextStreak >= 3
            ? `Awesome! ${nextStreak}-day streak on "${updated.title}" (+15 XP)!`
            : `Habit completed: "${updated.title}" (+15 XP)!`
        );
      }
    },
    [user?.id, habits]
  );

  const removeHabit = useCallback(
    async (habitId) => {
      if (!user?.id) return;
      setHabits((prev) => prev.filter((h) => h.id !== habitId));
      await databaseService.deleteHabit(user.id, habitId).catch(() => {});
    },
    [user?.id]
  );

  const value = useMemo(
    () => ({
      habits,
      celebrationMessage,
      addHabit,
      toggleHabitToday,
      removeHabit,
      clearCelebration: () => setCelebrationMessage(null),
    }),
    [habits, celebrationMessage, addHabit, toggleHabitToday, removeHabit]
  );

  return <HabitContext.Provider value={value}>{children}</HabitContext.Provider>;
}
