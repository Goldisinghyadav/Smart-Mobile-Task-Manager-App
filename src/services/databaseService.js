/**
 * Expo SQLite Database Service (TaskFlow Pro)
 *
 * Manages structured local persistence across 9 relational tables:
 * users, tasks, subtasks, categories, habits, focus_sessions,
 * study_sessions (plus subjects/assignments), notifications, and achievements.
 *
 * Includes safe migration from legacy AsyncStorage `@taskflow_tasks` so
 * existing user data is preserved when upgrading to TaskFlow Pro.
 */

import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CATEGORIES } from '../constants/taskConstants';
import { storageService } from './storageService';

let SQLite = null;
if (Platform.OS !== 'web') {
  SQLite = require('expo-sqlite');
}

const DB_NAME = 'taskflow_pro.db';
const WEB_FALLBACK_KEY = '@taskflow_pro_web_db';

let dbInstance = null;
let initPromise = null;

async function getWebStore() {
  const raw = await AsyncStorage.getItem(WEB_FALLBACK_KEY);
  return raw
    ? JSON.parse(raw)
    : {
        users: [],
        tasks: [],
        subtasks: [],
        habits: [],
        focus_sessions: [],
        study_subjects: [],
        study_sessions: [],
        notifications: [],
        achievements: [],
      };
}

async function saveWebStore(store) {
  await AsyncStorage.setItem(WEB_FALLBACK_KEY, JSON.stringify(store));
}

