/**
 * Task Detail Screen (TaskFlow Pro)
 * Displays task details, interactive Subtasks checklist, Time tracking,
 * Recurrence, Notes, Attachments, Notification reminder trigger, Edit & Delete.
 */

import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../components/AppButton';
import { EmptyState } from '../../components/EmptyState';
import { getCategoryMeta, getPriorityMeta, TASK_STATUSES } from '../../constants/taskConstants';
import { RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useNotifications } from '../../hooks/useNotifications';
import { useResponsive } from '../../hooks/useResponsive';
import { useTasks } from '../../hooks/useTasks';
import { useTheme } from '../../hooks/useTheme';
import { formatDisplayDate, isOverdue } from '../../utils/dateUtils';
import { showConfirmDialog, showNoticeDialog } from '../../utils/platformAlert';

export function TaskDetailScreen({ navigation, route }) {
  const { taskId } = route.params || {};
  const { colors } = useTheme();
  const { horizontalPadding, cardPadding, scaleFont } = useResponsive();
  const {
    tasks,
    settings,
    toggleTaskStatus,
    updateTask,
    deleteTask,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
  } = useTasks();
  const { scheduleTaskReminder } = useNotifications();

  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');

  const task = useMemo(() => tasks.find((t) => t.id === taskId), [tasks, taskId]);

  if (!task) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]}>
        <EmptyState
          icon="document-outline"
          title="Task not found"
          subtitle="This task may have been deleted."
          actionLabel="Go Back"
          onAction={() => navigation.goBack()}
        />
      </SafeAreaView>
    );
  }

  const isCompleted = task.status === TASK_STATUSES.COMPLETED;
  const overdue = isOverdue(task.dueDate, task.status);
  const categoryMeta = getCategoryMeta(task.category);
  const priorityMeta = getPriorityMeta(task.priority);

  const performDelete = async () => {
    await deleteTask(task.id);
    navigation.goBack();
  };

  const handleDeletePress = () => {
    if (!settings.confirmBeforeDelete) {
      performDelete();
      return;
    }

    showConfirmDialog({
      title: 'Delete Task',
      message: `Are you sure you want to delete "${task.title}"?`,
      confirmText: 'Delete',
      onConfirm: performDelete,
    });
  };

  const handleAddSubtask = async () => {
    if (!newSubtaskTitle.trim()) return;
    await addSubtask(task.id, newSubtaskTitle);
    setNewSubtaskTitle('');
  };

  const handleLogTime = async (minutes) => {
    await updateTask(task.id, {
      actualMinutes: (task.actualMinutes || 0) + minutes,
    });
  };

  const handleScheduleReminder = async () => {
    const res = await scheduleTaskReminder({
      taskId: task.id,
      title: `Reminder: ${task.title}`,
      body: `Due ${formatDisplayDate(task.dueDate)} • ${task.priority} priority`,
      secondsFromNow: 5,
    });
    showNoticeDialog(
      res.scheduled ? 'Reminder Scheduled' : 'Notification Notice',
      res.scheduled
        ? 'You will receive a local notification in 5 seconds.'
        : res.reason
    );
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Main Details Card */}
        <View
          style={[
            styles.card,
            { padding: cardPadding, backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          <View style={styles.badgeRow}>
            <View
              style={[
                styles.badge,
                { backgroundColor: isCompleted ? colors.successSoft : colors.warningSoft },
              ]}
            >
              <Ionicons
                name={isCompleted ? 'checkmark-circle' : 'time'}
                size={14}
                color={isCompleted ? colors.success : colors.warning}
              />
              <Text
                style={[
                  styles.badgeText,
                  { color: isCompleted ? colors.success : colors.warning },
                ]}
              >
                {isCompleted ? 'Completed' : task.status === TASK_STATUSES.IN_PROGRESS ? 'In Progress' : 'To Do'}
              </Text>
            </View>

            <View style={[styles.badge, { backgroundColor: priorityMeta.bg }]}>
              <Ionicons name={priorityMeta.icon} size={14} color={priorityMeta.color} />
              <Text style={[styles.badgeText, { color: priorityMeta.color }]}>
                {priorityMeta.label} Priority
              </Text>
            </View>
          </View>

          <Text style={[styles.title, { color: colors.textPrimary, fontSize: scaleFont(22) }]}>
            {task.title}
          </Text>

          <Text style={[styles.description, { color: colors.textSecondary }]}>
            {task.description ? task.description : 'No description provided.'}
          </Text>

          {task.notes ? (
            <View style={[styles.notesBox, { backgroundColor: colors.surfaceElevated }]}>
              <Text style={[styles.notesLabel, { color: colors.primary }]}>Notes</Text>
              <Text style={[styles.notesText, { color: colors.textPrimary }]}>{task.notes}</Text>
            </View>
          ) : null}

          <View style={[styles.divider, { backgroundColor: colors.borderLight }]} />

          <View style={styles.metaItem}>
            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Category</Text>
            <View style={[styles.categoryPill, { backgroundColor: categoryMeta.bg }]}>
              <Ionicons name={categoryMeta.icon} size={14} color={categoryMeta.color} />
              <Text style={[styles.categoryText, { color: categoryMeta.color }]}>
                {categoryMeta.label}
              </Text>
            </View>
          </View>

          <View style={styles.metaItem}>
            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Due Date</Text>
            <Text
              style={[
                styles.metaValue,
                { color: overdue ? colors.danger : colors.textPrimary },
              ]}
            >
              {formatDisplayDate(task.dueDate)} ({task.dueDate || 'N/A'})
              {overdue ? ' • Overdue' : ''}
            </Text>
          </View>

          <View style={styles.metaItem}>
            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Recurrence</Text>
            <Text style={[styles.metaValue, { color: colors.textPrimary }]}>
              {task.recurrence && task.recurrence !== 'none' ? task.recurrence.toUpperCase() : 'One-time'}
            </Text>
          </View>

          <View style={styles.metaItem}>
            <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Time Tracking</Text>
            <View style={styles.timeRow}>
              <Text style={[styles.metaValue, { color: colors.textPrimary }]}>
                {task.actualMinutes || 0}m / {task.estimatedMinutes || 30}m est
              </Text>
              <TouchableOpacity
                onPress={() => handleLogTime(15)}
                style={[styles.logBtn, { backgroundColor: colors.primarySoft }]}
              >
                <Text style={[styles.logBtnText, { color: colors.primary }]}>+15m</Text>
              </TouchableOpacity>
            </View>
          </View>

          {task.attachments?.length > 0 ? (
            <View style={styles.metaItem}>
              <Text style={[styles.metaLabel, { color: colors.textSecondary }]}>Attachment</Text>
              <Text numberOfLines={1} style={[styles.metaValue, { color: colors.primary }]}>
                {task.attachments[0]}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Subtasks Checklist Card */}
        <View
          style={[
            styles.card,
            {
              padding: cardPadding,
              backgroundColor: colors.surface,
              borderColor: colors.borderLight,
              marginTop: SPACING.lg,
            },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Subtasks ({task.subtasks?.filter((s) => s.completed).length || 0}/
            {task.subtasks?.length || 0})
          </Text>

          <View style={styles.subAddRow}>
            <TextInput
              value={newSubtaskTitle}
              onChangeText={setNewSubtaskTitle}
              placeholder="Add a subtask..."
              placeholderTextColor={colors.textMuted}
              style={[
                styles.subInput,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />
            <TouchableOpacity
              onPress={handleAddSubtask}
              style={[styles.subAddBtn, { backgroundColor: colors.primary }]}
            >
              <Ionicons name="add" size={20} color={colors.textInverse} />
            </TouchableOpacity>
          </View>

          {(task.subtasks || []).map((sub) => (
            <View key={sub.id} style={styles.subRow}>
              <TouchableOpacity
                onPress={() => toggleSubtask(task.id, sub.id)}
                style={styles.subLeft}
              >
                <Ionicons
                  name={sub.completed ? 'checkbox' : 'square-outline'}
                  size={20}
                  color={sub.completed ? colors.success : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.subTitle,
                    { color: sub.completed ? colors.textMuted : colors.textPrimary },
                    sub.completed && styles.strike,
                  ]}
                >
                  {sub.title}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity onPress={() => deleteSubtask(task.id, sub.id)}>
                <Ionicons name="close-outline" size={18} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
          ))}
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <AppButton
            title={isCompleted ? 'Mark as To Do' : 'Mark as Completed'}
            onPress={() => toggleTaskStatus(task.id)}
            icon={isCompleted ? 'refresh-outline' : 'checkmark-done-outline'}
          />

          <AppButton
            title="Schedule 5s Reminder"
            variant="secondary"
            icon="notifications-outline"
            onPress={handleScheduleReminder}
            style={styles.actionGap}
          />

          <AppButton
            title="Edit Task"
            variant="outline"
            icon="create-outline"
            onPress={() => navigation.navigate('EditTask', { taskId: task.id })}
            style={styles.actionGap}
          />

          <AppButton
            title="Delete Task"
            variant="danger"
            icon="trash-outline"
            onPress={handleDeletePress}
            style={styles.actionGap}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { paddingTop: SPACING.md, paddingBottom: SPACING.xxxl },
  card: {
    borderRadius: RADII.xl,
    borderWidth: 1,
    ...SHADOWS.card,
  },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.md },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  badgeText: { fontSize: 12, fontWeight: '700', marginLeft: 5 },
  title: { fontWeight: '700', lineHeight: 28 },
  description: { fontSize: 14, marginTop: SPACING.sm, lineHeight: 21 },
  notesBox: {
    marginTop: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADII.md,
  },
  notesLabel: { fontSize: 11, fontWeight: '700', textTransform: 'uppercase', marginBottom: 4 },
  notesText: { fontSize: 13, lineHeight: 19 },
  divider: { height: 1, marginVertical: SPACING.lg },
  metaItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  metaLabel: { fontSize: 13 },
  metaValue: { fontSize: 13, fontWeight: '600', maxWidth: '60%', textAlign: 'right' },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  categoryText: { fontSize: 12, fontWeight: '600', marginLeft: 5 },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  logBtn: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADII.pill },
  logBtnText: { fontSize: 11, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '700', marginBottom: SPACING.md },
  subAddRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md },
  subInput: {
    flex: 1,
    height: 42,
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    fontSize: 13,
  },
  subAddBtn: {
    width: 42,
    height: 42,
    borderRadius: RADII.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  subLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, gap: 8 },
  subTitle: { fontSize: 14, flex: 1 },
  strike: { textDecorationLine: 'line-through' },
  actions: { marginTop: SPACING.xl },
  actionGap: { marginTop: SPACING.md },
});
