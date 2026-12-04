/**
 * Local Authentication Service
 *
 * NOTE: This module implements local, device-only authentication using
 * AsyncStorage so the app works standalone and offline for demonstration.
 * It is NOT a substitute for a secure production backend (which would use
 * HTTPS, salted password hashing on a server, and JWT/OAuth tokens).
 */

import { storageService } from './storageService';

const DEMO_USER = {
  id: 'user-demo-1',
  name: 'Alex Morgan',
  email: 'demo@taskflow.app',
  password: 'password123',
  role: 'Productive Member',
  createdAt: '2026-01-15T09:00:00.000Z',
};

async function ensureDemoUserExists() {
  const users = await storageService.getLocalUsers();
  const hasDemo = users.some((u) => u.email.toLowerCase() === DEMO_USER.email);
  if (!hasDemo) {
    await storageService.saveLocalUsers([DEMO_USER, ...users]);
  }
}

function sanitizeUser(user) {
  const { password: _removed, ...safeUser } = user;
  return safeUser;
}

export const authService = {
  DEMO_CREDENTIALS: {
    email: DEMO_USER.email,
    password: DEMO_USER.password,
  },

  async restoreSession() {
    await ensureDemoUserExists();
    return storageService.getSession();
  },

  async login(email, password) {
    await ensureDemoUserExists();
    const users = await storageService.getLocalUsers();
    const normalizedEmail = email.trim().toLowerCase();

    const matchedUser = users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!matchedUser || matchedUser.password !== password) {
      throw new Error('Invalid email or password. Try demo@taskflow.app / password123.');
    }

    const safeUser = sanitizeUser(matchedUser);
    await storageService.saveSession(safeUser);
    return safeUser;
  },

  async register({ name, email, password }) {
    await ensureDemoUserExists();
    const users = await storageService.getLocalUsers();
    const normalizedEmail = email.trim().toLowerCase();

    const exists = users.some((u) => u.email.toLowerCase() === normalizedEmail);
    if (exists) {
      throw new Error('An account with this email already exists.');
    }

    const newUser = {
      id: `user-${Date.now()}`,
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'TaskFlow Member',
      createdAt: new Date().toISOString(),
    };

    await storageService.saveLocalUsers([...users, newUser]);
    const safeUser = sanitizeUser(newUser);
    await storageService.saveSession(safeUser);
    return safeUser;
  },

  async resetPassword(email, newPassword) {
    await ensureDemoUserExists();
    const users = await storageService.getLocalUsers();
    const normalizedEmail = email.trim().toLowerCase();

    const index = users.findIndex((u) => u.email.toLowerCase() === normalizedEmail);
    if (index === -1) {
      throw new Error('No local account found with that email address.');
    }

    const updatedUsers = [...users];
    updatedUsers[index] = {
      ...updatedUsers[index],
      password: newPassword,
    };

    await storageService.saveLocalUsers(updatedUsers);
    return true;
  },

  async logout() {
    await storageService.clearSession();
  },
};
