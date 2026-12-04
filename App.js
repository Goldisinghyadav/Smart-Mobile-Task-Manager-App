/**
 * TaskFlow Pro Application Entry Point
 */

import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { FocusProvider } from './src/context/FocusContext';
import { HabitProvider } from './src/context/HabitContext';
import { NotificationProvider } from './src/context/NotificationContext';
import { StudyProvider } from './src/context/StudyContext';
import { TaskProvider } from './src/context/TaskContext';
import { ThemeProvider } from './src/context/ThemeContext';
import { useTheme } from './src/hooks/useTheme';
import { RootNavigator } from './src/navigation/RootNavigator';

function AppShell() {
  const { isDark } = useTheme();
  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <RootNavigator />
    </>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <AuthProvider>
          <TaskProvider>
            <FocusProvider>
              <HabitProvider>
                <StudyProvider>
                  <NotificationProvider>
                    <AppShell />
                  </NotificationProvider>
                </StudyProvider>
              </HabitProvider>
            </FocusProvider>
          </TaskProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
