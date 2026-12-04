/**
 * Form validation helpers for Authentication and Task forms.
 * Keeping validation logic in pure functions makes it easy to test and reuse.
 */

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateEmail(email) {
  const trimmed = (email || '').trim();
  if (!trimmed) {
    return 'Email address is required.';
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return 'Please enter a valid email address.';
  }
  return '';
}

export function validatePassword(password, minLength = 6) {
  if (!password) {
    return 'Password is required.';
  }
  if (password.length < minLength) {
    return `Password must be at least ${minLength} characters long.`;
  }
  return '';
}

export function validateName(name) {
  const trimmed = (name || '').trim();
  if (!trimmed) {
    return 'Full name is required.';
  }
  if (trimmed.length < 2) {
    return 'Name must be at least 2 characters.';
  }
  return '';
}

export function validateTaskForm({ title, dueDate }) {
  const errors = {};
  const trimmedTitle = (title || '').trim();

  if (!trimmedTitle) {
    errors.title = 'Task title is required.';
  } else if (trimmedTitle.length < 3) {
    errors.title = 'Task title must be at least 3 characters.';
  }

  if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate.trim())) {
    errors.dueDate = 'Use YYYY-MM-DD format (e.g. 2026-12-10).';
  }

  return errors;
}
