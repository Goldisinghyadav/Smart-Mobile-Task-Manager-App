/**
 * Home Dashboard Screen (TaskFlow Pro)
 * Features personalized greeting, current date, profile avatar, SVG progress ring,
 * daily completion %, focus time, productivity streak, quick actions,
 * today's schedule, and upcoming deadlines.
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
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '../../components/EmptyState';
import { OfflineBanner } from '../../components/OfflineBanner';
import { StatCard } from '../../components/StatCard';
import { TaskCard } from '../../components/TaskCard';
import { RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { useFocus } from '../../hooks/useFocus';
import { useHabits } from '../../hooks/useHabits';
import { useResponsive } from '../../hooks/useResponsive';
import { useTasks } from '../../hooks/useTasks';
import { useTheme } from '../../hooks/useTheme';
import { computeAnalytics, computeXPAndLevel } from '../../utils/productivityHelpers';
import { computeTaskStats, getTodayTasks, getUpcomingTasks } from '../../utils/taskHelpers';

export function HomeScreen({ navigation }) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { horizontalPadding, scaleFont } = useResponsive();
  const {
    tasks,
    isLoading,
    isSyncing,
    apiError,
    isOffline,
    toggleTaskStatus,
    syncFromApi,
  } = useTasks();
  const { todayFocusMinutes, sessions } = useFocus();
  const { habits } = useHabits();

  const stats = useMemo(() => computeTaskStats(tasks), [tasks]);
  const analytics = useMemo(() => computeAnalytics(tasks, sessions), [tasks, sessions]);
  const gamification = useMemo(
    () => computeXPAndLevel(tasks, habits, sessions),
    [tasks, habits, sessions]
  );
  const todayTasks = useMemo(() => getTodayTasks(tasks), [tasks]);
  const upcomingTasks = useMemo(() => getUpcomingTasks(tasks).slice(0, 4), [tasks]);

  const firstName = (user?.name || 'Friend').split(' ')[0];
  const initials = (user?.name || 'TF')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const formattedToday = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  // SVG Ring math
  const ringSize = 84;
  const strokeWidth = 8;
  const radius = (ringSize - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (circumference * stats.completionRate) / 100;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isSyncing}
            onRefresh={() => syncFromApi()}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* Top Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={[styles.dateText, { color: colors.primary }]}>{formattedToday}</Text>
            <Text style={[styles.greeting, { color: colors.textPrimary, fontSize: scaleFont(25) }]}>
              Hello, {firstName}
            </Text>
          </View>

          <View style={styles.headerActions}>
            <TouchableOpacity
              onPress={() => navigation.navigate('Assistant')}
              style={[styles.iconPill, { backgroundColor: colors.primarySoft }]}
              accessibilityLabel="Open Smart Assistant"
            >
              <Ionicons name="sparkles" size={18} color={colors.primary} />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => navigation.navigate('ProfileTab')}
              style={[styles.avatar, { backgroundColor: colors.primary }]}
              accessibilityLabel="Open Profile"
            >
              <Text style={[styles.avatarText, { color: colors.textInverse }]}>{initials}</Text>
            </TouchableOpacity>
          </View>
        </View>

        <OfflineBanner isOffline={isOffline} errorMessage={apiError || null} />

        {/* Hero Progress Ring Card */}
        <View
          style={[
            styles.heroCard,
            { backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          <View style={styles.heroLeft}>
            <Text style={[styles.heroLabel, { color: colors.primary }]}>
              LEVEL {gamification.level} • {gamification.xp} XP
            </Text>
            <Text style={[styles.heroTitle, { color: colors.textPrimary }]}>
              {analytics.completedToday} completed today
            </Text>
            <Text style={[styles.heroSub, { color: colors.textSecondary }]}>
              {stats.pending} pending • {stats.overdue} overdue • {todayFocusMinutes}m focus
            </Text>

            <View style={styles.streakPillRow}>
              <View style={[styles.streakPill, { backgroundColor: colors.warningSoft }]}>
                <Ionicons name="flame" size={14} color={colors.warning} />
                <Text style={[styles.streakText, { color: colors.warning }]}>
                  {gamification.maxStreak}d Streak
                </Text>
              </View>
              <View style={[styles.streakPill, { backgroundColor: colors.infoSoft }]}>
                <Ionicons name="timer-outline" size={14} color={colors.info} />
                <Text style={[styles.streakText, { color: colors.info }]}>
                  {todayFocusMinutes}m Focus
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.ringWrap}>
            <Svg width={ringSize} height={ringSize}>
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                stroke={colors.surfaceSecondary}
                strokeWidth={strokeWidth}
                fill="none"
              />
              <Circle
                cx={ringSize / 2}
                cy={ringSize / 2}
                r={radius}
                stroke={colors.primary}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                transform={`rotate(-90 ${ringSize / 2} ${ringSize / 2})`}
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Text style={[styles.ringPercent, { color: colors.textPrimary }]}>
                {stats.completionRate}%
              </Text>
            </View>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.quickRow}>
          {[
            { label: 'All Tasks', icon: 'list-outline', route: 'TasksBoard' },
            { label: 'Assistant', icon: 'sparkles-outline', route: 'Assistant' },
            { label: 'Student', icon: 'school-outline', route: 'StudentMode' },
            { label: 'Focus', icon: 'timer-outline', route: 'FocusTab' },
          ].map((item) => (
            <TouchableOpacity
              key={item.label}
              onPress={() => navigation.navigate(item.route)}
              style={[
                styles.quickBtn,
                { backgroundColor: colors.surface, borderColor: colors.borderLight },
              ]}
            >
              <View style={[styles.quickIcon, { backgroundColor: colors.primarySoft }]}>
                <Ionicons name={item.icon} size={18} color={colors.primary} />
              </View>
              <Text style={[styles.quickLabel, { color: colors.textPrimary }]}>{item.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Stats 2x2 */}
        <View style={styles.statsRow}>
          <StatCard
            label="Completed Today"
            value={analytics.completedToday}
            icon="checkmark-done-outline"
            color={colors.success}
            bgColor={colors.successSoft}
          />
          <View style={styles.statGap} />
          <StatCard
            label="Pending Tasks"
            value={stats.pending}
            icon="time-outline"
            color={colors.warning}
            bgColor={colors.warningSoft}
          />
        </View>

        <View style={styles.statsRow}>
          <StatCard
            label="Overdue"
            value={stats.overdue}
            icon="alert-circle-outline"
            color={colors.danger}
            bgColor={colors.dangerSoft}
          />
          <View style={styles.statGap} />
          <StatCard
            label="Focus Today"
            value={`${todayFocusMinutes}m`}
            icon="flame-outline"
            color={colors.primary}
            bgColor={colors.primarySoft}
          />
        </View>

        {isLoading ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Today&apos;s Schedule
              </Text>
              <TouchableOpacity onPress={() => navigation.navigate('TasksBoard')}>
                <Text style={[styles.seeAll, { color: colors.primary }]}>Board & List</Text>
              </TouchableOpacity>
            </View>

            {todayTasks.length === 0 ? (
              <EmptyState
                icon="sunny-outline"
                title="No tasks scheduled for today"
                subtitle="Tap + to add a task or open the Planner to schedule your week."
              />
            ) : (
              todayTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onPress={(t) => navigation.navigate('TaskDetail', { taskId: t.id })}
                  onToggleStatus={toggleTaskStatus}
                />
              ))
            )}

            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
                Upcoming Deadlines
              </Text>
              <TouchableOpacity onPress={() => navigation.navigate('PlannerTab')}>
                <Text style={[styles.seeAll, { color: colors.primary }]}>Calendar</Text>
              </TouchableOpacity>
            </View>

            {upcomingTasks.length === 0 ? (
              <EmptyState
                icon="calendar-outline"
                title="No upcoming deadlines"
                subtitle="Use the Planner tab to schedule tasks on future dates."
              />
            ) : (
              upcomingTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onPress={(t) => navigation.navigate('TaskDetail', { taskId: t.id })}
                  onToggleStatus={toggleTaskStatus}
                />
              ))
            )}
          </>
        )}
      </ScrollView>

      {/* Floating Action Button */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={() => navigation.navigate('AddTask')}
        style={[styles.fab, { backgroundColor: colors.primary }]}
        accessibilityLabel="Create new task"
      >
        <Ionicons name="add" size={28} color={colors.textInverse} />
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { paddingTop: SPACING.md, paddingBottom: 100 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.lg,
  },
  headerLeft: { flex: 1, marginRight: SPACING.md },
  dateText: { fontSize: 12, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.6 },
  greeting: { fontWeight: '800', marginTop: 2 },
  headerActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  iconPill: {
    width: 40,
    height: 40,
    borderRadius: RADII.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: RADII.pill,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 14, fontWeight: '700' },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: RADII.xl,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    borderWidth: 1,
    ...SHADOWS.card,
  },
  heroLeft: { flex: 1, marginRight: SPACING.md },
  heroLabel: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },
  heroTitle: { fontSize: 19, fontWeight: '700', marginTop: 4 },
  heroSub: { fontSize: 12, marginTop: 4 },
  streakPillRow: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md, flexWrap: 'wrap' },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    borderRadius: RADII.pill,
    gap: 4,
  },
  streakText: { fontSize: 11, fontWeight: '700' },
  ringWrap: { position: 'relative', justifyContent: 'center', alignItems: 'center' },
  ringCenter: { position: 'absolute', justifyContent: 'center', alignItems: 'center' },
  ringPercent: { fontSize: 17, fontWeight: '800' },
  quickRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  quickBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderRadius: RADII.lg,
    borderWidth: 1,
  },
  quickIcon: {
    width: 36,
    height: 36,
    borderRadius: RADII.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6,
  },
  quickLabel: { fontSize: 11, fontWeight: '600' },
  statsRow: { flexDirection: 'row', marginBottom: SPACING.md },
  statGap: { width: SPACING.md },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.md,
    marginBottom: SPACING.md,
  },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  seeAll: { fontSize: 13, fontWeight: '600' },
  loadingWrap: { paddingVertical: SPACING.xxl, alignItems: 'center' },
  fab: {
    position: 'absolute',
    right: SPACING.xl,
    bottom: SPACING.xl,
    width: 58,
    height: 58,
    borderRadius: RADII.pill,
    justifyContent: 'center',
    alignItems: 'center',
    ...SHADOWS.floating,
  },
});
