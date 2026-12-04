/**
 * TaskContext
 *
 * Central state manager for tasks, offline storage (AsyncStorage),
 * REST API synchronization (JSONPlaceholder), and network status (NetInfo).
 */

import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import NetInfo from '@react-native-community/netinfo';
import { TASK_STATUSES } from '../constants/taskConstants';
import { apiService } from '../services/apiService';
import { storageService } from '../services/storageService';
import { useAuth } from '../hooks/useAuth';
import { getOffsetDateISO } from '../utils/dateUtils';

export const TaskContext = createContext(null);

const DEFAULT_LOCAL_TASKS = [
  {
    id: 'local-welcome-1',
    title: 'Review TaskFlow features for interview',
    description: 'Walk through React Navigation, AsyncStorage offline persistence, and REST API CRUD.',
    dueDate: getOffsetDateISO(0),
    priority: 'High',
    category: 'Study',
    status: TASK_STATUSES.PENDING,
    source: 'local',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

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

  // Subscribe to device network connectivity changes
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      const offline = state.isConnected === false || state.isInternetReachable === false;
      setIsOffline(offline);
    });
    return () => unsubscribe();
  }, []);

  // Load app settings once on mount
  useEffect(() => {
    storageService
      .getSettings()
      .then((saved) => {
        if (saved) setSettings(saved);
      })
      .catch((err) => setStorageError(err.message));
  }, []);

  // Persist tasks to AsyncStorage whenever they change for the active user
  const persistTasks = useCallback(
    async (nextTasks) => {
      if (!user?.id) return;
      try {
        setStorageError(null);
        await storageService.saveUserTasks(user.id, nextTasks);
      } catch (error) {
        setStorageError(error.message);
      }
    },
    [user?.id]
  );

  // Fetch sample tasks from JSONPlaceholder and merge with local tasks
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

        setTasks((prev) => {
          const existingLocal = prev.filter((t) => t.source !== 'api');
          const existingIds = new Set(prev.map((t) => t.id));
          const incoming = replaceApiTasks
            ? result.tasks
            : result.tasks.filter((t) => !existingIds.has(t.id));

          const merged = replaceApiTasks ? [...existingLocal, ...incoming] : [...prev, ...incoming];
          persistTasks(merged);
          return merged;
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
    [user?.id, persistTasks]
  );

  // Load user's tasks from AsyncStorage on login; optionally seed from API on first visit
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
        const storedTasks = await storageService.getUserTasks(user.id);
        if (!isMounted) return;

        if (storedTasks !== null) {
          setTasks(storedTasks);
        } else {
          // First time this user opens TaskFlow: seed local starter task, then try API sync
          setTasks(DEFAULT_LOCAL_TASKS);
          await storageService.saveUserTasks(user.id, DEFAULT_LOCAL_TASKS);

          if (settings.autoSyncOnLogin) {
            try {
              const apiResult = await apiService.fetchSampleTasks();
              if (isMounted && !apiResult.isEmpty) {
                const combined = [...DEFAULT_LOCAL_TASKS, ...apiResult.tasks];
                setTasks(combined);
                await storageService.saveUserTasks(user.id, combined);
                setLastSyncInfo(apiResult.message);
              }
            } catch (apiErr) {
              if (isMounted) {
                setApiError(apiErr.message);
              }
            }
          }
        }
      } catch (err) {
        if (isMounted) {
          setStorageError(err.message);
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadUserTasks();
    return () => {
      isMounted = false;
    };
  }, [user?.id, settings.autoSyncOnLogin]);

  const addTask = useCallback(
    async (taskInput) => {
      const now = new Date().toISOString();
      const newTask = {
        id: `local-${Date.now()}`,
        title: taskInput.title.trim(),
        description: (taskInput.description || '').trim(),
        dueDate: taskInput.dueDate || getOffsetDateISO(0),
        priority: taskInput.priority || 'Medium',
        category: taskInput.category || 'Personal',
        status: taskInput.status || TASK_STATUSES.PENDING,
        source: 'local',
        createdAt: now,
        updatedAt: now,
      };

      // Optimistically update local state & AsyncStorage immediately (works offline!)
      setTasks((prev) => {
        const next = [newTask, ...prev];
        persistTasks(next);
        return next;
      });

      // Also demonstrate real POST request to JSONPlaceholder
      const apiResponse = await apiService.createRemoteTask(newTask);
      if (apiResponse.synced) {
        setLastSyncInfo(
          `Saved locally & POST /todos succeeded (HTTP ${apiResponse.status}, demo ID ${apiResponse.remoteId}).`
        );
      } else {
        setLastSyncInfo('Saved locally to AsyncStorage (offline / API unreachable).');
      }

      return newTask;
    },
    [persistTasks]
  );

  const updateTask = useCallback(
    async (taskId, updates) => {
      let updatedTaskRef = null;

      setTasks((prev) => {
        const next = prev.map((task) => {
          if (task.id !== taskId) return task;
          updatedTaskRef = {
            ...task,
            ...updates,
            updatedAt: new Date().toISOString(),
          };
          return updatedTaskRef;
        });
        persistTasks(next);
        return next;
      });

      if (updatedTaskRef) {
        const apiResponse = await apiService.updateRemoteTask(updatedTaskRef);
        if (apiResponse.synced) {
          setLastSyncInfo(`Updated locally & PATCH /todos succeeded (HTTP ${apiResponse.status}).`);
        } else {
          setLastSyncInfo('Updated locally in AsyncStorage (offline / API unreachable).');
        }
      }

      return updatedTaskRef;
    },
    [persistTasks]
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

      setTasks((prev) => {
        const next = prev.filter((t) => t.id !== taskId);
        persistTasks(next);
        return next;
      });

      if (target) {
        const apiResponse = await apiService.deleteRemoteTask(target);
        if (apiResponse.synced) {
          setLastSyncInfo(`Deleted locally & DELETE /todos succeeded (HTTP ${apiResponse.status}).`);
        } else {
          setLastSyncInfo('Deleted locally from AsyncStorage.');
        }
      }
    },
    [tasks, persistTasks]
  );

  const clearCompletedTasks = useCallback(async () => {
    setTasks((prev) => {
      const next = prev.filter((t) => t.status !== TASK_STATUSES.COMPLETED);
      persistTasks(next);
      return next;
    });
    setLastSyncInfo('Cleared completed tasks from local storage.');
  }, [persistTasks]);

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
      syncFromApi,
      clearCompletedTasks,
      updateSettings,
    ]
  );

  return <TaskContext.Provider value={value}>{children}</TaskContext.Provider>;
}
