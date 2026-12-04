/**
 * TaskContext (TaskFlow Pro)
 *
 * Manages tasks, subtasks, recurrence, time tracking, Expo SQLite persistence,
 * legacy AsyncStorage migration, REST API synchronization (JSONPlaceholder),
 * and real-time offline detection (NetInfo).
 */

import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { TASK_STATUSES } from '../constants/taskConstants';
import { useAuth } from '../hooks/useAuth';
import { apiService } from '../services/apiService';
import { databaseService } from '../services/databaseService';
import { storageService } from '../services/storageService';
import { getOffsetDateISO, parseISODate, toISODate } from '../utils/dateUtils';

export const TaskContext = createContext(null);

const DEFAULT_LOCAL_TASKS = [
  {
    id: 'local-welcome-1',
    title: 'Review TaskFlow Pro architecture for interview',
    description: 'Walk through Expo SQLite tables, Pomodoro timer, Kanban board, and REST API CRUD.',
    notes: 'Highlight separation of databaseService, apiService, and UI screens.',
    dueDate: getOffsetDateISO(0),
    priority: 'High',
    category: 'Study',
    status: TASK_STATUSES.IN_PROGRESS,
    recurrence: 'none',
    estimatedMinutes: 45,
    actualMinutes: 15,
    attachments: [],
    subtasks: [
      { id: 'sub-1', taskId: 'local-welcome-1', title: 'Inspect SQLite schema', completed: true, createdAt: new Date().toISOString() },
      { id: 'sub-2', taskId: 'local-welcome-1', title: 'Test Pomodoro focus session', completed: false, createdAt: new Date().toISOString() },
    ],
    source: 'local',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    completedAt: null,
  },
];

function computeNextRecurrenceDate(dueDateISO, recurrence) {
  const base = parseISODate(dueDateISO) || new Date();
  if (recurrence === 'daily') base.setDate(base.getDate() + 1);
  else if (recurrence === 'weekly') base.setDate(base.getDate() + 7);
  else if (recurrence === 'monthly') base.setMonth(base.getMonth() + 1);
  return toISODate(base);
}

