/**
 * Interactive Calendar & Planner Screen (TaskFlow Pro)
 * Supports Monthly & Weekly views, color-coded priority indicators,
 * category filtering, direct task creation on selected date, and rescheduling.
 */

import React, { useMemo, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '../../components/EmptyState';
import { FilterChip } from '../../components/FilterChip';
import { TaskCard } from '../../components/TaskCard';
import { CATEGORIES, getPriorityMeta, TASK_STATUSES } from '../../constants/taskConstants';
import { RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useResponsive } from '../../hooks/useResponsive';
import { useTasks } from '../../hooks/useTasks';
import { useTheme } from '../../hooks/useTheme';
import { formatDisplayDate, getOffsetDateISO, getTodayISO, parseISODate, toISODate } from '../../utils/dateUtils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function PlannerScreen({ navigation }) {
  const { colors } = useTheme();
  const { horizontalPadding, scaleFont } = useResponsive();
  const { tasks, toggleTaskStatus } = useTasks();

  const [viewMode, setViewMode] = useState('month'); // 'month' | 'week'
  const [selectedDate, setSelectedDate] = useState(getTodayISO());
  const [cursorMonth, setCursorMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [selectedCategory, setSelectedCategory] = useState('All');

  const filteredTasks = useMemo(() => {
    if (selectedCategory === 'All') return tasks;
    return tasks.filter((t) => t.category === selectedCategory);
  }, [tasks, selectedCategory]);

  // Map dateISO -> tasks array for calendar dots
  const tasksByDate = useMemo(() => {
    const map = {};
    for (const task of filteredTasks) {
      if (!task.dueDate) continue;
      if (!map[task.dueDate]) map[task.dueDate] = [];
      map[task.dueDate].push(task);
    }
    return map;
  }, [filteredTasks]);

  const monthCells = useMemo(() => {
    const firstDay = new Date(cursorMonth.year, cursorMonth.month, 1);
    const startWeekday = firstDay.getDay();
    const daysInMonth = new Date(cursorMonth.year, cursorMonth.month + 1, 0).getDate();

    const cells = [];
    for (let i = 0; i < startWeekday; i += 1) {
      cells.push(null);
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const dateObj = new Date(cursorMonth.year, cursorMonth.month, day);
      cells.push({
        day,
        dateISO: toISODate(dateObj),
      });
    }
    return cells;
  }, [cursorMonth]);

  const weekCells = useMemo(() => {
    const base = parseISODate(selectedDate) || new Date();
    const dayOfWeek = base.getDay();
    const sunday = new Date(base);
    sunday.setDate(base.getDate() - dayOfWeek);

    const cells = [];
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(sunday);
      d.setDate(sunday.getDate() + i);
      cells.push({
        day: d.getDate(),
        weekday: WEEKDAYS[i],
        dateISO: toISODate(d),
      });
    }
    return cells;
  }, [selectedDate]);

  const selectedDayTasks = useMemo(
    () => tasksByDate[selectedDate] || [],
    [tasksByDate, selectedDate]
  );

  const upcomingDeadlines = useMemo(
    () =>
      filteredTasks
        .filter((t) => t.status !== TASK_STATUSES.COMPLETED && t.dueDate >= getTodayISO())
        .sort((a, b) => (a.dueDate || '').localeCompare(b.dueDate || ''))
        .slice(0, 5),
    [filteredTasks]
  );

  const monthTitle = new Date(cursorMonth.year, cursorMonth.month, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const shiftMonth = (delta) => {
    setCursorMonth((prev) => {
      const next = new Date(prev.year, prev.month + delta, 1);
      return { year: next.getFullYear(), month: next.getMonth() };
    });
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.topRow}>
          <Text style={[styles.screenTitle, { color: colors.textPrimary, fontSize: scaleFont(24) }]}>
            Planner
          </Text>
          <View style={[styles.toggleWrap, { backgroundColor: colors.surfaceSecondary }]}>
            {['month', 'week'].map((mode) => (
              <TouchableOpacity
                key={mode}
                onPress={() => setViewMode(mode)}
                style={[
                  styles.toggleBtn,
                  viewMode === mode && { backgroundColor: colors.primary },
                ]}
              >
                <Text
                  style={[
                    styles.toggleText,
                    { color: viewMode === mode ? colors.textInverse : colors.textSecondary },
                  ]}
                >
                  {mode === 'month' ? 'Monthly' : 'Weekly'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Category Filter */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroll}
        >
          <FilterChip
            label="All"
            selected={selectedCategory === 'All'}
            onPress={() => setSelectedCategory('All')}
          />
          {CATEGORIES.map((cat) => (
            <FilterChip
              key={cat.id}
              label={cat.label}
              icon={cat.icon}
              selected={selectedCategory === cat.id}
              activeColor={cat.color}
              onPress={() => setSelectedCategory(cat.id)}
            />
          ))}
        </ScrollView>

        {/* Calendar Card */}
        <View
          style={[
            styles.calendarCard,
            { backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          <View style={styles.calendarHeader}>
            <TouchableOpacity onPress={() => shiftMonth(-1)} style={styles.navIcon}>
              <Ionicons name="chevron-back" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
            <Text style={[styles.monthTitle, { color: colors.textPrimary }]}>{monthTitle}</Text>
            <TouchableOpacity onPress={() => shiftMonth(1)} style={styles.navIcon}>
              <Ionicons name="chevron-forward" size={20} color={colors.textPrimary} />
            </TouchableOpacity>
          </View>

          {viewMode === 'month' ? (
            <>
              <View style={styles.weekdayRow}>
                {WEEKDAYS.map((day) => (
                  <Text key={day} style={[styles.weekdayText, { color: colors.textMuted }]}>
                    {day}
                  </Text>
                ))}
              </View>
              <View style={styles.grid}>
                {monthCells.map((cell, idx) => {
                  if (!cell) return <View key={`empty-${idx}`} style={styles.cell} />;
                  const isSelected = cell.dateISO === selectedDate;
                  const isTodayCell = cell.dateISO === getTodayISO();
                  const dayTasks = tasksByDate[cell.dateISO] || [];

                  return (
                    <TouchableOpacity
                      key={cell.dateISO}
                      onPress={() => setSelectedDate(cell.dateISO)}
                      style={[
                        styles.cell,
                        isSelected && { backgroundColor: colors.primary },
                        !isSelected && isTodayCell && { borderWidth: 1, borderColor: colors.primary },
                      ]}
                    >
                      <Text
                        style={[
                          styles.cellDay,
                          { color: isSelected ? colors.textInverse : colors.textPrimary },
                        ]}
                      >
                        {cell.day}
                      </Text>
                      <View style={styles.dotsRow}>
                        {dayTasks.slice(0, 3).map((t) => (
                          <View
                            key={t.id}
                            style={[
                              styles.dot,
                              {
                                backgroundColor: isSelected
                                  ? colors.textInverse
                                  : getPriorityMeta(t.priority).color,
                              },
                            ]}
                          />
                        ))}
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </>
          ) : (
            <View style={styles.weekRow}>
              {weekCells.map((cell) => {
                const isSelected = cell.dateISO === selectedDate;
                const dayTasks = tasksByDate[cell.dateISO] || [];
                return (
                  <TouchableOpacity
                    key={cell.dateISO}
                    onPress={() => setSelectedDate(cell.dateISO)}
                    style={[
                      styles.weekCell,
                      { backgroundColor: isSelected ? colors.primary : colors.surfaceSecondary },
                    ]}
                  >
                    <Text
                      style={[
                        styles.weekLabel,
                        { color: isSelected ? colors.textInverse : colors.textMuted },
                      ]}
                    >
                      {cell.weekday}
                    </Text>
                    <Text
                      style={[
                        styles.weekNum,
                        { color: isSelected ? colors.textInverse : colors.textPrimary },
                      ]}
                    >
                      {cell.day}
                    </Text>
                    <Text
                      style={[
                        styles.weekCount,
                        { color: isSelected ? colors.textInverse : colors.primary },
                      ]}
                    >
                      {dayTasks.length > 0 ? `${dayTasks.length}t` : '·'}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          )}
        </View>

        {/* Selected Day Schedule */}
        <View style={styles.scheduleHeader}>
          <View>
            <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
              Schedule • {formatDisplayDate(selectedDate)}
            </Text>
            <Text style={[styles.sectionSub, { color: colors.textSecondary }]}>
              {selectedDate} ({selectedDayTasks.length} scheduled)
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => navigation.navigate('AddTask', { prefillDueDate: selectedDate })}
            style={[styles.addDateBtn, { backgroundColor: colors.primarySoft }]}
          >
            <Ionicons name="add" size={16} color={colors.primary} />
            <Text style={[styles.addDateText, { color: colors.primary }]}>Add Here</Text>
          </TouchableOpacity>
        </View>

        {selectedDayTasks.length === 0 ? (
          <EmptyState
            icon="calendar-clear-outline"
            title="No tasks on this date"
            subtitle="Tap 'Add Here' to schedule a task for this day."
            actionLabel="Schedule Task"
            onAction={() => navigation.navigate('AddTask', { prefillDueDate: selectedDate })}
          />
        ) : (
          selectedDayTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onPress={(t) => navigation.navigate('TaskDetail', { taskId: t.id })}
              onToggleStatus={toggleTaskStatus}
            />
          ))
        )}

        {/* Upcoming Deadlines */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginTop: SPACING.lg, marginBottom: SPACING.md }]}>
          Upcoming Deadlines
        </Text>
        {upcomingDeadlines.map((task) => (
          <TaskCard
            key={`up-${task.id}`}
            task={task}
            onPress={(t) => navigation.navigate('TaskDetail', { taskId: t.id })}
            onToggleStatus={toggleTaskStatus}
          />
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { paddingTop: SPACING.md, paddingBottom: SPACING.xxxl },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  screenTitle: { fontWeight: '700' },
  toggleWrap: { flexDirection: 'row', borderRadius: RADII.pill, padding: 3 },
  toggleBtn: { paddingHorizontal: SPACING.md, paddingVertical: 6, borderRadius: RADII.pill },
  toggleText: { fontSize: 12, fontWeight: '600' },
  chipScroll: { flexGrow: 0, marginBottom: SPACING.md },
  calendarCard: {
    borderRadius: RADII.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    marginBottom: SPACING.xl,
    ...SHADOWS.card,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  navIcon: { padding: 6 },
  monthTitle: { fontSize: 16, fontWeight: '700' },
  weekdayRow: { flexDirection: 'row', marginBottom: SPACING.xs },
  weekdayText: { flex: 1, textAlign: 'center', fontSize: 11, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: {
    width: '14.285%',
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: RADII.md,
  },
  cellDay: { fontSize: 13, fontWeight: '600' },
  dotsRow: { flexDirection: 'row', gap: 2, marginTop: 3, height: 5 },
  dot: { width: 4, height: 4, borderRadius: 2 },
  weekRow: { flexDirection: 'row', gap: 6 },
  weekCell: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: SPACING.md,
    borderRadius: RADII.md,
  },
  weekLabel: { fontSize: 11, fontWeight: '600' },
  weekNum: { fontSize: 16, fontWeight: '700', marginTop: 4 },
  weekCount: { fontSize: 11, fontWeight: '700', marginTop: 2 },
  scheduleHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700' },
  sectionSub: { fontSize: 12, marginTop: 2 },
  addDateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.pill,
    gap: 4,
  },
  addDateText: { fontSize: 12, fontWeight: '700' },
});
