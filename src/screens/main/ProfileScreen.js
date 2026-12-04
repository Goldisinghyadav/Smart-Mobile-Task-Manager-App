/**
 * Profile & Settings Screen
 * Displays user identity, completed task metrics, app preferences,
 * REST API demo sync controls, and Logout.
 */

import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../components/AppButton';
import { COLORS, RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { useResponsive } from '../../hooks/useResponsive';
import { useTasks } from '../../hooks/useTasks';
import { showConfirmDialog, showNoticeDialog } from '../../utils/platformAlert';
import { computeTaskStats } from '../../utils/taskHelpers';

export function ProfileScreen() {
  const { user, logout } = useAuth();
  const { horizontalPadding, scaleFont } = useResponsive();
  const {
    tasks,
    isSyncing,
    settings,
    updateSettings,
    syncFromApi,
    clearCompletedTasks,
  } = useTasks();

  const stats = useMemo(() => computeTaskStats(tasks), [tasks]);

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

  const handleClearCompleted = () => {
    if (stats.completed === 0) {
      showNoticeDialog('Nothing to Clear', 'You have no completed tasks right now.');
      return;
    }

    showConfirmDialog({
      title: 'Clear Completed Tasks',
      message: `Remove all ${stats.completed} completed tasks from local storage?`,
      confirmText: 'Clear',
      onConfirm: clearCompletedTasks,
    });
  };

  const handleLogout = () => {
    showConfirmDialog({
      title: 'Sign Out',
      message: 'Are you sure you want to sign out of TaskFlow?',
      confirmText: 'Sign Out',
      onConfirm: logout,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.screenTitle, { fontSize: scaleFont(24) }]}>Profile</Text>

        {/* User Profile Card */}
        <View style={styles.profileCard}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.userName}>{user?.name || 'TaskFlow User'}</Text>
            <Text style={styles.userEmail}>{user?.email || 'user@taskflow.app'}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{user?.role || 'TaskFlow Member'}</Text>
            </View>
          </View>
        </View>

        {/* Productivity Summary */}
        <View style={styles.statsCard}>
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>{stats.completed}</Text>
            <Text style={styles.statCaption}>Tasks Completed</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>{stats.pending}</Text>
            <Text style={styles.statCaption}>Pending</Text>
          </View>
          <View style={styles.statDivider} />
          <View style={styles.statCol}>
            <Text style={styles.statNumber}>{stats.completionRate}%</Text>
            <Text style={styles.statCaption}>Completion Rate</Text>
          </View>
        </View>

        {/* Application Settings */}
        <Text style={styles.sectionLabel}>Application Settings</Text>
        <View style={styles.settingsCard}>
          <View style={styles.settingRow}>
            <View style={styles.settingTextWrap}>
              <Text style={styles.settingTitle}>Confirm Before Delete</Text>
              <Text style={styles.settingDesc}>Show confirmation dialog before deleting a task</Text>
            </View>
            <Switch
              value={settings.confirmBeforeDelete}
              onValueChange={(val) => updateSettings({ confirmBeforeDelete: val })}
              trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
              thumbColor={settings.confirmBeforeDelete ? COLORS.primary : '#F4F4F5'}
            />
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.settingRow}>
            <View style={styles.settingTextWrap}>
              <Text style={styles.settingTitle}>Auto-Sync Sample Tasks</Text>
              <Text style={styles.settingDesc}>Fetch JSONPlaceholder tasks on first login</Text>
            </View>
            <Switch
              value={settings.autoSyncOnLogin}
              onValueChange={(val) => updateSettings({ autoSyncOnLogin: val })}
              trackColor={{ false: COLORS.border, true: COLORS.primaryLight }}
              thumbColor={settings.autoSyncOnLogin ? COLORS.primary : '#F4F4F5'}
            />
          </View>

          <View style={styles.rowDivider} />

          <TouchableOpacity
            onPress={handleSyncDemoTasks}
            disabled={isSyncing}
            style={styles.actionRow}
          >
            <View style={styles.actionLeft}>
              <Ionicons name="cloud-download-outline" size={20} color={COLORS.primary} />
              <Text style={styles.actionTitle}>
                {isSyncing ? 'Syncing with API...' : 'Refresh Sample Tasks from API'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>

          <View style={styles.rowDivider} />

          <TouchableOpacity onPress={handleClearCompleted} style={styles.actionRow}>
            <View style={styles.actionLeft}>
              <Ionicons name="trash-bin-outline" size={20} color={COLORS.warning} />
              <Text style={styles.actionTitle}>Clear Completed Tasks</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} />
          </TouchableOpacity>
        </View>

        <AppButton
          title="Sign Out"
          variant="danger"
          icon="log-out-outline"
          onPress={handleLogout}
          style={styles.logoutBtn}
        />

        <Text style={styles.versionText}>TaskFlow v1.0.0 • React Native + Expo</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.xl,
    paddingBottom: SPACING.xxxl,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
    marginBottom: SPACING.lg,
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: SPACING.xl,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  avatar: {
    width: 64,
    height: 64,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.lg,
  },
  avatarText: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textInverse,
  },
  profileInfo: {
    flex: 1,
  },
  userName: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  userEmail: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  roleBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 3,
    borderRadius: RADII.pill,
    marginTop: SPACING.sm,
  },
  roleText: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.primary,
  },
  statsCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    paddingVertical: SPACING.lg,
    marginBottom: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  statCol: {
    flex: 1,
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  statCaption: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  statDivider: {
    width: 1,
    backgroundColor: COLORS.borderLight,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: SPACING.sm + 2,
  },
  settingsCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    paddingHorizontal: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.lg,
  },
  settingTextWrap: {
    flex: 1,
    marginRight: SPACING.md,
  },
  settingTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  settingDesc: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  rowDivider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: SPACING.lg,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginLeft: SPACING.md,
  },
  logoutBtn: {
    marginTop: SPACING.xl,
  },
  versionText: {
    textAlign: 'center',
    fontSize: 12,
    color: COLORS.textMuted,
    marginTop: SPACING.lg,
  },
});
