/**
 * Task Detail Screen
 * Displays full task details, due date, priority, category, completion status,
 * storage/API origin, quick status toggle, Edit button, and Delete with confirmation.
 */

import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../components/AppButton';
import { EmptyState } from '../../components/EmptyState';
import { getCategoryMeta, getPriorityMeta, TASK_STATUSES } from '../../constants/taskConstants';
import { COLORS, RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useResponsive } from '../../hooks/useResponsive';
import { useTasks } from '../../hooks/useTasks';
import { formatDisplayDate, isOverdue } from '../../utils/dateUtils';
import { showConfirmDialog } from '../../utils/platformAlert';

export function TaskDetailScreen({ navigation, route }) {
  const { taskId } = route.params || {};
  const { horizontalPadding, cardPadding, scaleFont } = useResponsive();
  const { tasks, settings, toggleTaskStatus, deleteTask } = useTasks();

  const task = useMemo(() => tasks.find((t) => t.id === taskId), [tasks, taskId]);

  if (!task) {
    return (
      <SafeAreaView style={styles.safeArea}>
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
      message: `Are you sure you want to delete "${task.title}"? This action cannot be undone.`,
      confirmText: 'Delete',
      onConfirm: performDelete,
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.card, { padding: cardPadding }]}>
          {/* Status & Priority Badges */}
          <View style={styles.badgeRow}>
            <View
              style={[
                styles.badge,
                { backgroundColor: isCompleted ? COLORS.successSoft : COLORS.warningSoft },
              ]}
            >
              <Ionicons
                name={isCompleted ? 'checkmark-circle' : 'time'}
                size={14}
                color={isCompleted ? COLORS.success : COLORS.warning}
              />
              <Text
                style={[
                  styles.badgeText,
                  { color: isCompleted ? COLORS.success : COLORS.warning },
                ]}
              >
                {isCompleted ? 'Completed' : 'Pending'}
              </Text>
            </View>

            <View style={[styles.badge, { backgroundColor: priorityMeta.bg }]}>
              <Ionicons name={priorityMeta.icon} size={14} color={priorityMeta.color} />
              <Text style={[styles.badgeText, { color: priorityMeta.color }]}>
                {priorityMeta.label} Priority
              </Text>
            </View>
          </View>

          <Text style={[styles.title, { fontSize: scaleFont(22) }]}>{task.title}</Text>

          <Text style={styles.description}>
            {task.description ? task.description : 'No description provided for this task.'}
          </Text>

          <View style={styles.divider} />

          {/* Metadata rows */}
          <View style={styles.metaItem}>
            <View style={styles.metaLabelWrap}>
              <Ionicons name="folder-outline" size={18} color={COLORS.textSecondary} />
              <Text style={styles.metaLabel}>Category</Text>
            </View>
            <View style={[styles.categoryPill, { backgroundColor: categoryMeta.bg }]}>
              <Ionicons name={categoryMeta.icon} size={14} color={categoryMeta.color} />
              <Text style={[styles.categoryText, { color: categoryMeta.color }]}>
                {categoryMeta.label}
              </Text>
            </View>
          </View>

          <View style={styles.metaItem}>
            <View style={styles.metaLabelWrap}>
              <Ionicons name="calendar-outline" size={18} color={COLORS.textSecondary} />
              <Text style={styles.metaLabel}>Due Date</Text>
            </View>
            <Text style={[styles.metaValue, overdue && styles.overdueValue]}>
              {formatDisplayDate(task.dueDate)} ({task.dueDate || 'N/A'})
              {overdue ? ' • Overdue' : ''}
            </Text>
          </View>

          <View style={styles.metaItem}>
            <View style={styles.metaLabelWrap}>
              <Ionicons name="cloud-done-outline" size={18} color={COLORS.textSecondary} />
              <Text style={styles.metaLabel}>Data Source</Text>
            </View>
            <Text style={styles.metaValue}>
              {task.source === 'api'
                ? 'JSONPlaceholder Demo API + Local Storage'
                : 'Created Locally (AsyncStorage)'}
            </Text>
          </View>
        </View>

        {/* Action Buttons */}
        <View style={styles.actions}>
          <AppButton
            title={isCompleted ? 'Mark as Pending' : 'Mark as Completed'}
            onPress={() => toggleTaskStatus(task.id)}
            icon={isCompleted ? 'refresh-outline' : 'checkmark-done-outline'}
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
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    padding: SPACING.xl,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 5,
    borderRadius: RADII.pill,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '700',
    marginLeft: 5,
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: COLORS.textPrimary,
    lineHeight: 29,
  },
  description: {
    fontSize: 15,
    color: COLORS.textSecondary,
    marginTop: SPACING.md,
    lineHeight: 22,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderLight,
    marginVertical: SPACING.xl,
  },
  metaItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md + 2,
  },
  metaLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginLeft: SPACING.sm,
  },
  metaValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textPrimary,
    maxWidth: '58%',
    textAlign: 'right',
  },
  overdueValue: {
    color: COLORS.danger,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '600',
    marginLeft: 5,
  },
  actions: {
    marginTop: SPACING.xl,
  },
  actionGap: {
    marginTop: SPACING.md,
  },
});
