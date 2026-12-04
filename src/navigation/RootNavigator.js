/**
 * Root Navigator (TaskFlow Pro)
 * Switches between SplashScreen, AuthNavigator, and Main Stack
 * (6-Tab Navigator + TasksBoard, TaskDetail, AddTask, EditTask, Assistant, StudentMode).
 */

import React from 'react';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuth } from '../hooks/useAuth';
import { useTheme } from '../hooks/useTheme';
import { AddEditTaskScreen } from '../screens/main/AddEditTaskScreen';
import { AssistantScreen } from '../screens/main/AssistantScreen';
import { StudentModeScreen } from '../screens/main/StudentModeScreen';
import { TaskDetailScreen } from '../screens/main/TaskDetailScreen';
import { TasksScreen } from '../screens/main/TasksScreen';
import { SplashScreen } from '../screens/SplashScreen';
import { AuthNavigator } from './AuthNavigator';
import { TabNavigator } from './TabNavigator';

const Stack = createNativeStackNavigator();

export function RootNavigator() {
  const { isAuthenticated, isInitializing } = useAuth();
  const { colors, isDark } = useTheme();

  if (isInitializing) {
    return <SplashScreen />;
  }

  const navTheme = isDark
    ? {
        ...DarkTheme,
        colors: {
          ...DarkTheme.colors,
          background: colors.background,
          card: colors.surface,
          text: colors.textPrimary,
          border: colors.border,
          primary: colors.primary,
        },
      }
    : {
        ...DefaultTheme,
        colors: {
          ...DefaultTheme.colors,
          background: colors.background,
          card: colors.surface,
          text: colors.textPrimary,
          border: colors.border,
          primary: colors.primary,
        },
      };

  return (
    <NavigationContainer theme={navTheme}>
      {isAuthenticated ? (
        <Stack.Navigator
          screenOptions={{
            headerStyle: { backgroundColor: colors.surface },
            headerTintColor: colors.textPrimary,
            headerTitleStyle: { fontWeight: '700' },
            headerShadowVisible: false,
            animation: 'slide_from_right',
          }}
        >
          <Stack.Screen
            name="MainTabs"
            component={TabNavigator}
            options={{ headerShown: false }}
          />
          <Stack.Screen
            name="TasksBoard"
            component={TasksScreen}
            options={{ title: 'Tasks & Kanban Board' }}
          />
          <Stack.Screen
            name="TaskDetail"
            component={TaskDetailScreen}
            options={{ title: 'Task Details' }}
          />
          <Stack.Screen
            name="AddTask"
            component={AddEditTaskScreen}
            options={{ title: 'Create Task' }}
          />
          <Stack.Screen
            name="EditTask"
            component={AddEditTaskScreen}
            options={{ title: 'Edit Task' }}
          />
          <Stack.Screen
            name="Assistant"
            component={AssistantScreen}
            options={{ title: 'Smart Assistant' }}
          />
          <Stack.Screen
            name="StudentMode"
            component={StudentModeScreen}
            options={{ title: 'Student Mode' }}
          />
        </Stack.Navigator>
      ) : (
        <AuthNavigator />
      )}
    </NavigationContainer>
  );
}
