/**
 * AuthContext
 *
 * Manages the authenticated user state across the entire app using React Context
 * and Hooks (useState, useEffect, useCallback, useMemo).
 */

import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { authService } from '../services/authService';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [authError, setAuthError] = useState(null);

  useEffect(() => {
    let isMounted = true;

    async function bootstrapAuth() {
      try {
        const savedUser = await authService.restoreSession();
        if (isMounted && savedUser) {
          setUser(savedUser);
        }
      } catch (error) {
        if (isMounted) {
          setAuthError(error.message);
        }
      } finally {
        if (isMounted) {
          // Small delay so Splash Screen animation is visible and smooth
          setTimeout(() => {
            if (isMounted) setIsInitializing(false);
          }, 1200);
        }
      }
    }

    bootstrapAuth();
    return () => {
      isMounted = false;
    };
  }, []);

  const login = useCallback(async (email, password) => {
    setAuthError(null);
    const loggedInUser = await authService.login(email, password);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const register = useCallback(async ({ name, email, password }) => {
    setAuthError(null);
    const createdUser = await authService.register({ name, email, password });
    setUser(createdUser);
    return createdUser;
  }, []);

  const resetPassword = useCallback(async (email, newPassword) => {
    setAuthError(null);
    return authService.resetPassword(email, newPassword);
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isInitializing,
      authError,
      login,
      register,
      resetPassword,
      logout,
    }),
    [user, isInitializing, authError, login, register, resetPassword, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
