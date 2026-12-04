/**
 * Date utility helpers for TaskFlow.
 * Uses YYYY-MM-DD strings for due dates so they serialize cleanly in AsyncStorage.
 */

export function getTodayISO() {
  return toISODate(new Date());
}

export function getOffsetDateISO(daysFromToday = 0) {
  const date = new Date();
  date.setDate(date.getDate() + daysFromToday);
  return toISODate(date);
}

export function toISODate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseISODate(isoString) {
  if (!isoString || !/^\d{4}-\d{2}-\d{2}$/.test(isoString)) {
    return null;
  }
  const [year, month, day] = isoString.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function isToday(isoString) {
  return isoString === getTodayISO();
}

export function isOverdue(isoString, status) {
  if (!isoString || status === 'completed') return false;
  return isoString < getTodayISO();
}

export function isUpcoming(isoString) {
  if (!isoString) return false;
  return isoString > getTodayISO();
}

export function formatDisplayDate(isoString) {
  if (!isoString) return 'No due date';
  const today = getTodayISO();
  const tomorrow = getOffsetDateISO(1);
  const yesterday = getOffsetDateISO(-1);

  if (isoString === today) return 'Today';
  if (isoString === tomorrow) return 'Tomorrow';
  if (isoString === yesterday) return 'Yesterday';

  const parsed = parseISODate(isoString);
  if (!parsed) return isoString;

  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}
