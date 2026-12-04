/**
 * Pure helper functions for task statistics, filtering, and sorting.
 * Separating these from UI components keeps screens clean and predictable.
 */

import { TASK_STATUSES } from '../constants/taskConstants.js';
import { isOverdue, isToday, isUpcoming } from './dateUtils.js';

const PRIORITY_WEIGHT = {
  High: 3,
  Medium: 2,
  Low: 1,
};

export function computeTaskStats(tasks = []) {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.status === TASK_STATUSES.COMPLETED).length;
  const pending = total - completed;
  const overdue = tasks.filter((t) => isOverdue(t.dueDate, t.status)).length;
  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  return { total, completed, pending, overdue, completionRate };
}

export function getTodayTasks(tasks = []) {
  return tasks
    .filter((t) => isToday(t.dueDate))
    .sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === TASK_STATUSES.PENDING ? -1 : 1;
      }
      return (PRIORITY_WEIGHT[b.priority] || 0) - (PRIORITY_WEIGHT[a.priority] || 0);
    });
}

export function getUpcomingTasks(tasks = []) {
  return tasks
    .filter((t) => t.status === TASK_STATUSES.PENDING && isUpcoming(t.dueDate))
    .sort((a, b) => (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31'));
}

export function filterAndSortTasks(
  tasks = [],
  {
    searchQuery = '',
    category = 'All',
    priority = 'All',
    status = 'All',
    sortOrder = 'asc', // 'asc' = earliest due date first, 'desc' = latest first
  } = {}
) {
  const query = searchQuery.trim().toLowerCase();

  const filtered = tasks.filter((task) => {
    const matchesSearch =
      !query ||
      task.title.toLowerCase().includes(query) ||
      (task.description && task.description.toLowerCase().includes(query));

    const matchesCategory = category === 'All' || task.category === category;
    const matchesPriority = priority === 'All' || task.priority === priority;
    const matchesStatus = status === 'All' || task.status === status;

    return matchesSearch && matchesCategory && matchesPriority && matchesStatus;
  });

  return filtered.sort((a, b) => {
    const dateA = a.dueDate || '9999-12-31';
    const dateB = b.dueDate || '9999-12-31';
    return sortOrder === 'asc' ? dateA.localeCompare(dateB) : dateB.localeCompare(dateA);
  });
}
