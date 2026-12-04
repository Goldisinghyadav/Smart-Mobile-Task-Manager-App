/**
 * Add / Edit Task Screen
 * Dual-purpose form screen:
 * - When opened from the "Add Task" bottom tab, creates a new task.
 * - When opened from TaskDetail with `route.params.taskId`, edits the existing task.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '../../components/AppButton';
import { AppInput } from '../../components/AppInput';
import { FilterChip } from '../../components/FilterChip';
import { CATEGORIES, PRIORITIES, TASK_STATUSES } from '../../constants/taskConstants';
import { COLORS, RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useResponsive } from '../../hooks/useResponsive';
import { useTasks } from '../../hooks/useTasks';
import { getOffsetDateISO } from '../../utils/dateUtils';
import { showNoticeDialog } from '../../utils/platformAlert';
import { validateTaskForm } from '../../utils/validators';

const QUICK_DATES = [
  { label: 'Today', offset: 0 },
  { label: 'Tomorrow', offset: 1 },
  { label: 'In 3 Days', offset: 3 },
  { label: 'Next Week', offset: 7 },
];

export function AddEditTaskScreen({ navigation, route }) {
  const { horizontalPadding, cardPadding, scaleFont } = useResponsive();
  const { tasks, addTask, updateTask } = useTasks();
  const editTaskId = route?.params?.taskId || null;
  const existingTask = useMemo(
    () => (editTaskId ? tasks.find((t) => t.id === editTaskId) : null),
    [editTaskId, tasks]
  );
  const isEditMode = Boolean(existingTask);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(getOffsetDateISO(0));
  const [priority, setPriority] = useState('Medium');
  const [category, setCategory] = useState('Personal');
  const [status, setStatus] = useState(TASK_STATUSES.PENDING);
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (existingTask) {
      setTitle(existingTask.title || '');
      setDescription(existingTask.description || '');
      setDueDate(existingTask.dueDate || getOffsetDateISO(0));
      setPriority(existingTask.priority || 'Medium');
      setCategory(existingTask.category || 'Personal');
      setStatus(existingTask.status || TASK_STATUSES.PENDING);
    }
  }, [existingTask]);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setDueDate(getOffsetDateISO(0));
    setPriority('Medium');
    setCategory('Personal');
    setStatus(TASK_STATUSES.PENDING);
    setErrors({});
  };

  const handleSave = async () => {
    const validationErrors = validateTaskForm({ title, dueDate });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSaving(true);

    try {
      if (isEditMode) {
        await updateTask(existingTask.id, {
          title: title.trim(),
          description: description.trim(),
          dueDate: dueDate.trim(),
          priority,
          category,
          status,
        });
        navigation.goBack();
      } else {
        await addTask({
          title,
          description,
          dueDate: dueDate.trim(),
          priority,
          category,
          status,
        });
        resetForm();
        if (Platform.OS === 'web') {
          showNoticeDialog('Task Created', 'Your task has been saved locally and synced.');
          navigation.navigate('AllTasksTab');
        } else {
          Alert.alert('Task Created', 'Your task has been saved locally and synced.', [
            {
              text: 'View Tasks',
              onPress: () => navigation.navigate('AllTasksTab'),
            },
            { text: 'Add Another', style: 'cancel' },
          ]);
        }
      }
    } catch (error) {
      showNoticeDialog('Save Error', error.message || 'Could not save task.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={[isEditMode ? 'bottom' : 'top']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {!isEditMode ? (
            <Text style={[styles.screenTitle, { fontSize: scaleFont(24) }]}>
              Create New Task
            </Text>
          ) : null}
          <Text style={styles.screenSubtitle}>
            {isEditMode
              ? 'Update task details, due date, priority, or status.'
              : 'Organize your work with a clear title, priority, and due date.'}
          </Text>

          <View style={[styles.card, { padding: cardPadding }]}>
            <AppInput
              label="Task Title *"
              value={title}
              onChangeText={(text) => {
                setTitle(text);
                if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
              }}
              placeholder="e.g. Prepare React Native interview demo"
              icon="create-outline"
              error={errors.title}
            />

            <AppInput
              label="Description"
              value={description}
              onChangeText={setDescription}
              placeholder="Add notes, links, or checklist details..."
              icon="document-text-outline"
              multiline
            />

            {/* Quick Due Date Picker */}
            <Text style={styles.sectionLabel}>Quick Due Date</Text>
            <View style={styles.chipWrap}>
              {QUICK_DATES.map((preset) => {
                const targetISO = getOffsetDateISO(preset.offset);
                return (
                  <FilterChip
                    key={preset.label}
                    label={preset.label}
                    selected={dueDate === targetISO}
                    onPress={() => {
                      setDueDate(targetISO);
                      if (errors.dueDate) setErrors((prev) => ({ ...prev, dueDate: '' }));
                    }}
                  />
                );
              })}
            </View>

            <AppInput
              label="Due Date (YYYY-MM-DD)"
              value={dueDate}
              onChangeText={(text) => {
                setDueDate(text);
                if (errors.dueDate) setErrors((prev) => ({ ...prev, dueDate: '' }));
              }}
              placeholder="2026-12-10"
              icon="calendar-outline"
              error={errors.dueDate}
            />

            {/* Priority Selector */}
            <Text style={styles.sectionLabel}>Priority</Text>
            <View style={styles.chipWrap}>
              {PRIORITIES.map((p) => (
                <FilterChip
                  key={p.id}
                  label={p.label}
                  icon={p.icon}
                  selected={priority === p.id}
                  activeColor={p.color}
                  onPress={() => setPriority(p.id)}
                />
              ))}
            </View>

            {/* Category Selector */}
            <Text style={styles.sectionLabel}>Category</Text>
            <View style={styles.chipWrap}>
              {CATEGORIES.map((cat) => (
                <FilterChip
                  key={cat.id}
                  label={cat.label}
                  icon={cat.icon}
                  selected={category === cat.id}
                  activeColor={cat.color}
                  onPress={() => setCategory(cat.id)}
                />
              ))}
            </View>

            {/* Status Selector */}
            <Text style={styles.sectionLabel}>Status</Text>
            <View style={styles.statusRow}>
              <TouchableOpacity
                onPress={() => setStatus(TASK_STATUSES.PENDING)}
                style={[
                  styles.statusOption,
                  status === TASK_STATUSES.PENDING && styles.statusPendingActive,
                ]}
              >
                <Text
                  style={[
                    styles.statusOptionText,
                    status === TASK_STATUSES.PENDING && { color: COLORS.warning },
                  ]}
                >
                  Pending
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setStatus(TASK_STATUSES.COMPLETED)}
                style={[
                  styles.statusOption,
                  status === TASK_STATUSES.COMPLETED && styles.statusCompletedActive,
                ]}
              >
                <Text
                  style={[
                    styles.statusOptionText,
                    status === TASK_STATUSES.COMPLETED && { color: COLORS.success },
                  ]}
                >
                  Completed
                </Text>
              </TouchableOpacity>
            </View>

            <AppButton
              title={isEditMode ? 'Save Changes' : 'Create Task'}
              onPress={handleSave}
              loading={isSaving}
              icon={isEditMode ? 'save-outline' : 'add-circle-outline'}
              style={styles.submitBtn}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.xl,
    paddingBottom: SPACING.xxxl,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  screenSubtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: SPACING.lg,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.textPrimary,
    marginBottom: SPACING.sm,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginBottom: SPACING.lg,
  },
  statusRow: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginBottom: SPACING.xl,
  },
  statusOption: {
    flex: 1,
    height: 44,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: COLORS.surfaceSecondary,
  },
  statusPendingActive: {
    backgroundColor: COLORS.warningSoft,
    borderColor: COLORS.warning,
  },
  statusCompletedActive: {
    backgroundColor: COLORS.successSoft,
    borderColor: COLORS.success,
  },
  statusOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  submitBtn: {
    marginTop: SPACING.xs,
  },
});
