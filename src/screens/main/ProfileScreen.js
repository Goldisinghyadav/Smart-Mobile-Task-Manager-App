/**
 * Profile, Themes & Notification Settings Screen (TaskFlow Pro)
 */

import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../components/AppButton';
import { RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { useFocus } from '../../hooks/useFocus';
import { useHabits } from '../../hooks/useHabits';
import { useNotifications } from '../../hooks/useNotifications';
import { useResponsive } from '../../hooks/useResponsive';
import { useTasks } from '../../hooks/useTasks';
import { useTheme } from '../../hooks/useTheme';
import { showConfirmDialog, showNoticeDialog } from '../../utils/platformAlert';
import { computeXPAndLevel } from '../../utils/productivityHelpers';
import { computeTaskStats } from '../../utils/taskHelpers';

export function ProfileScreen({ navigation }) {
  const { user, logout } = useAuth();
  const { colors, isDark, toggleTheme } = useTheme();
  const { horizontalPadding, scaleFont } = useResponsive();
  const {
    tasks,
    isSyncing,
    settings,
    updateSettings,
    syncFromApi,
    clearCompletedTasks,
  } = useTasks();
  const { sessions } = useFocus();
  const { habits } = useHabits();
  const {
    settings: notifSettings,
    lastNotificationResult,
    toggleDailyReminder,
    scheduleTaskReminder,
  } = useNotifications();

  const stats = useMemo(() => computeTaskStats(tasks), [tasks]);
  const gamification = useMemo(
    () => computeXPAndLevel(tasks, habits, sessions),
    [tasks, habits, sessions]
  );

  const initials = useMemo(() => {
    const parts = (user?.name || 'TF').trim().split(/\s+/);
    return parts
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() || '')
      .join('');
  }, [user?.name]);

  const handleSyncDemoTasks = async () => {
    const result = await syncFromApi({ replaceApiTasks: true });
    showNoticeDialog(result.ok ? 'API Sync Complete' : 'Sync Notice', result.message);
  };

  const handleTestNotification = async () => {
    const res = await scheduleTaskReminder({
      taskId: null,
      title: 'TaskFlow Pro Test Reminder',
      body: 'Local notifications are working on your device!',
      secondsFromNow: 3,
    });
    showNoticeDialog(
      res.scheduled ? 'Test Notification Scheduled' : 'Notification Notice',
      res.scheduled ? 'Check your notification shade in 3 seconds.' : res.reason
    );
  };

  const handleClearCompleted = () => {
    if (stats.completed === 0) {
      showNoticeDialog('Nothing to Clear', 'You have no completed tasks right now.');
      return;
    }

    showConfirmDialog({
      title: 'Clear Completed Tasks',
      message: `Remove all ${stats.completed} completed tasks from SQLite storage?`,
      confirmText: 'Clear',
      onConfirm: clearCompletedTasks,
    });
  };

  const handleLogout = () => {
    showConfirmDialog({
      title: 'Sign Out',
      message: 'Are you sure you want to sign out of TaskFlow Pro?',
      confirmText: 'Sign Out',
      onConfirm: logout,
    });
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.screenTitle, { color: colors.textPrimary, fontSize: scaleFont(24) }]}>
          Profile & Settings
        </Text>

        {/* User Profile Card */}
        <View
          style={[
            styles.profileCard,
            { backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={[styles.avatarText, { color: colors.textInverse }]}>{initials}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={[styles.userName, { color: colors.textPrimary }]}>
              {user?.name || 'TaskFlow User'}
            </Text>
            <Text style={[styles.userEmail, { color: colors.textSecondary }]}>
              {user?.email || 'user@taskflow.app'}
            </Text>
            <View style={[styles.roleBadge, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.roleText, { color: colors.primary }]}>
                Level {gamification.level} • {gamification.xp} XP
              </Text>
            </View>
          </View>
        </View>

        {/* Stats Card */}
        <View
          style={[
            styles.statsCard,
            { backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          <View style={styles.statCol}>
            <Text style={[styles.statNumber, { color: colors.textPrimary }]}>{stats.completed}</Text>
            <Text style={[styles.statCaption, { color: colors.textSecondary }]}>Completed</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.borderLight }]} />
          <View style={styles.statCol}>
            <Text style={[styles.statNumber, { color: colors.textPrimary }]}>{stats.pending}</Text>
            <Text style={[styles.statCaption, { color: colors.textSecondary }]}>Pending</Text>
          </View>
          <View style={[styles.statDivider, { backgroundColor: colors.borderLight }]} />
          <View style={styles.statCol}>
            <Text style={[styles.statNumber, { color: colors.textPrimary }]}>
              {stats.completionRate}%
            </Text>
            <Text style={[styles.statCaption, { color: colors.textSecondary }]}>Rate</Text>
          </View>
        </View>

        {/* Pro Tools */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>Pro Workspaces</Text>
        <View
          style={[
            styles.settingsCard,
            { backgroundColor: colors.surface, borderColor: colors.borderLight, marginBottom: SPACING.xl },
          ]}
        >
          <TouchableOpacity
            onPress={() => navigation.navigate('StudentMode')}
            style={styles.actionRow}
          >
            <View style={styles.actionLeft}>
              <Ionicons name="school-outline" size={20} color={colors.primary} />
              <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
                Student Productivity Mode
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
          <View style={[styles.rowDivider, { backgroundColor: colors.borderLight }]} />
          <TouchableOpacity
            onPress={() => navigation.navigate('Assistant')}
            style={styles.actionRow}
          >
            <View style={styles.actionLeft}>
              <Ionicons name="sparkles-outline" size={20} color={colors.primary} />
              <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
                Smart Productivity Assistant
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        {/* Appearance & Notifications */}
        <Text style={[styles.sectionLabel, { color: colors.textSecondary }]}>
          Appearance & Notifications
        </Text>
        <View
          style={[
            styles.settingsCard,
            { backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          <View style={styles.settingRow}>
            <View style={styles.settingTextWrap}>
              <Text style={[styles.settingTitle, { color: colors.textPrimary }]}>
                Dark Navy Theme
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                Switch between Dark Navy + Lavender and Light theme
              </Text>
            </View>
            <Switch
              value={isDark}
              onValueChange={toggleTheme}
              trackColor={{ false: colors.border, true: colors.primaryLight }}
              thumbColor={isDark ? colors.primary : '#F4F4F5'}
            />
          </View>

          <View style={[styles.rowDivider, { backgroundColor: colors.borderLight }]} />

          <View style={styles.settingRow}>
            <View style={styles.settingTextWrap}>
              <Text style={[styles.settingTitle, { color: colors.textPrimary }]}>
                Daily 09:00 AM Reminder
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                {lastNotificationResult || 'Expo local daily productivity check-in'}
              </Text>
            </View>
            <Switch
              value={notifSettings.dailyReminderEnabled}
              onValueChange={toggleDailyReminder}
              trackColor={{ false: colors.border, true: colors.primaryLight }}
              thumbColor={notifSettings.dailyReminderEnabled ? colors.primary : '#F4F4F5'}
            />
          </View>

          <View style={[styles.rowDivider, { backgroundColor: colors.borderLight }]} />

          <TouchableOpacity onPress={handleTestNotification} style={styles.actionRow}>
            <View style={styles.actionLeft}>
              <Ionicons name="notifications-outline" size={20} color={colors.primary} />
              <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
                Send Test Notification (3s)
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={[styles.rowDivider, { backgroundColor: colors.borderLight }]} />

          <View style={styles.settingRow}>
            <View style={styles.settingTextWrap}>
              <Text style={[styles.settingTitle, { color: colors.textPrimary }]}>
                Confirm Before Delete
              </Text>
              <Text style={[styles.settingDesc, { color: colors.textSecondary }]}>
                Show confirmation dialog before deleting tasks
              </Text>
            </View>
            <Switch
              value={settings.confirmBeforeDelete}
              onValueChange={(val) => updateSettings({ confirmBeforeDelete: val })}
              trackColor={{ false: colors.border, true: colors.primaryLight }}
              thumbColor={settings.confirmBeforeDelete ? colors.primary : '#F4F4F5'}
            />
          </View>

          <View style={[styles.rowDivider, { backgroundColor: colors.borderLight }]} />

          <TouchableOpacity
            onPress={handleSyncDemoTasks}
            disabled={isSyncing}
            style={styles.actionRow}
          >
            <View style={styles.actionLeft}>
              <Ionicons name="cloud-download-outline" size={20} color={colors.primary} />
              <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
                {isSyncing ? 'Syncing with API...' : 'Refresh Sample Tasks from API'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>

          <View style={[styles.rowDivider, { backgroundColor: colors.borderLight }]} />

          <TouchableOpacity onPress={handleClearCompleted} style={styles.actionRow}>
            <View style={styles.actionLeft}>
              <Ionicons name="trash-bin-outline" size={20} color={colors.warning} />
              <Text style={[styles.actionTitle, { color: colors.textPrimary }]}>
                Clear Completed Tasks
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        </View>

        <AppButton
          title="Sign Out"
          variant="danger"
          icon="log-out-outline"
          onPress={handleLogout}
          style={styles.logoutBtn}
        />

        <Text style={[styles.versionText, { color: colors.textMuted }]}>
          TaskFlow Pro v2.0.0 • Expo SQLite + React Native
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { paddingTop: SPACING.md, paddingBottom: SPACING.xxxl },
  screenTitle: { fontWeight: '700', marginBottom: SPACING.lg },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADII.xl,
    padding: SPACING.xl,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    ...SHADOWS.card,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: RADII.pill,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.lg,
  },
  avatarText: { fontSize: 20, fontWeight: '700' },
  profileInfo: { flex: 1 },
  userName: { fontSize: 18, fontWeight: '700' },
  userEmail: { fontSize: 13, marginTop: 2 },
  roleBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 3,
    borderRadius: RADII.pill,
    marginTop: SPACING.sm,
  },
  roleText: { fontSize: 11, fontWeight: '700' },
  statsCard: {
    flexDirection: 'row',
    borderRadius: RADII.lg,
    paddingVertical: SPACING.lg,
    marginBottom: SPACING.xl,
    borderWidth: 1,
    ...SHADOWS.card,
  },
  statCol: { flex: 1, alignItems: 'center' },
  statNumber: { fontSize: 20, fontWeight: '700' },
  statCaption: { fontSize: 12, marginTop: 2 },
  statDivider: { width: 1 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: SPACING.sm + 2,
  },
  settingsCard: {
    borderRadius: RADII.xl,
    paddingHorizontal: SPACING.lg,
    borderWidth: 1,
    ...SHADOWS.card,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.lg,
  },
  settingTextWrap: { flex: 1, marginRight: SPACING.md },
  settingTitle: { fontSize: 14, fontWeight: '600' },
  settingDesc: { fontSize: 12, marginTop: 2 },
  rowDivider: { height: 1 },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.lg,
  },
  actionLeft: { flexDirection: 'row', alignItems: 'center' },
  actionTitle: { fontSize: 14, fontWeight: '600', marginLeft: SPACING.md },
  logoutBtn: { marginTop: SPACING.xl },
  versionText: { textAlign: 'center', fontSize: 12, marginTop: SPACING.lg },
});
