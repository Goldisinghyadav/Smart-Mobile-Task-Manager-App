/**
 * Bottom Tab Navigator (TaskFlow Pro)
 * 6 main navigation sections: Home, Planner, Focus, Insights, Habits, Profile.
 */

import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../hooks/useTheme';
import { FocusScreen } from '../screens/main/FocusScreen';
import { HabitsScreen } from '../screens/main/HabitsScreen';
import { HomeScreen } from '../screens/main/HomeScreen';
import { InsightsScreen } from '../screens/main/InsightsScreen';
import { PlannerScreen } from '../screens/main/PlannerScreen';
import { ProfileScreen } from '../screens/main/ProfileScreen';

const Tab = createBottomTabNavigator();

export function TabNavigator() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.borderLight,
          borderTopWidth: 1,
          height: 58 + bottomPadding,
          paddingBottom: bottomPadding,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
        tabBarIcon: ({ focused, color }) => {
          let iconName = 'home-outline';
          if (route.name === 'HomeTab') iconName = focused ? 'home' : 'home-outline';
          else if (route.name === 'PlannerTab') iconName = focused ? 'calendar' : 'calendar-outline';
          else if (route.name === 'FocusTab') iconName = focused ? 'timer' : 'timer-outline';
          else if (route.name === 'InsightsTab') iconName = focused ? 'bar-chart' : 'bar-chart-outline';
          else if (route.name === 'HabitsTab') iconName = focused ? 'flame' : 'flame-outline';
          else if (route.name === 'ProfileTab') iconName = focused ? 'person' : 'person-outline';

          return <Ionicons name={iconName} size={21} color={color} />;
        },
      })}
    >
      <Tab.Screen name="HomeTab" component={HomeScreen} options={{ title: 'Home' }} />
      <Tab.Screen name="PlannerTab" component={PlannerScreen} options={{ title: 'Planner' }} />
      <Tab.Screen name="FocusTab" component={FocusScreen} options={{ title: 'Focus' }} />
      <Tab.Screen name="InsightsTab" component={InsightsScreen} options={{ title: 'Insights' }} />
      <Tab.Screen name="HabitsTab" component={HabitsScreen} options={{ title: 'Habits' }} />
      <Tab.Screen name="ProfileTab" component={ProfileScreen} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}
