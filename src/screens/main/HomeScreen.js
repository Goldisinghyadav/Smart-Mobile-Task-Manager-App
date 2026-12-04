/**
 * Home Dashboard Screen
 * Displays personalized greeting, task statistics, completion progress bar,
 * Today's tasks, Upcoming tasks, and a Floating Action Button (FAB) to add tasks.
 */

import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '../../components/EmptyState';
import { OfflineBanner } from '../../components/OfflineBanner';
import { StatCard } from '../../components/StatCard';
import { TaskCard } from '../../components/TaskCard';
import { COLORS, RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { useResponsive } from '../../hooks/useResponsive';
import { useTasks } from '../../hooks/useTasks';
import { computeTaskStats, getTodayTasks, getUpcomingTasks } from '../../utils/taskHelpers';

export function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const { horizontalPadding, scaleFont } = useResponsive();
  const {
    tasks,
    isLoading,
    isSyncing,
    apiError,
    lastSyncInfo,
    isOffline,
    toggleTaskStatus,
    syncFromApi,
  } = useTasks();

  const stats = useMemo(() => computeTaskStats(tasks), [tasks]);
  const todayTasks = useMemo(() => getTodayTasks(tasks), [tasks]);
  const upcomingTasks = useMemo(() => getUpcomingTasks(tasks).slice(0, 4), [tasks]);

  const firstName = (user?.name || 'Friend').split(' ')[0];

  const handleOpenTask = (task) => {
    navigation.navigate('TaskDetail', { taskId: task.id });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingHorizontal: horizontalPadding },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isSyncing}
            onRefresh={() => syncFromApi()}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={[styles.greeting, { fontSize: scaleFont(26) }]}>
              Hello, {firstName}
            </Text>
            <Text style={styles.subGreeting}>
              {stats.pending === 0
                ? 'All caught up! Great job.'
                : `You have ${stats.pending} pending ${stats.pending === 1 ? 'task' : 'tasks'}.`}
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => syncFromApi()}
            disabled={isSyncing}
            style={styles.syncButton}
            accessibilityLabel="Sync sample tasks from API"
          >
            {isSyncing ? (
              <ActivityIndicator size="small" color={COLORS.primary} />
            ) : (
              <Ionicons name="cloud-download-outline" size={20} color={COLORS.primary} />
            )}
          </TouchableOpacity>
        </View>

        <OfflineBanner isOffline={isOffline} errorMessage={apiError || null} />

        {/* Progress Card */}
        <View style={styles.progressCard}>
          <View style={styles.progressHeader}>
            <View>
              <Text style={styles.progressTitle}>Completion Progress</Text>
              <Text style={styles.progressSubtitle}>
                {stats.completed} of {stats.total} tasks completed
              </Text>
            </View>
            <Text style={styles.progressPercent}>{stats.completionRate}%</Text>
          </View>

          <View style={styles.progressTrack}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min(100, Math.max(0, stats.completionRate))}%` },
              ]}
            />
          </View>

          {lastSyncInfo ? (
            <Text numberOfLines={2} style={styles.syncInfoText}>
              {lastSyncInfo}
            </Text>
          ) : null}
        </View>

        {/* 2x2 Stats Grid */}
        <View style={styles.statsRow}>
          <StatCard
            label="Total Tasks"
            value={stats.total}
            icon="layers-outline"
            color={COLORS.primary}
            bgColor={COLORS.primarySoft}
          />
          <View style={styles.statGap} />
          <StatCard
            label="Completed"
            value={stats.completed}
            icon="checkmark-circle-outline"
            color={COLORS.success}
            bgColor={COLORS.successSoft}
          />
        </View>

        <View style={styles.statsRow}>
          <StatCard
            label="Pending"
            value={stats.pending}
            icon="time-outline"
            color={COLORS.warning}
            bgColor={COLORS.warningSoft}
          />
          <View style={styles.statGap} />
          <StatCard
            label="Overdue"
            value={stats.overdue}
            icon="alert-circle-outline"
            color={COLORS.danger}
            bgColor={COLORS.dangerSoft}
          />
        </View>

        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loadingText}>Loading your tasks...</Text>
          </View>
        ) : (
          <>
            {/* Today's Tasks */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Today&apos;s Tasks</Text>
              <TouchableOpacity onPress={() => navigation.navigate('AllTasksTab')}>
                <Text style={styles.seeAll}>See all</Text>
              </TouchableOpacity>
            </View>

            {todayTasks.length === 0 ? (
              <EmptyState
                icon="sunny-outline"
                title="No tasks due today"
                subtitle="Enjoy your free schedule or tap + to add a task for today."
              />
            ) : (
              todayTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onPress={handleOpenTask}
                  onToggleStatus={toggleTaskStatus}
                />
              ))
            )}

            {/* Upcoming Tasks */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Upcoming Tasks</Text>
              <TouchableOpacity onPress={() => navigation.navigate('AllTasksTab')}>
                <Text style={styles.seeAll}>Manage</Text>
              </TouchableOpacity>
            </View>

            {upcomingTasks.length === 0 ? (
              <EmptyState
                icon="calendar-outline"
                title="No upcoming tasks"
                subtitle="Plan ahead by scheduling tasks for tomorrow or next week."
              />
            ) : (
              upcomingTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onPress={handleOpenTask}
                  onToggleStatus={toggleTaskStatus}
                />
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* Floating Action Button (FAB) */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => navigation.navigate('AddTaskTab')}
        style={styles.fab}
        accessibilityLabel="Create new task"
      >
        <Ionicons name="add" size={28} color={COLORS.textInverse} />
      </TouchableOpacity>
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
    paddingBottom: 100,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  headerLeft: {
    flex: 1,
    marginRight: SPACING.md,
  },
  greeting: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.textPrimary,
    letterSpacing: -0.4,
  },
  subGreeting: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  syncButton: {
    width: 44,
    height: 44,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  progressHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  progressTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  progressSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  progressPercent: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.primary,
  },
  progressTrack: {
    height: 10,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surfaceSecondary,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primary,
  },
  syncInfoText: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: SPACING.sm + 2,
  },
  statsRow: {
    flexDirection: 'row',
    marginBottom: SPACING.md,
  },
  statGap: {
    width: SPACING.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.lg,
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  loadingWrap: {
    paddingVertical: SPACING.xxxl,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: SPACING.sm,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  fab: {
    position: 'absolute',
    right: SPACING.xl,
    bottom: SPACING.xl,
    width: 58,
    height: 58,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.floating,
  },
});