export function TaskProvider({ children }) {
  const { user } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [apiError, setApiError] = useState(null);
  const [storageError, setStorageError] = useState(null);
  const [lastSyncInfo, setLastSyncInfo] = useState(null);
  const [isOffline, setIsOffline] = useState(false);
  const [settings, setSettings] = useState({
    confirmBeforeDelete: true,
    autoSyncOnLogin: true,
  });

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const offline = state.isConnected === false || state.isInternetReachable === false;
      setIsOffline(offline);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    storageService
      .getSettings()
      .then((saved) => {
        if (saved) setSettings(saved);
      })
      .catch((err) => setStorageError(err.message));
  }, []);

  const persistTaskToDb = useCallback(
    async (task) => {
      if (!user?.id) return;
      try {
        setStorageError(null);
        await databaseService.upsertTask(user.id, task);
      } catch (error) {
        setStorageError(error.message);
      }
    },
    [user?.id]
  );

  const syncFromApi = useCallback(
    async ({ replaceApiTasks = false } = {}) => {
      if (!user?.id) return { ok: false, message: 'No active user session.' };

      setIsSyncing(true);
      setApiError(null);
      try {
        const result = await apiService.fetchSampleTasks();
        if (result.isEmpty) {
          setLastSyncInfo(result.message);
          return { ok: true, message: result.message };
        }

        const normalizedIncoming = result.tasks.map((t) => ({
          ...t,
          notes: t.notes || '',
          recurrence: 'none',
          estimatedMinutes: 30,
          actualMinutes: 0,
          attachments: [],
          subtasks: [],
          completedAt: t.status === TASK_STATUSES.COMPLETED ? new Date().toISOString() : null,
        }));

        setTasks((prev) => {
          const existingLocal = prev.filter((t) => t.source !== 'api');
          const existingIds = new Set(prev.map((t) => t.id));
          const incoming = replaceApiTasks
            ? normalizedIncoming
            : normalizedIncoming.filter((t) => !existingIds.has(t.id));

          incoming.forEach((task) => {
            databaseService.upsertTask(user.id, task).catch(() => {});
          });

          return replaceApiTasks ? [...existingLocal, ...incoming] : [...prev, ...incoming];
        });

        setLastSyncInfo(result.message);
        return { ok: true, message: result.message };
      } catch (error) {
        setApiError(error.message);
        return { ok: false, message: error.message };
      } finally {
        setIsSyncing(false);
      }
    },
    [user?.id]
  );

  useEffect(() => {
    let isMounted = true;

    async function loadUserTasks() {
      if (!user?.id) {
        setTasks([]);
        setApiError(null);
        setLastSyncInfo(null);
        return;
      }

      setIsLoading(true);
      setApiError(null);
      setStorageError(null);

      try {
        await databaseService.init();
        await databaseService.syncUserRecord(user);

        const migratedOrExisting = await databaseService.migrateLegacyAsyncStorageTasks(user.id);
        if (!isMounted) return;

        if (migratedOrExisting !== null) {
          setTasks(migratedOrExisting);
        } else {
          for (const starter of DEFAULT_LOCAL_TASKS) {
            await databaseService.upsertTask(user.id, starter);
            for (const sub of starter.subtasks || []) {
              await databaseService.upsertSubtask(sub);
            }
          }
          setTasks(DEFAULT_LOCAL_TASKS);

          if (settings.autoSyncOnLogin) {
            try {
              const apiResult = await apiService.fetchSampleTasks();
              if (isMounted && !apiResult.isEmpty) {
                const normalized = apiResult.tasks.map((t) => ({
                  ...t,
                  notes: '',
                  recurrence: 'none',
                  estimatedMinutes: 30,
                  actualMinutes: 0,
                  attachments: [],
                  subtasks: [],
                  completedAt: t.status === TASK_STATUSES.COMPLETED ? new Date().toISOString() : null,
                }));
                for (const t of normalized) {
                  await databaseService.upsertTask(user.id, t);
                }
                setTasks([...DEFAULT_LOCAL_TASKS, ...normalized]);
                setLastSyncInfo(apiResult.message);
              }
            } catch (apiErr) {
              if (isMounted) setApiError(apiErr.message);
            }
          }
        }
      } catch (err) {
        if (isMounted) setStorageError(err.message);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    loadUserTasks();
    return () => {
      isMounted = false;
    };
  }, [user?.id, user, settings.autoSyncOnLogin]);

  const addTask = useCallback(
    async (taskInput) => {
      const now = new Date().toISOString();
      const newTaskId = `local-${Date.now()}`;
      const subtasks = (taskInput.subtasks || []).map((st, idx) => ({
        id: st.id || `sub-${Date.now()}-${idx}`,
        taskId: newTaskId,
        title: st.title,
        completed: Boolean(st.completed),
        createdAt: now,
      }));

      const newTask = {
        id: newTaskId,
        title: taskInput.title.trim(),
        description: (taskInput.description || '').trim(),
        notes: (taskInput.notes || '').trim(),
        dueDate: taskInput.dueDate || getOffsetDateISO(0),
        priority: taskInput.priority || 'Medium',
        category: taskInput.category || 'Personal',
        status: taskInput.status || TASK_STATUSES.PENDING,
        recurrence: taskInput.recurrence || 'none',
        estimatedMinutes: Number(taskInput.estimatedMinutes) || 30,
        actualMinutes: Number(taskInput.actualMinutes) || 0,
        attachments: taskInput.attachments || [],
        subtasks,
        source: 'local',
        createdAt: now,
        updatedAt: now,
        completedAt: taskInput.status === TASK_STATUSES.COMPLETED ? now : null,
      };

      setTasks((prev) => [newTask, ...prev]);
      await persistTaskToDb(newTask);
      for (const st of subtasks) {
        await databaseService.upsertSubtask(st).catch(() => {});
      }

      const apiResponse = await apiService.createRemoteTask(newTask);
      if (apiResponse.synced) {
        setLastSyncInfo(
          `Saved in SQLite & POST /todos succeeded (HTTP ${apiResponse.status}, demo ID ${apiResponse.remoteId}).`
        );
      } else {
        setLastSyncInfo('Saved locally in SQLite (offline / API unreachable).');
      }

      return newTask;
    },
    [persistTaskToDb]
  );

  const updateTask = useCallback(
    async (taskId, updates) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return null;

      const now = new Date().toISOString();
      const nextStatus = updates.status ?? target.status;
      const completedAt =
        nextStatus === TASK_STATUSES.COMPLETED
          ? target.completedAt || now
          : null;

      const updatedTask = {
        ...target,
        ...updates,
        updatedAt: now,
        completedAt,
      };

      setTasks((prev) => prev.map((t) => (t.id === taskId ? updatedTask : t)));
      await persistTaskToDb(updatedTask);

      // Spawn next occurrence if a recurring task was just completed
      if (
        target.status !== TASK_STATUSES.COMPLETED &&
        nextStatus === TASK_STATUSES.COMPLETED &&
        updatedTask.recurrence &&
        updatedTask.recurrence !== 'none'
      ) {
        const nextDue = computeNextRecurrenceDate(updatedTask.dueDate, updatedTask.recurrence);
        await addTask({
          title: updatedTask.title,
          description: updatedTask.description,
          notes: updatedTask.notes,
          dueDate: nextDue,
          priority: updatedTask.priority,
          category: updatedTask.category,
          status: TASK_STATUSES.PENDING,
          recurrence: updatedTask.recurrence,
          estimatedMinutes: updatedTask.estimatedMinutes,
        });
      }

      const apiResponse = await apiService.updateRemoteTask(updatedTask);
      if (apiResponse.synced) {
        setLastSyncInfo(`Updated in SQLite & PATCH /todos succeeded (HTTP ${apiResponse.status}).`);
      } else {
        setLastSyncInfo('Updated locally in SQLite (offline / API unreachable).');
      }

      return updatedTask;
    },
    [tasks, persistTaskToDb, addTask]
  );

  const toggleTaskStatus = useCallback(
    async (taskId) => {
      const target = tasks.find((t) => t.id === taskId);
      if (!target) return;
      const nextStatus =
        target.status === TASK_STATUSES.COMPLETED
          ? TASK_STATUSES.PENDING
          : TASK_STATUSES.COMPLETED;
      return updateTask(taskId, { status: nextStatus });
    },
    [tasks, updateTask]
  );

  const deleteTask = useCallback(
    async (taskId) => {
      const target = tasks.find((t) => t.id === taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      if (user?.id) {
        await databaseService.deleteTask(user.id, taskId).catch((err) => setStorageError(err.message));
      }

      if (target) {
        const apiResponse = await apiService.deleteRemoteTask(target);
        if (apiResponse.synced) {
          setLastSyncInfo(`Deleted from SQLite & DELETE /todos succeeded (HTTP ${apiResponse.status}).`);
        } else {
          setLastSyncInfo('Deleted locally from SQLite.');
        }
      }
    },
    [tasks, user?.id]
  );

  // Subtasks CRUD
  const addSubtask = useCallback(async (taskId, title) => {
    const trimmed = (title || '').trim();
    if (!trimmed) return;
    const subtask = {
      id: `sub-${Date.now()}`,
      taskId,
      title: trimmed,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId ? { ...t, subtasks: [...(t.subtasks || []), subtask] } : t
      )
    );
    await databaseService.upsertSubtask(subtask).catch(() => {});
  }, []);

  const toggleSubtask = useCallback(
    async (taskId, subtaskId) => {
      let updatedSub = null;
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          const nextSubs = (t.subtasks || []).map((s) => {
            if (s.id !== subtaskId) return s;
            updatedSub = { ...s, completed: !s.completed };
            return updatedSub;
          });
          return { ...t, subtasks: nextSubs };
        })
      );
      if (updatedSub) {
        await databaseService.upsertSubtask(updatedSub).catch(() => {});
      }
    },
    []
  );

  const deleteSubtask = useCallback(async (taskId, subtaskId) => {
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? { ...t, subtasks: (t.subtasks || []).filter((s) => s.id !== subtaskId) }
          : t
      )
    );
    await databaseService.deleteSubtask(subtaskId).catch(() => {});
  }, []);

  const clearCompletedTasks = useCallback(async () => {
    const completedIds = tasks
      .filter((t) => t.status === TASK_STATUSES.COMPLETED)
      .map((t) => t.id);

    setTasks((prev) => prev.filter((t) => t.status !== TASK_STATUSES.COMPLETED));
    if (user?.id) {
      for (const id of completedIds) {
        await databaseService.deleteTask(user.id, id).catch(() => {});
      }
    }
    setLastSyncInfo('Cleared completed tasks from SQLite.');
  }, [tasks, user?.id]);

  const updateSettings = useCallback(async (partialSettings) => {
    setSettings((prev) => {
      const next = { ...prev, ...partialSettings };
      storageService.saveSettings(next).catch((err) => setStorageError(err.message));
      return next;
    });
  }, []);

  const value = useMemo(
    () => ({
      tasks,
      isLoading,
      isSyncing,
      apiError,
      storageError,
      lastSyncInfo,
      isOffline,
      settings,
      addTask,
      updateTask,
      toggleTaskStatus,
      deleteTask,
      addSubtask,
      toggleSubtask,
      deleteSubtask,
      syncFromApi,
      clearCompletedTasks,
      updateSettings,
    }),
    [
      tasks,
      isLoading,
      isSyncing,
      apiError,
      storageError,
      lastSyncInfo,
      isOffline,
      settings,
      addTask,
      updateTask,
      toggleTaskStatus,
      deleteTask,
      addSubtask,
      toggleSubtask,
      deleteSubtask,
      syncFromApi,
      clearCompletedTasks,
      updateSettings,
    ]
  );

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}
