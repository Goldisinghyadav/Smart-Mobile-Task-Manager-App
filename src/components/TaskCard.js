/**
 * Theme-aware Memoized Task Card Component
 */

import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getCategoryMeta, getPriorityMeta, TASK_STATUSES } from '../constants/taskConstants';
import { RADII, SHADOWS, SPACING } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';
import { formatDisplayDate, isOverdue } from '../utils/dateUtils';

export const TaskCard = React.memo(function TaskCard({ task, onPress, onToggleStatus }) {
  const { colors } = useTheme();
  const isCompleted = task.status === TASK_STATUSES.COMPLETED;
  const isInProgress = task.status === TASK_STATUSES.IN_PROGRESS;
  const overdue = isOverdue(task.dueDate, task.status);
  const categoryMeta = getCategoryMeta(task.category);
  const priorityMeta = getPriorityMeta(task.priority);

  const subtasksTotal = task.subtasks?.length || 0;
  const subtasksDone = task.subtasks?.filter((s) => s.completed).length || 0;

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => onPress(task)}
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.borderLight,
        },
        isCompleted && styles.cardCompleted,
      ]}
    >
      <TouchableOpacity
        onPress={() => onToggleStatus(task.id)}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isCompleted }}
        accessibilityLabel={`Mark ${task.title} as ${isCompleted ? 'pending' : 'completed'}`}
        style={[
          styles.checkbox,
          { borderColor: colors.border },
          isCompleted && { backgroundColor: colors.success, borderColor: colors.success },
        ]}
      >
        {isCompleted ? <Ionicons name="checkmark" size={15} color={colors.textInverse} /> : null}
      </TouchableOpacity>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text
            numberOfLines={1}
            style={[
              styles.title,
              { color: colors.textPrimary },
              isCompleted && [styles.titleCompleted, { color: colors.textMuted }],
            ]}
          >
            {task.title}
          </Text>
          <View style={[styles.priorityBadge, { backgroundColor: priorityMeta.bg }]}>
            <Text style={[styles.priorityText, { color: priorityMeta.color }]}>
              {priorityMeta.label}
            </Text>
          </View>
        </View>

        {task.description ? (
          <Text numberOfLines={2} style={[styles.description, { color: colors.textSecondary }]}>
            {task.description}
          </Text>
        ) : null}

        <View style={styles.metaRow}>
          <View style={styles.leftMeta}>
            <View style={[styles.categoryChip, { backgroundColor: categoryMeta.bg }]}>
              <Ionicons name={categoryMeta.icon} size={12} color={categoryMeta.color} />
              <Text style={[styles.categoryText, { color: categoryMeta.color }]}>
                {categoryMeta.label}
              </Text>
            </View>

            {isInProgress ? (
              <View style={[styles.statusChip, { backgroundColor: colors.infoSoft }]}>
                <Text style={[styles.statusChipText, { color: colors.info }]}>In Progress</Text>
              </View>
            ) : null}

            {subtasksTotal > 0 ? (
              <View style={styles.subtaskPill}>
                <Ionicons name="git-branch-outline" size={11} color={colors.textSecondary} />
                <Text style={[styles.subtaskText, { color: colors.textSecondary }]}>
                  {subtasksDone}/{subtasksTotal}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.dateRow}>
            <Ionicons
              name={overdue ? 'warning-outline' : 'calendar-outline'}
              size={13}
              color={overdue ? colors.danger : colors.textMuted}
            />
            <Text
              style={[
                styles.dateText,
                { color: colors.textSecondary },
                overdue && { color: colors.danger, fontWeight: '600' },
              ]}
            >
              {formatDisplayDate(task.dueDate)}
              {overdue ? ' • Overdue' : ''}
            </Text>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    ...SHADOWS.card,
  },
  cardCompleted: {
    opacity: 0.7,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
    marginTop: 2,
  },
  body: {
    flex: 1,
    minWidth: 0,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  title: {
    flex: 1,
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '600',
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
  },
  priorityBadge: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADII.pill,
  },
  priorityText: {
    fontSize: 11,
    fontWeight: '700',
  },
  description: {
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  leftMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  categoryChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.sm + 2,
    paddingVertical: 4,
    borderRadius: RADII.pill,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: '600',
    marginLeft: 4,
  },
  statusChip: {
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADII.pill,
  },
  statusChipText: {
    fontSize: 10,
    fontWeight: '700',
  },
  subtaskPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  subtaskText: {
    fontSize: 11,
    fontWeight: '600',
  },
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 12,
    marginLeft: 4,
  },
});