async function getDb() {
  if (Platform.OS === 'web' || !SQLite) {
    return null;
  }
  if (dbInstance) return dbInstance;
  if (!initPromise) {
    initPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS users (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          role TEXT,
          created_at TEXT
        );

        CREATE TABLE IF NOT EXISTS categories (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          icon TEXT,
          color TEXT
        );

        CREATE TABLE IF NOT EXISTS tasks (
          id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT NOT NULL,
          remote_id INTEGER,
          title TEXT NOT NULL,
          description TEXT,
          notes TEXT,
          due_date TEXT,
          priority TEXT DEFAULT 'Medium',
          category TEXT DEFAULT 'Personal',
          status TEXT DEFAULT 'pending',
          recurrence TEXT DEFAULT 'none',
          estimated_minutes INTEGER DEFAULT 30,
          actual_minutes INTEGER DEFAULT 0,
          attachments_json TEXT DEFAULT '[]',
          source TEXT DEFAULT 'local',
          created_at TEXT,
          updated_at TEXT,
          completed_at TEXT
        );

        CREATE TABLE IF NOT EXISTS subtasks (
          id TEXT PRIMARY KEY NOT NULL,
          task_id TEXT NOT NULL,
          title TEXT NOT NULL,
          completed INTEGER DEFAULT 0,
          created_at TEXT,
          FOREIGN KEY (task_id) REFERENCES tasks(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS habits (
          id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT NOT NULL,
          title TEXT NOT NULL,
          frequency TEXT DEFAULT 'daily',
          streak INTEGER DEFAULT 0,
          best_streak INTEGER DEFAULT 0,
          completed_dates_json TEXT DEFAULT '[]',
          created_at TEXT
        );

        CREATE TABLE IF NOT EXISTS focus_sessions (
          id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT NOT NULL,
          task_id TEXT,
          task_title TEXT,
          mode TEXT DEFAULT 'focus',
          duration_minutes INTEGER NOT NULL,
          completed_at TEXT NOT NULL,
          date_iso TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS study_subjects (
          id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT NOT NULL,
          name TEXT NOT NULL,
          color TEXT,
          target_hours INTEGER DEFAULT 10,
          created_at TEXT
        );

        CREATE TABLE IF NOT EXISTS study_sessions (
          id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT NOT NULL,
          subject_id TEXT NOT NULL,
          title TEXT NOT NULL,
          kind TEXT DEFAULT 'assignment',
          due_date TEXT,
          duration_minutes INTEGER DEFAULT 0,
          completed INTEGER DEFAULT 0,
          date_iso TEXT,
          created_at TEXT
        );

        CREATE TABLE IF NOT EXISTS notifications (
          id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT NOT NULL,
          task_id TEXT,
          title TEXT NOT NULL,
          scheduled_for TEXT,
          notification_id TEXT,
          created_at TEXT
        );

        CREATE TABLE IF NOT EXISTS achievements (
          id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT NOT NULL,
          badge_id TEXT NOT NULL,
          xp_awarded INTEGER DEFAULT 0,
          unlocked_at TEXT
        );
      `);

      // Seed default categories
      for (const cat of CATEGORIES) {
        await db.runAsync(
          'INSERT OR IGNORE INTO categories (id, name, icon, color) VALUES (?, ?, ?, ?)',
          [cat.id, cat.label, cat.icon, cat.color]
        );
      }

      dbInstance = db;
      return db;
    })();
  }
  return initPromise;
}

function mapTaskRow(row, subtasks = []) {
  let attachments = [];
  try {
    attachments = row.attachments_json ? JSON.parse(row.attachments_json) : [];
  } catch {
    attachments = [];
  }

  return {
    id: row.id,
    remoteId: row.remote_id ?? null,
    title: row.title,
    description: row.description || '',
    notes: row.notes || '',
    dueDate: row.due_date || '',
    priority: row.priority || 'Medium',
    category: row.category || 'Personal',
    status: row.status || 'pending',
    recurrence: row.recurrence || 'none',
    estimatedMinutes: row.estimated_minutes ?? 30,
    actualMinutes: row.actual_minutes ?? 0,
    attachments,
    subtasks: subtasks.map((st) => ({
      id: st.id,
      taskId: st.task_id,
      title: st.title,
      completed: Boolean(st.completed),
      createdAt: st.created_at,
    })),
    source: row.source || 'local',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    completedAt: row.completed_at || null,
  };
}

export const databaseService = {
  async init() {
    try {
      await getDb();
    } catch (error) {
      console.warn('[DatabaseService] Initialization warning:', error.message);
    }
  },

  async syncUserRecord(user) {
    if (!user?.id) return;
    try {
      const db = await getDb();
      if (!db) {
        const store = await getWebStore();
        const others = store.users.filter((u) => u.id !== user.id);
        store.users = [{ ...user, created_at: user.createdAt || new Date().toISOString() }, ...others];
        await saveWebStore(store);
        return;
      }

      await db.runAsync(
        'INSERT OR REPLACE INTO users (id, name, email, role, created_at) VALUES (?, ?, ?, ?, ?)',
        [user.id, user.name, user.email, user.role || 'Member', user.createdAt || new Date().toISOString()]
      );
    } catch (error) {
      console.warn('[DatabaseService] syncUserRecord failed:', error.message);
    }
  },

  async getTasksForUser(userId) {
    if (!userId) return [];
    const db = await getDb();
    if (!db) {
      const store = await getWebStore();
      const userTasks = store.tasks.filter((t) => t.userId === userId);
      return userTasks.map((t) => ({
        ...t,
        subtasks: store.subtasks.filter((s) => s.taskId === t.id),
      }));
    }

    const taskRows = await db.getAllAsync(
      'SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    const subtaskRows = await db.getAllAsync(
      'SELECT s.* FROM subtasks s INNER JOIN tasks t ON s.task_id = t.id WHERE t.user_id = ?',
      [userId]
    );

    const subtasksByTask = {};
    for (const st of subtaskRows) {
      if (!subtasksByTask[st.task_id]) subtasksByTask[st.task_id] = [];
      subtasksByTask[st.task_id].push(st);
    }

    return taskRows.map((row) => mapTaskRow(row, subtasksByTask[row.id] || []));
  },

  async upsertTask(userId, task) {
    if (!userId || !task?.id) return;
    const db = await getDb();
    if (!db) {
      const store = await getWebStore();
      const idx = store.tasks.findIndex((t) => t.id === task.id);
      const record = { ...task, userId };
      if (idx >= 0) store.tasks[idx] = record;
      else store.tasks.unshift(record);
      await saveWebStore(store);
      return;
    }

    await db.runAsync(
      `INSERT OR REPLACE INTO tasks (
        id, user_id, remote_id, title, description, notes, due_date,
        priority, category, status, recurrence, estimated_minutes,
        actual_minutes, attachments_json, source, created_at, updated_at, completed_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        task.id,
        userId,
        task.remoteId ?? null,
        task.title,
        task.description || '',
        task.notes || '',
        task.dueDate || '',
        task.priority || 'Medium',
        task.category || 'Personal',
        task.status || 'pending',
        task.recurrence || 'none',
        task.estimatedMinutes ?? 30,
        task.actualMinutes ?? 0,
        JSON.stringify(task.attachments || []),
        task.source || 'local',
        task.createdAt || new Date().toISOString(),
        task.updatedAt || new Date().toISOString(),
        task.completedAt || null,
      ]
    );
  },

  async deleteTask(userId, taskId) {
    const db = await getDb();
    if (!db) {
      const store = await getWebStore();
      store.tasks = store.tasks.filter((t) => !(t.id === taskId && t.userId === userId));
      store.subtasks = store.subtasks.filter((s) => s.taskId !== taskId);
      await saveWebStore(store);
      return;
    }

    await db.runAsync('DELETE FROM subtasks WHERE task_id = ?', [taskId]);
    await db.runAsync('DELETE FROM tasks WHERE id = ? AND user_id = ?', [taskId, userId]);
  },

  async upsertSubtask(subtask) {
    const db = await getDb();
    if (!db) {
      const store = await getWebStore();
      const idx = store.subtasks.findIndex((s) => s.id === subtask.id);
      if (idx >= 0) store.subtasks[idx] = subtask;
      else store.subtasks.push(subtask);
      await saveWebStore(store);
      return;
    }

    await db.runAsync(
      'INSERT OR REPLACE INTO subtasks (id, task_id, title, completed, created_at) VALUES (?, ?, ?, ?, ?)',
      [subtask.id, subtask.taskId, subtask.title, subtask.completed ? 1 : 0, subtask.createdAt || new Date().toISOString()]
    );
  },

  async deleteSubtask(subtaskId) {
    const db = await getDb();
    if (!db) {
      const store = await getWebStore();
      store.subtasks = store.subtasks.filter((s) => s.id !== subtaskId);
      await saveWebStore(store);
      return;
    }

    await db.runAsync('DELETE FROM subtasks WHERE id = ?', [subtaskId]);
  },

  async migrateLegacyAsyncStorageTasks(userId) {
    if (!userId) return [];
    const existingInDb = await this.getTasksForUser(userId);
    if (existingInDb.length > 0) {
      return existingInDb;
    }

    const legacyTasks = await storageService.getUserTasks(userId);
    if (Array.isArray(legacyTasks) && legacyTasks.length > 0) {
      for (const task of legacyTasks) {
        await this.upsertTask(userId, {
          ...task,
          recurrence: task.recurrence || 'none',
          estimatedMinutes: task.estimatedMinutes ?? 30,
          actualMinutes: task.actualMinutes ?? 0,
          notes: task.notes || '',
          attachments: task.attachments || [],
          subtasks: task.subtasks || [],
        });
      }
      return this.getTasksForUser(userId);
    }

    return null;
  },

  // Habits
  async getHabits(userId) {
    if (!userId) return [];
    const db = await getDb();
    if (!db) {
      const store = await getWebStore();
      return store.habits.filter((h) => h.userId === userId);
    }

    const rows = await db.getAllAsync('SELECT * FROM habits WHERE user_id = ? ORDER BY created_at DESC', [userId]);
    return rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      title: r.title,
      frequency: r.frequency || 'daily',
      streak: r.streak || 0,
      bestStreak: r.best_streak || 0,
      completedDates: JSON.parse(r.completed_dates_json || '[]'),
      createdAt: r.created_at,
    }));
  },

  async upsertHabit(userId, habit) {
    const db = await getDb();
    if (!db) {
      const store = await getWebStore();
      const idx = store.habits.findIndex((h) => h.id === habit.id);
      const record = { ...habit, userId };
      if (idx >= 0) store.habits[idx] = record;
      else store.habits.unshift(record);
      await saveWebStore(store);
      return;
    }

    await db.runAsync(
      `INSERT OR REPLACE INTO habits (id, user_id, title, frequency, streak, best_streak, completed_dates_json, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        habit.id,
        userId,
        habit.title,
        habit.frequency || 'daily',
        habit.streak || 0,
        habit.bestStreak || 0,
        JSON.stringify(habit.completedDates || []),
        habit.createdAt || new Date().toISOString(),
      ]
    );
  },

  async deleteHabit(userId, habitId) {
    const db = await getDb();
    if (!db) {
      const store = await getWebStore();
      store.habits = store.habits.filter((h) => !(h.id === habitId && h.userId === userId));
      await saveWebStore(store);
      return;
    }
    await db.runAsync('DELETE FROM habits WHERE id = ? AND user_id = ?', [habitId, userId]);
  },

  // Focus Sessions
  async getFocusSessions(userId) {
    if (!userId) return [];
    const db = await getDb();
    if (!db) {
      const store = await getWebStore();
      return store.focus_sessions.filter((f) => f.userId === userId);
    }

    const rows = await db.getAllAsync(
      'SELECT * FROM focus_sessions WHERE user_id = ? ORDER BY completed_at DESC',
      [userId]
    );
    return rows.map((r) => ({
      id: r.id,
      userId: r.user_id,
      taskId: r.task_id,
      taskTitle: r.task_title,
      mode: r.mode,
      durationMinutes: r.duration_minutes,
      completedAt: r.completed_at,
      dateISO: r.date_iso,
    }));
  },

  async addFocusSession(userId, session) {
    const db = await getDb();
    if (!db) {
      const store = await getWebStore();
      store.focus_sessions.unshift({ ...session, userId });
      await saveWebStore(store);
      return;
    }

    await db.runAsync(
      `INSERT INTO focus_sessions (id, user_id, task_id, task_title, mode, duration_minutes, completed_at, date_iso)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        session.id,
        userId,
        session.taskId || null,
        session.taskTitle || 'General Focus',
        session.mode || 'focus',
        session.durationMinutes,
        session.completedAt,
        session.dateISO,
      ]
    );
  },

  // Student Mode (Subjects & Study Sessions/Assignments/Exams)
  async getStudyData(userId) {
    if (!userId) return { subjects: [], items: [] };
    const db = await getDb();
    if (!db) {
      const store = await getWebStore();
      return {
        subjects: store.study_subjects.filter((s) => s.userId === userId),
        items: store.study_sessions.filter((s) => s.userId === userId),
      };
    }

    const subjects = await db.getAllAsync(
      'SELECT * FROM study_subjects WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    const items = await db.getAllAsync(
      'SELECT * FROM study_sessions WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );

    return {
      subjects: subjects.map((s) => ({
        id: s.id,
        name: s.name,
        color: s.color || '#A78BFA',
        targetHours: s.target_hours || 10,
        createdAt: s.created_at,
      })),
      items: items.map((i) => ({
        id: i.id,
        subjectId: i.subject_id,
        title: i.title,
        kind: i.kind || 'assignment',
        dueDate: i.due_date || '',
        durationMinutes: i.duration_minutes || 0,
        completed: Boolean(i.completed),
        dateISO: i.date_iso || '',
        createdAt: i.created_at,
      })),
    };
  },

  async upsertStudySubject(userId, subject) {
    const db = await getDb();
    if (!db) {
      const store = await getWebStore();
      const idx = store.study_subjects.findIndex((s) => s.id === subject.id);
      const record = { ...subject, userId };
      if (idx >= 0) store.study_subjects[idx] = record;
      else store.study_subjects.unshift(record);
      await saveWebStore(store);
      return;
    }

    await db.runAsync(
      'INSERT OR REPLACE INTO study_subjects (id, user_id, name, color, target_hours, created_at) VALUES (?, ?, ?, ?, ?, ?)',
      [subject.id, userId, subject.name, subject.color || '#A78BFA', subject.targetHours || 10, subject.createdAt]
    );
  },

  async upsertStudyItem(userId, item) {
    const db = await getDb();
    if (!db) {
      const store = await getWebStore();
      const idx = store.study_sessions.findIndex((s) => s.id === item.id);
      const record = { ...item, userId };
      if (idx >= 0) store.study_sessions[idx] = record;
      else store.study_sessions.unshift(record);
      await saveWebStore(store);
      return;
    }

    await db.runAsync(
      `INSERT OR REPLACE INTO study_sessions
       (id, user_id, subject_id, title, kind, due_date, duration_minutes, completed, date_iso, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.id,
        userId,
        item.subjectId,
        item.title,
        item.kind || 'assignment',
        item.dueDate || '',
        item.durationMinutes || 0,
        item.completed ? 1 : 0,
        item.dateISO || '',
        item.createdAt || new Date().toISOString(),
      ]
    );
  },

  // Achievements & Notifications
  async getAchievements(userId) {
    if (!userId) return [];
    const db = await getDb();
    if (!db) {
      const store = await getWebStore();
      return store.achievements.filter((a) => a.userId === userId);
    }

    const rows = await db.getAllAsync('SELECT * FROM achievements WHERE user_id = ?', [userId]);
    return rows.map((r) => ({
      id: r.id,
      badgeId: r.badge_id,
      xpAwarded: r.xp_awarded,
      unlockedAt: r.unlocked_at,
    }));
  },

  async unlockAchievement(userId, badgeId, xpAwarded) {
    const db = await getDb();
    const record = {
      id: `${userId}-${badgeId}`,
      userId,
      badgeId,
      xpAwarded,
      unlockedAt: new Date().toISOString(),
    };

    if (!db) {
      const store = await getWebStore();
      if (!store.achievements.some((a) => a.id === record.id)) {
        store.achievements.push(record);
        await saveWebStore(store);
      }
      return record;
    }

    await db.runAsync(
      'INSERT OR IGNORE INTO achievements (id, user_id, badge_id, xp_awarded, unlocked_at) VALUES (?, ?, ?, ?, ?)',
      [record.id, userId, badgeId, xpAwarded, record.unlockedAt]
    );
    return record;
  },

  async logNotification(userId, entry) {
    const db = await getDb();
    if (!db) {
      const store = await getWebStore();
      store.notifications.unshift({ ...entry, userId });
      await saveWebStore(store);
      return;
    }

    await db.runAsync(
      'INSERT OR REPLACE INTO notifications (id, user_id, task_id, title, scheduled_for, notification_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [
        entry.id,
        userId,
        entry.taskId || null,
        entry.title,
        entry.scheduledFor || '',
        entry.notificationId || '',
        entry.createdAt || new Date().toISOString(),
      ]
    );
  },
};
