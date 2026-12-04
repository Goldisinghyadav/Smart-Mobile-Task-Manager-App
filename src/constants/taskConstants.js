/**
 * Domain constants for TaskFlow: categories, priorities, statuses,
 * AsyncStorage keys, and REST API configuration.
 */

export const CATEGORIES = [
  { id: 'Personal', label: 'Personal', icon: 'person-outline', color: '#4F46E5', bg: '#EEF2FF' },
  { id: 'Work', label: 'Work', icon: 'briefcase-outline', color: '#0284C7', bg: '#E0F2FE' },
  { id: 'Study', label: 'Study', icon: 'book-outline', color: '#7C3AED', bg: '#F3E8FF' },
  { id: 'Shopping', label: 'Shopping', icon: 'cart-outline', color: '#D97706', bg: '#FEF3C7' },
  { id: 'Other', label: 'Other', icon: 'grid-outline', color: '#475569', bg: '#F1F5F9' },
];

export const PRIORITIES = [
  { id: 'High', label: 'High', color: '#EF4444', bg: '#FEF2F2', icon: 'alert-circle-outline' },
  { id: 'Medium', label: 'Medium', color: '#F59E0B', bg: '#FFFBEB', icon: 'remove-circle-outline' },
  { id: 'Low', label: 'Low', color: '#10B981', bg: '#ECFDF5', icon: 'checkmark-circle-outline' },
];

export const TASK_STATUSES = {
  PENDING: 'pending',
  COMPLETED: 'completed',
};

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
