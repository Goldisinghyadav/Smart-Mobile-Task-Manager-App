/**
 * Pure Productivity, Analytics, Gamification, and Rule-Based Assistant Helpers
 * Kept separate from UI so every calculation is deterministic and unit-testable.
 */

import { ACHIEVEMENT_BADGES, CATEGORIES, TASK_STATUSES } from '../constants/taskConstants.js';
import { getOffsetDateISO, getTodayISO, isOverdue, parseISODate, toISODate } from './dateUtils.js';

/**
 * Calculates current consecutive-day streak ending today or yesterday.
 */
export function calculateHabitStreak(completedDates = [], todayISO = getTodayISO()) {
  if (!Array.isArray(completedDates) || completedDates.length === 0) return 0;
  const dateSet = new Set(completedDates);

  let cursor = parseISODate(todayISO);
  if (!cursor) return 0;

  if (!dateSet.has(todayISO)) {
    // Allow streak to continue if yesterday was completed
    cursor.setDate(cursor.getDate() - 1);
    if (!dateSet.has(toISODate(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (dateSet.has(toISODate(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

/**
 * Computes total XP, current level, progress to next level, and eligible badges
 * from real user activity (tasks, habits, focus sessions).
 */
export function computeXPAndLevel(tasks = [], habits = [], focusSessions = []) {
  const completedTasks = tasks.filter((t) => t.status === TASK_STATUSES.COMPLETED).length;
  const habitCheckIns = habits.reduce((sum, h) => sum + (h.completedDates?.length || 0), 0);
  const focusCount = focusSessions.filter((s) => s.mode === 'focus').length;
  const maxStreak = habits.reduce((max, h) => Math.max(max, h.streak || 0), 0);

  const xp = completedTasks * 25 + habitCheckIns * 15 + focusCount * 30;
  const xpPerLevel = 150;
  const level = Math.floor(xp / xpPerLevel) + 1;
  const currentLevelXP = xp % xpPerLevel;
  const levelProgress = Math.round((currentLevelXP / xpPerLevel) * 100);

  const earnedBadgeIds = [];
  if (completedTasks >= 1) earnedBadgeIds.push('first_task');
  if (completedTasks >= 5) earnedBadgeIds.push('five_tasks');
  if (focusCount >= 1) earnedBadgeIds.push('first_focus');
  if (maxStreak >= 3) earnedBadgeIds.push('habit_streak_3');
  if (level >= 3) earnedBadgeIds.push('level_3');

  const badges = ACHIEVEMENT_BADGES.map((badge) => ({
    ...badge,
    unlocked: earnedBadgeIds.includes(badge.id),
  }));

  return {
    xp,
    level,
    currentLevelXP,
    xpPerLevel,
    levelProgress,
    completedTasks,
    habitCheckIns,
    focusCount,
    maxStreak,
    badges,
  };
}

/**
 * Computes real analytics from stored tasks and focus sessions.
 */
export function computeAnalytics(tasks = [], focusSessions = []) {
  const todayISO = getTodayISO();
  const completedTasks = tasks.filter((t) => t.status === TASK_STATUSES.COMPLETED);
  const pendingTasks = tasks.filter((t) => t.status !== TASK_STATUSES.COMPLETED);

  const completedToday = completedTasks.filter(
    (t) => (t.completedAt && t.completedAt.slice(0, 10) === todayISO) || t.dueDate === todayISO
  ).length;

  // Last 7 days completion trend
  const weeklyTrend = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const dateISO = getOffsetDateISO(offset);
    const parsed = parseISODate(dateISO);
    const dayLabel = parsed ? parsed.toLocaleDateString('en-US', { weekday: 'short' }) : dateISO;

    const count = completedTasks.filter((t) => {
      const doneDate = t.completedAt ? t.completedAt.slice(0, 10) : t.dueDate;
      return doneDate === dateISO;
    }).length;

    const focusMins = focusSessions
      .filter((s) => s.mode === 'focus' && s.dateISO === dateISO)
      .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);

    weeklyTrend.push({ dateISO, dayLabel, completedCount: count, focusMinutes: focusMins });
  }

  // Monthly performance (current YYYY-MM)
  const currentMonth = todayISO.slice(0, 7);
  const monthlyTasks = tasks.filter(
    (t) => (t.dueDate && t.dueDate.startsWith(currentMonth)) || (t.createdAt && t.createdAt.startsWith(currentMonth))
  );
  const monthlyCompleted = monthlyTasks.filter((t) => t.status === TASK_STATUSES.COMPLETED).length;
  const monthlyRate = monthlyTasks.length > 0 ? Math.round((monthlyCompleted / monthlyTasks.length) * 100) : 0;

  // Category distribution
  const categoryDistribution = CATEGORIES.map((cat) => {
    const total = tasks.filter((t) => t.category === cat.id).length;
    const done = completedTasks.filter((t) => t.category === cat.id).length;
    return {
      ...cat,
      total,
      completed: done,
      percent: tasks.length > 0 ? Math.round((total / tasks.length) * 100) : 0,
    };
  });

  // Focus analytics
  const focusOnly = focusSessions.filter((s) => s.mode === 'focus');
  const totalFocusMinutes = focusOnly.reduce((sum, s) => sum + (s.durationMinutes || 0), 0);
  const todayFocusMinutes = focusOnly
    .filter((s) => s.dateISO === todayISO)
    .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);

  // Most productive day in the last 7 days
  const bestDay = weeklyTrend.reduce(
    (best, day) => (day.completedCount > best.completedCount ? day : best),
    weeklyTrend[0] || { dayLabel: 'N/A', completedCount: 0 }
  );

  return {
    totalTasks: tasks.length,
    completedCount: completedTasks.length,
    pendingCount: pendingTasks.length,
    completedToday,
    weeklyTrend,
    monthlyTotal: monthlyTasks.length,
    monthlyCompleted,
    monthlyRate,
    categoryDistribution,
    totalFocusMinutes,
    todayFocusMinutes,
    totalFocusSessions: focusOnly.length,
    mostProductiveDay: bestDay.completedCount > 0 ? bestDay.dayLabel : 'No completions yet',
  };
}

/**
 * Rule-based Smart Productivity Assistant.
 * Designed with a clean interface so a future LLM API can replace or augment
 * these deterministic recommendations without touching UI components.
 */
export function generateAssistantInsights(tasks = [], focusSessions = []) {
  const todayISO = getTodayISO();
  const pending = tasks.filter((t) => t.status !== TASK_STATUSES.COMPLETED);
  const overdueTasks = pending.filter((t) => isOverdue(t.dueDate, t.status));

  const priorityScore = { High: 3, Medium: 2, Low: 1 };
  const ranked = [...pending].sort((a, b) => {
    const aOverdue = isOverdue(a.dueDate, a.status) ? 1 : 0;
    const bOverdue = isOverdue(b.dueDate, b.status) ? 1 : 0;
    if (aOverdue !== bOverdue) return bOverdue - aOverdue;

    const pDiff = (priorityScore[b.priority] || 0) - (priorityScore[a.priority] || 0);
    if (pDiff !== 0) return pDiff;

    return (a.dueDate || '9999-12-31').localeCompare(b.dueDate || '9999-12-31');
  });

  const topTask = ranked[0] || null;
  const largeTasks = pending.filter(
    (t) => (t.estimatedMinutes || 0) >= 60 && (!t.subtasks || t.subtasks.length === 0)
  );

  const todayFocusMins = focusSessions
    .filter((s) => s.mode === 'focus' && s.dateISO === todayISO)
    .reduce((sum, s) => sum + (s.durationMinutes || 0), 0);

  const scheduleSlots = ['09:00 AM', '11:00 AM', '02:00 PM', '04:30 PM'];
  const recommendedSchedule = ranked.slice(0, 4).map((task, idx) => ({
    slot: scheduleSlots[idx],
    task,
    duration: task.estimatedMinutes || 30,
  }));

  const summary =
    pending.length === 0
      ? 'You have zero pending tasks. Use Focus Mode or Habits to build momentum!'
      : `You have ${pending.length} pending ${pending.length === 1 ? 'task' : 'tasks'}${
          overdueTasks.length > 0 ? ` (${overdueTasks.length} overdue)` : ''
        } and ${todayFocusMins}m of focus logged today.`;

  return {
    summary,
    topTask,
    overdueTasks,
    largeTasks,
    recommendedSchedule,
  };
}

/**
 * Parses natural language like:
 * "Finish React Native assignment tomorrow high priority #Study 45m"
 */
export function parseNaturalLanguageTask(rawText = '') {
  const text = rawText.trim();
  if (!text) return null;

  let cleaned = text;
  let dueDate = getTodayISO();
  let priority = 'Medium';
  let category = 'Personal';
  let estimatedMinutes = 30;

  if (/\btomorrow\b/i.test(cleaned)) {
    dueDate = getOffsetDateISO(1);
    cleaned = cleaned.replace(/\btomorrow\b/gi, '');
  } else if (/\btoday\b/i.test(cleaned)) {
    dueDate = getTodayISO();
    cleaned = cleaned.replace(/\btoday\b/gi, '');
  } else if (/\bnext week\b/i.test(cleaned)) {
    dueDate = getOffsetDateISO(7);
    cleaned = cleaned.replace(/\bnext week\b/gi, '');
  }

  if (/\bhigh\s*priority\b|\burgent\b|\bhigh\b/i.test(cleaned)) {
    priority = 'High';
    cleaned = cleaned.replace(/\bhigh\s*priority\b|\burgent\b/gi, '');
  } else if (/\blow\s*priority\b|\blow\b/i.test(cleaned)) {
    priority = 'Low';
    cleaned = cleaned.replace(/\blow\s*priority\b/gi, '');
  }

  const categoryMatch = cleaned.match(/#(Personal|Work|Study|Shopping|Other)\b/i);
  if (categoryMatch) {
    const matched = categoryMatch[1].toLowerCase();
    category = CATEGORIES.find((c) => c.id.toLowerCase() === matched)?.id || 'Personal';
    cleaned = cleaned.replace(categoryMatch[0], '');
  } else if (/\bstudy\b|\bexam\b|\bassignment\b|\bhomework\b/i.test(cleaned)) {
    category = 'Study';
  } else if (/\bwork\b|\bmeeting\b|\bclient\b|\breport\b/i.test(cleaned)) {
    category = 'Work';
  } else if (/\bbuy\b|\bgrocer|\bshopping\b/i.test(cleaned)) {
    category = 'Shopping';
  }

  const durationMatch = cleaned.match(/\b(\d{1,3})\s*(m|min|mins|minutes)\b/i);
  if (durationMatch) {
    estimatedMinutes = Math.max(5, Math.min(480, Number(durationMatch[1])));
    cleaned = cleaned.replace(durationMatch[0], '');
  }

  const title = cleaned.replace(/\s+/g, ' ').trim() || text;

  return {
    title,
    dueDate,
    priority,
    category,
    estimatedMinutes,
  };
}
