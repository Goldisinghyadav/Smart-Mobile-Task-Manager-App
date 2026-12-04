/**
 * Domain constants for TaskFlow Pro: categories, priorities, statuses,
 * recurrence options, achievement badges, storage keys, and API configuration.
 */

export const CATEGORIES = [
  { id: 'Personal', label: 'Personal', icon: 'person-outline', color: '#A78BFA', bg: 'rgba(167, 139, 250, 0.18)' },
  { id: 'Work', label: 'Work', icon: 'briefcase-outline', color: '#38BDF8', bg: 'rgba(56, 189, 248, 0.18)' },
  { id: 'Study', label: 'Study', icon: 'book-outline', color: '#C084FC', bg: 'rgba(192, 132, 252, 0.18)' },
  { id: 'Shopping', label: 'Shopping', icon: 'cart-outline', color: '#FBBF24', bg: 'rgba(251, 191, 36, 0.18)' },
  { id: 'Other', label: 'Other', icon: 'grid-outline', color: '#94A3B8', bg: 'rgba(148, 163, 184, 0.18)' },
];

export const PRIORITIES = [
  { id: 'High', label: 'High', color: '#F87171', bg: 'rgba(248, 113, 113, 0.18)', icon: 'alert-circle-outline' },
  { id: 'Medium', label: 'Medium', color: '#FBBF24', bg: 'rgba(251, 191, 36, 0.18)', icon: 'remove-circle-outline' },
  { id: 'Low', label: 'Low', color: '#34D399', bg: 'rgba(52, 211, 153, 0.18)', icon: 'checkmark-circle-outline' },
];

export const TASK_STATUSES = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
};

export const RECURRENCE_OPTIONS = [
  { id: 'none', label: 'One-time' },
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];

export const ACHIEVEMENT_BADGES = [
  { id: 'first_task', title: 'First Step', description: 'Complete your first task', icon: 'ribbon-outline', xp: 50 },
  { id: 'five_tasks', title: 'Momentum', description: 'Complete 5 tasks', icon: 'flash-outline', xp: 100 },
  { id: 'first_focus', title: 'Deep Worker', description: 'Finish a Pomodoro focus session', icon: 'timer-outline', xp: 75 },
  { id: 'habit_streak_3', title: 'Consistent', description: 'Reach a 3-day habit streak', icon: 'flame-outline', xp: 120 },
  { id: 'level_3', title: 'Pro Achiever', description: 'Reach Productivity Level 3', icon: 'trophy-outline', xp: 200 },
];

export const STORAGE_KEYS = {
  AUTH_SESSION: '@taskflow_auth_session',
  LOCAL_USERS: '@taskflow_local_users',
  TASKS: '@taskflow_tasks',
  SETTINGS: '@taskflow_settings',
};

export const API_CONFIG = {
  BASE_URL: 'https://jsonplaceholder.typicode.com',
  TIMEOUT_MS: 8000,
  SAMPLE_LIMIT: 8,
};

export const getCategoryMeta = (categoryName) =>
  CATEGORIES.find((cat) => cat.id === categoryName) || CATEGORIES[CATEGORIES.length - 1];

export const getPriorityMeta = (priorityName) =>
  PRIORITIES.find((p) => p.id === priorityName) || PRIORITIES[1];
