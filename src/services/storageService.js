/**
 * AsyncStorage Service
 *
 * Wraps React Native AsyncStorage with JSON serialization and centralized error
 * handling so offline persistence works reliably across the app.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { STORAGE_KEYS } from '../constants/taskConstants';

async function getItem(key, fallback = null) {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  } catch (error) {
    console.warn(`[StorageService] Failed to read key "${key}":`, error.message);
    throw new Error(`Unable to read local storage (${key}).`);
  }
}

async function setItem(key, value) {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`[StorageService] Failed to write key "${key}":`, error.message);
    throw new Error(`Unable to save data locally (${key}).`);
  }
}

async function removeItem(key) {
  try {
    await AsyncStorage.removeItem(key);
  } catch (error) {
    console.warn(`[StorageService] Failed to remove key "${key}":`, error.message);
    throw new Error(`Unable to clear local storage (${key}).`);
  }
}

export const storageService = {
  // Auth session
  getSession: () => getItem(STORAGE_KEYS.AUTH_SESSION, null),
  saveSession: (user) => setItem(STORAGE_KEYS.AUTH_SESSION, user),
  clearSession: () => removeItem(STORAGE_KEYS.AUTH_SESSION),

  // Local registered users store
  getLocalUsers: () => getItem(STORAGE_KEYS.LOCAL_USERS, []),
  saveLocalUsers: (users) => setItem(STORAGE_KEYS.LOCAL_USERS, users),

  // Tasks (scoped per user id)
  async getUserTasks(userId) {
    const allTasksByUser = await getItem(STORAGE_KEYS.TASKS, {});
    return Array.isArray(allTasksByUser[userId]) ? allTasksByUser[userId] : null;
  },

  async saveUserTasks(userId, tasks) {
    const allTasksByUser = (await getItem(STORAGE_KEYS.TASKS, {})) || {};
    allTasksByUser[userId] = tasks;
    await setItem(STORAGE_KEYS.TASKS, allTasksByUser);
  },

  // App settings
  getSettings: () =>
    getItem(STORAGE_KEYS.SETTINGS, {
      confirmBeforeDelete: true,
      autoSyncOnLogin: true,
    }),
  saveSettings: (settings) => setItem(STORAGE_KEYS.SETTINGS, settings),
};
