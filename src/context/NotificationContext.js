/**
 * NotificationContext (Expo Notifications + Settings + SQLite Log)
 */

import React, { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAuth } from '../hooks/useAuth';
import { databaseService } from '../services/databaseService';
import { notificationService } from '../services/notificationService';

const NOTIF_SETTINGS_KEY = '@taskflow_pro_notif_settings';

export const NotificationContext = createContext(null);

export function NotificationProvider({ children }) {
  const { user } = useAuth();
  const [permissionStatus, setPermissionStatus] = useState('undetermined');
  const [settings, setSettings] = useState({
    dailyReminderEnabled: false,
    dailyReminderHour: 9,
    dailyReminderMinute: 0,
    overdueAlertsEnabled: true,
    defaultLeadMinutes: 15,
  });
  const [lastNotificationResult, setLastNotificationResult] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(NOTIF_SETTINGS_KEY)
      .then((raw) => {
        if (raw) setSettings(JSON.parse(raw));
      })
      .catch(() => {});
  }, []);

  const updateNotifSettings = useCallback((partial) => {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      AsyncStorage.setItem(NOTIF_SETTINGS_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  }, []);

  const requestPermission = useCallback(async () => {
    const res = await notificationService.requestPermissions();
    setPermissionStatus(res.status);
    return res;
  }, []);

  const scheduleTaskReminder = useCallback(
    async ({ taskId, title, body, secondsFromNow = 5 }) => {
      const res = await notificationService.scheduleTaskReminder({
        title,
        body,
        secondsFromNow,
      });

      if (res.scheduled && user?.id) {
        await databaseService
          .logNotification(user.id, {
            id: `notif-${Date.now()}`,
            taskId,
            title,
            scheduledFor: new Date(Date.now() + secondsFromNow * 1000).toISOString(),
            notificationId: res.notificationId,
            createdAt: new Date().toISOString(),
          })
          .catch(() => {});
        setLastNotificationResult(`Reminder scheduled (${secondsFromNow}s).`);
      } else {
        setLastNotificationResult(res.reason || 'Could not schedule reminder.');
      }
      return res;
    },
    [user?.id]
  );

  const toggleDailyReminder = useCallback(
    async (enabled) => {
      updateNotifSettings({ dailyReminderEnabled: enabled });
      if (enabled) {
        const res = await notificationService.scheduleDailyReminder(
          settings.dailyReminderHour,
          settings.dailyReminderMinute
        );
        setLastNotificationResult(
          res.scheduled
            ? `Daily reminder set for ${String(settings.dailyReminderHour).padStart(2, '0')}:${String(settings.dailyReminderMinute).padStart(2, '0')}.`
            : res.reason
        );
        return res;
      }
      await notificationService.cancelAllReminders();
      setLastNotificationResult('Daily reminders cancelled.');
      return { scheduled: false };
    },
    [settings.dailyReminderHour, settings.dailyReminderMinute, updateNotifSettings]
  );

  const value = useMemo(
    () => ({
      permissionStatus,
      settings,
      lastNotificationResult,
      requestPermission,
      scheduleTaskReminder,
      toggleDailyReminder,
      updateNotifSettings,
    }),
    [
      permissionStatus,
      settings,
      lastNotificationResult,
      requestPermission,
      scheduleTaskReminder,
      toggleDailyReminder,
      updateNotifSettings,
    ]
  );

  return <NotificationContext.Provider value={value}>{children}</NotificationContext.Provider>;
}
