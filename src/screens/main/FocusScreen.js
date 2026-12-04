/**
 * Focus Mode Screen (Pomodoro Timer)
 * Features 25m Focus, 5m Short Break, 15m Long Break, circular SVG countdown,
 * Start/Pause/Resume/Reset, task selection, and SQLite focus session history.
 */

import React, { useEffect, useMemo } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../components/AppButton';
import { FilterChip } from '../../components/FilterChip';
import { TASK_STATUSES } from '../../constants/taskConstants';
import { RADII, SHADOWS, SPACING } from '../../constants/theme';
import { FOCUS_MODES } from '../../context/FocusContext';
import { useFocus } from '../../hooks/useFocus';
import { useResponsive } from '../../hooks/useResponsive';
import { useTasks } from '../../hooks/useTasks';
import { useTheme } from '../../hooks/useTheme';
import { showNoticeDialog } from '../../utils/platformAlert';

function formatTimer(totalSeconds) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function FocusScreen() {
  const { colors } = useTheme();
  const { horizontalPadding, isSmallScreen, scaleFont } = useResponsive();
  const { tasks } = useTasks();
  const {
    mode,
    secondsLeft,
    totalSeconds,
    isRunning,
    selectedTask,
    sessions,
    todayFocusMinutes,
    lastCompletedSession,
    setSelectedTask,
    switchMode,
    startOrResume,
    pause,
    reset,
    clearLastCompletedSession,
  } = useFocus();

  const pendingTasks = useMemo(
    () => tasks.filter((t) => t.status !== TASK_STATUSES.COMPLETED),
    [tasks]
  );

  useEffect(() => {
    if (lastCompletedSession) {
      showNoticeDialog(
        'Session Complete!',
        `Logged ${lastCompletedSession.durationMinutes}m (${FOCUS_MODES[lastCompletedSession.mode]?.label}) for "${lastCompletedSession.taskTitle}".`
      );
      clearLastCompletedSession();
    }
  }, [lastCompletedSession, clearLastCompletedSession]);

  const size = isSmallScreen ? 200 : 230;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = totalSeconds > 0 ? secondsLeft / totalSeconds : 0;
  const strokeDashoffset = circumference * (1 - progress);

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.headerRow}>
          <Text style={[styles.screenTitle, { color: colors.textPrimary, fontSize: scaleFont(24) }]}>
            Focus Mode
          </Text>
          <View style={[styles.dailyBadge, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="timer-outline" size={15} color={colors.primary} />
            <Text style={[styles.dailyText, { color: colors.primary }]}>
              {todayFocusMinutes}m today
            </Text>
          </View>
        </View>

        {/* Mode Switcher */}
        <View style={[styles.modeRow, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
          {Object.values(FOCUS_MODES).map((m) => {
            const active = mode === m.id;
            return (
              <TouchableOpacity
                key={m.id}
                onPress={() => switchMode(m.id)}
                style={[styles.modeBtn, active && { backgroundColor: colors.primary }]}
              >
                <Text
                  style={[
                    styles.modeText,
                    { color: active ? colors.textInverse : colors.textSecondary },
                  ]}
                >
                  {m.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Circular Countdown */}
        <View
          style={[
            styles.timerCard,
            { backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          <View style={styles.ringWrap}>
            <Svg width={size} height={size}>
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={colors.surfaceSecondary}
                strokeWidth={strokeWidth}
                fill="none"
              />
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={mode === 'focus' ? colors.primary : colors.success}
                strokeWidth={strokeWidth}
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            </Svg>
            <View style={styles.ringCenter}>
              <Text style={[styles.timerDigits, { color: colors.textPrimary }]}>
                {formatTimer(secondsLeft)}
              </Text>
              <Text style={[styles.timerLabel, { color: colors.textSecondary }]}>
                {FOCUS_MODES[mode].label}
              </Text>
            </View>
          </View>

          <View style={styles.controlsRow}>
            <AppButton
              title={isRunning ? 'Pause' : secondsLeft < totalSeconds ? 'Resume' : 'Start'}
              onPress={isRunning ? pause : startOrResume}
              icon={isRunning ? 'pause' : 'play'}
              style={styles.mainControlBtn}
            />
            <AppButton
              title="Reset"
              variant="secondary"
              onPress={reset}
              icon="refresh-outline"
              style={styles.resetBtn}
            />
          </View>
        </View>

        {/* Task Selector */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Focusing On
        </Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.taskChips}>
          <FilterChip
            label="General Deep Work"
            selected={!selectedTask}
            onPress={() => setSelectedTask(null)}
          />
          {pendingTasks.map((t) => (
            <FilterChip
              key={t.id}
              label={t.title.length > 22 ? `${t.title.slice(0, 22)}...` : t.title}
              selected={selectedTask?.id === t.id}
              onPress={() => setSelectedTask(t)}
            />
          ))}
        </ScrollView>

        {/* Focus History */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginTop: SPACING.md }]}>
          Recent Sessions ({sessions.length})
        </Text>
        {sessions.length === 0 ? (
          <View
            style={[
              styles.emptyHistory,
              { backgroundColor: colors.surface, borderColor: colors.borderLight },
            ]}
          >
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              Complete a Pomodoro session to log your focus history here.
            </Text>
          </View>
        ) : (
          sessions.slice(0, 8).map((s) => (
            <View
              key={s.id}
              style={[
                styles.sessionRow,
                { backgroundColor: colors.surface, borderColor: colors.borderLight },
              ]}
            >
              <View style={[styles.sessionIcon, { backgroundColor: colors.primarySoft }]}>
                <Ionicons
                  name={s.mode === 'focus' ? 'flame-outline' : 'cafe-outline'}
                  size={18}
                  color={colors.primary}
                />
              </View>
              <View style={styles.sessionBody}>
                <Text numberOfLines={1} style={[styles.sessionTitle, { color: colors.textPrimary }]}>
                  {s.taskTitle}
                </Text>
                <Text style={[styles.sessionSub, { color: colors.textSecondary }]}>
                  {FOCUS_MODES[s.mode]?.label || 'Focus'} • {s.dateISO}
                </Text>
              </View>
              <Text style={[styles.sessionMins, { color: colors.primary }]}>
                +{s.durationMinutes}m
              </Text>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { paddingTop: SPACING.md, paddingBottom: SPACING.xxxl },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.lg,
  },
  screenTitle: { fontWeight: '700' },
  dailyBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADII.pill,
    gap: 5,
  },
  dailyText: { fontSize: 12, fontWeight: '700' },
  modeRow: {
    flexDirection: 'row',
    borderRadius: RADII.lg,
    padding: 4,
    borderWidth: 1,
    marginBottom: SPACING.lg,
  },
  modeBtn: {
    flex: 1,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADII.md,
    alignItems: 'center',
  },
  modeText: { fontSize: 12, fontWeight: '700' },
  timerCard: {
    borderRadius: RADII.xl,
    padding: SPACING.xl,
    alignItems: 'center',
    borderWidth: 1,
    marginBottom: SPACING.xl,
    ...SHADOWS.card,
  },
  ringWrap: { position: 'relative', justifyContent: 'center', alignItems: 'center', marginBottom: SPACING.xl },
  ringCenter: { position: 'absolute', alignItems: 'center' },
  timerDigits: { fontSize: 42, fontWeight: '800', letterSpacing: 1 },
  timerLabel: { fontSize: 13, fontWeight: '600', marginTop: 4 },
  controlsRow: { flexDirection: 'row', width: '100%', gap: SPACING.md },
  mainControlBtn: { flex: 2 },
  resetBtn: { flex: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: SPACING.sm },
  taskChips: { flexGrow: 0, marginBottom: SPACING.md },
  emptyHistory: {
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
  },
  emptyText: { fontSize: 13, textAlign: 'center' },
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADII.lg,
    borderWidth: 1,
    marginBottom: SPACING.sm,
  },
  sessionIcon: {
    width: 36,
    height: 36,
    borderRadius: RADII.md,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  sessionBody: { flex: 1 },
  sessionTitle: { fontSize: 14, fontWeight: '600' },
  sessionSub: { fontSize: 12, marginTop: 2 },
  sessionMins: { fontSize: 13, fontWeight: '700' },
});
