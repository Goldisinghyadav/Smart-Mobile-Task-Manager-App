/**
 * StudyContext (Student Productivity Mode)
 * Manages academic subjects, assignments, exams, and logged study sessions
 * persisted in Expo SQLite.
 */

import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { databaseService } from '../services/databaseService';
import { getOffsetDateISO, getTodayISO } from '../utils/dateUtils';
import { calculateHabitStreak } from '../utils/productivityHelpers';

export const StudyContext = createContext(null);

export function StudyProvider({ children }) {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [items, setItems] = useState([]);

  useEffect(() => {
    let mounted = true;
    async function load() {
      if (!user?.id) {
        setSubjects([]);
        setItems([]);
        return;
      }
      try {
        const data = await databaseService.getStudyData(user.id);
        if (!mounted) return;
        if (data.subjects.length === 0 && data.items.length === 0) {
          const starterSubject = {
            id: 'subj-starter-1',
            name: 'Mobile App Engineering',
            color: '#A78BFA',
            targetHours: 12,
            createdAt: new Date().toISOString(),
          };
          const starterAssignment = {
            id: 'study-starter-1',
            subjectId: starterSubject.id,
            title: 'React Native Architecture Notes',
            kind: 'assignment',
            dueDate: getOffsetDateISO(2),
            durationMinutes: 45,
            completed: false,
            dateISO: getTodayISO(),
            createdAt: new Date().toISOString(),
          };
          await databaseService.upsertStudySubject(user.id, starterSubject);
          await databaseService.upsertStudyItem(user.id, starterAssignment);
          if (mounted) {
            setSubjects([starterSubject]);
            setItems([starterAssignment]);
          }
        } else {
          setSubjects(data.subjects);
          setItems(data.items);
        }
      } catch (err) {
        console.warn('[StudyContext] Load failed:', err.message);
      }
    }
    load();
    return () => {
      mounted = false;
    };
  }, [user?.id]);

  const addSubject = useCallback(
    async (name, targetHours = 10, color = '#A78BFA') => {
      const trimmed = (name || '').trim();
      if (!user?.id || !trimmed) return null;
      const subject = {
        id: `subj-${Date.now()}`,
        name: trimmed,
        color,
        targetHours: Number(targetHours) || 10,
        createdAt: new Date().toISOString(),
      };
      setSubjects((prev) => [subject, ...prev]);
      await databaseService.upsertStudySubject(user.id, subject).catch(() => {});
      return subject;
    },
    [user?.id]
  );

  const addStudyItem = useCallback(
    async ({ subjectId, title, kind = 'assignment', dueDate = '', durationMinutes = 45 }) => {
      const trimmed = (title || '').trim();
      if (!user?.id || !subjectId || !trimmed) return null;
      const item = {
        id: `study-${Date.now()}`,
        subjectId,
        title: trimmed,
        kind, // 'assignment' | 'exam' | 'session'
        dueDate: dueDate || getTodayISO(),
        durationMinutes: Number(durationMinutes) || 30,
        completed: kind === 'session',
        dateISO: getTodayISO(),
        createdAt: new Date().toISOString(),
      };
      setItems((prev) => [item, ...prev]);
      await databaseService.upsertStudyItem(user.id, item).catch(() => {});
      return item;
    },
    [user?.id]
  );

  const toggleStudyItem = useCallback(
    async (itemId) => {
      if (!user?.id) return;
      const target = items.find((i) => i.id === itemId);
      if (!target) return;
      const updated = {
        ...target,
        completed: !target.completed,
        dateISO: !target.completed ? getTodayISO() : target.dateISO,
      };
      setItems((prev) => prev.map((i) => (i.id === itemId ? updated : i)));
      await databaseService.upsertStudyItem(user.id, updated).catch(() => {});
    },
    [user?.id, items]
  );

  const studyStreak = useMemo(() => {
    const dates = items
      .filter((i) => i.completed && i.dateISO)
      .map((i) => i.dateISO);
    return calculateHabitStreak(dates, getTodayISO());
  }, [items]);

  const value = useMemo(
    () => ({
      subjects,
      items,
      studyStreak,
      addSubject,
      addStudyItem,
      toggleStudyItem,
    }),
    [subjects, items, studyStreak, addSubject, addStudyItem, toggleStudyItem]
  );

  return <StudyContext.Provider value={value}>{children}</StudyContext.Provider>;
}
