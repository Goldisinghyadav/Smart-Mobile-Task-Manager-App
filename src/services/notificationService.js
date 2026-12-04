/**
 * Expo Notifications Service
 * Handles permission requests, Android channel setup, and local reminders.
 */

import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export const notificationService = {
  async requestPermissions() {
    if (Platform.OS === 'web') {
      return { granted: false, status: 'web-unsupported' };
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('taskflow-reminders', {
        name: 'TaskFlow Reminders',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#A78BFA',
      });
    }

    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    return {
      granted: finalStatus === 'granted',
      status: finalStatus,
    };
  },

  async scheduleTaskReminder({ title, body, secondsFromNow = 10 }) {
    if (Platform.OS === 'web') {
      return { scheduled: false, reason: 'Local push notifications require Android/iOS.' };
    }

    const perm = await this.requestPermissions();
    if (!perm.granted) {
      return { scheduled: false, reason: 'Notification permission not granted.' };
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title,
        body,
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: Math.max(2, secondsFromNow),
        channelId: 'taskflow-reminders',
      },
    });

    return { scheduled: true, notificationId };
  },

  async scheduleDailyReminder(hour = 9, minute = 0) {
    if (Platform.OS === 'web') {
      return { scheduled: false, reason: 'Daily native reminders require Android/iOS.' };
    }

    const perm = await this.requestPermissions();
    if (!perm.granted) {
      return { scheduled: false, reason: 'Notification permission not granted.' };
    }

    const notificationId = await Notifications.scheduleNotificationAsync({
      content: {
        title: 'TaskFlow Pro Daily Check-in',
        body: 'Review today’s priorities and keep your productivity streak alive!',
        sound: true,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour,
        minute,
        channelId: 'taskflow-reminders',
      },
    });

    return { scheduled: true, notificationId };
  },

  async cancelAllReminders() {
    if (Platform.OS === 'web') return;
    await Notifications.cancelAllScheduledNotificationsAsync();
  },
};
