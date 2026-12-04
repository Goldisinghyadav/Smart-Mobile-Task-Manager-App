/**
 * Memoized Task Card Component
 *
 * Wrapped in React.memo() so FlatList only re-renders a card when its
 * specific task data changes—a key React Native performance best practice.
 */

import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { getCategoryMeta, getPriorityMeta, TASK_STATUSES } from '../constants/taskConstants';
import { COLORS, RADII, SHADOWS, SPACING } from '../constants/theme';
import { formatDisplayDate, isOverdue } from '../utils/dateUtils';

export const TaskCard = React.memo(function TaskCard({ task, onPress, onToggleStatus }) {
  const isCompleted = task.status === TASK_STATUSES.COMPLETED;
  const overdue = isOverdue(task.dueDate, task.status);
  const categoryMeta = getCategoryMeta(task.category);
  const priorityMeta = getPriorityMeta(task.priority);

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={() => onPress(task)}
      style={[styles.card, isCompleted && styles.cardCompleted]}
    >
      <TouchableOpacity
        onPress={() => onToggleStatus(task.id)}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isCompleted }}
        accessibilityLabel={`Mark ${task.title} as ${isCompleted ? 'pending' : 'completed'}`}
        style={[
          styles.checkbox,
          isCompleted && { backgroundColor: COLORS.success, borderColor: COLORS.success },
        ]}
      >
        {isCompleted ? <Ionicons name="checkmark" size={15} color={COLORS.textInverse} /> : null}
      </TouchableOpacity>

      <View style={styles.body}>
        <View style={styles.titleRow}>
          <Text
            numberOfLines={1}
            style={[styles.title, isCompleted && styles.titleCompleted]}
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
          <Text numberOfLines={2} style={styles.description}>
            {task.description}
          </Text>
        ) : null}

        <View style={styles.metaRow}>
          <View style={[styles.categoryChip, { backgroundColor: categoryMeta.bg }]}>
            <Ionicons name={categoryMeta.icon} size={12} color={categoryMeta.color} />
            <Text style={[styles.categoryText, { color: categoryMeta.color }]}>
              {categoryMeta.label}
            </Text>
          </View>

          <View style={styles.dateRow}>
            <Ionicons
              name={overdue ? 'warning-outline' : 'calendar-outline'}
              size={13}
              color={overdue ? COLORS.danger : COLORS.textMuted}
            />
            <Text style={[styles.dateText, overdue && styles.overdueText]}>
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
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  cardCompleted: {
    opacity: 0.72,
    backgroundColor: '#FAFBFC',
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: COLORS.border,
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
    color: COLORS.textPrimary,
  },
  titleCompleted: {
    textDecorationLine: 'line-through',
    color: COLORS.textMuted,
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
    color: COLORS.textSecondary,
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
  dateRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginLeft: 4,
  },
  overdueText: {
    color: COLORS.danger,
    fontWeight: '600',
  },
});
