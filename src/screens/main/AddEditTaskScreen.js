/**
 * Add / Edit Task Screen (TaskFlow Pro)
 * Supports Title, Description, Notes, Quick Due Dates, Priority, Category,
 * Kanban Status (To Do / In Progress / Completed), Recurrence, Time Estimate,
 * and Attachment Links/Notes.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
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
import {
  CATEGORIES,
  PRIORITIES,
  RECURRENCE_OPTIONS,
  TASK_STATUSES,
} from '../../constants/taskConstants';
import { RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useResponsive } from '../../hooks/useResponsive';
import { useTasks } from '../../hooks/useTasks';
import { useTheme } from '../../hooks/useTheme';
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
  const { colors } = useTheme();
  const { horizontalPadding, cardPadding } = useResponsive();
  const { tasks, addTask, updateTask } = useTasks();

  const editTaskId = route?.params?.taskId || null;
  const prefillDueDate = route?.params?.prefillDueDate || null;

  const existingTask = useMemo(
    () => (editTaskId ? tasks.find((t) => t.id === editTaskId) : null),
    [editTaskId, tasks]
  );
  const isEditMode = Boolean(existingTask);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [notes, setNotes] = useState('');
  const [dueDate, setDueDate] = useState(prefillDueDate || getOffsetDateISO(0));
  const [priority, setPriority] = useState('Medium');
  const [category, setCategory] = useState('Personal');
  const [status, setStatus] = useState(TASK_STATUSES.PENDING);
  const [recurrence, setRecurrence] = useState('none');
  const [estimatedMinutes, setEstimatedMinutes] = useState('30');
  const [attachmentNote, setAttachmentNote] = useState('');
  const [errors, setErrors] = useState({});
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (existingTask) {
      setTitle(existingTask.title || '');
      setDescription(existingTask.description || '');
      setNotes(existingTask.notes || '');
      setDueDate(existingTask.dueDate || getOffsetDateISO(0));
      setPriority(existingTask.priority || 'Medium');
      setCategory(existingTask.category || 'Personal');
      setStatus(existingTask.status || TASK_STATUSES.PENDING);
      setRecurrence(existingTask.recurrence || 'none');
      setEstimatedMinutes(String(existingTask.estimatedMinutes ?? 30));
      setAttachmentNote(existingTask.attachments?.[0] || '');
    } else if (prefillDueDate) {
      setDueDate(prefillDueDate);
    }
  }, [existingTask, prefillDueDate]);

  const handleSave = async () => {
    const validationErrors = validateTaskForm({ title, dueDate });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setIsSaving(true);

    const attachments = attachmentNote.trim() ? [attachmentNote.trim()] : [];
    const parsedEst = Math.max(5, Number(estimatedMinutes) || 30);

    try {
      if (isEditMode) {
        await updateTask(existingTask.id, {
          title: title.trim(),
          description: description.trim(),
          notes: notes.trim(),
          dueDate: dueDate.trim(),
          priority,
          category,
          status,
          recurrence,
          estimatedMinutes: parsedEst,
          attachments,
        });
        navigation.goBack();
      } else {
        await addTask({
          title,
          description,
          notes,
          dueDate: dueDate.trim(),
          priority,
          category,
          status,
          recurrence,
          estimatedMinutes: parsedEst,
          attachments,
        });
        showNoticeDialog('Task Created', 'Saved to local SQLite and synced.');
        navigation.goBack();
      }
    } catch (error) {
      showNoticeDialog('Save Error', error.message || 'Could not save task.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['bottom']}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.card,
              {
                padding: cardPadding,
                backgroundColor: colors.surface,
                borderColor: colors.borderLight,
              },
            ]}
          >
            <AppInput
              label="Task Title *"
              value={title}
              onChangeText={(text) => {
                setTitle(text);
                if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
              }}
              placeholder="e.g. Build TaskFlow Pro analytics"
              icon="create-outline"
              error={errors.title}
            />

            <AppInput
              label="Description"
              value={description}
              onChangeText={setDescription}
              placeholder="Short summary..."
              icon="document-text-outline"
              multiline
            />

            <AppInput
              label="Notes"
              value={notes}
              onChangeText={setNotes}
              placeholder="Detailed notes or acceptance criteria..."
              icon="reader-outline"
              multiline
            />

            <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>Quick Due Date</Text>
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

            <AppInput
              label="Estimated Time (minutes)"
              value={estimatedMinutes}
              onChangeText={setEstimatedMinutes}
              placeholder="30"
              icon="timer-outline"
              keyboardType="numeric"
            />

            <AppInput
              label="Attachment / Reference Link (optional)"
              value={attachmentNote}
              onChangeText={setAttachmentNote}
              placeholder="https://... or file reference"
              icon="attach-outline"
              autoCapitalize="none"
            />

            <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>Priority</Text>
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

            <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>Category</Text>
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

            <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>Recurrence</Text>
            <View style={styles.chipWrap}>
              {RECURRENCE_OPTIONS.map((r) => (
                <FilterChip
                  key={r.id}
                  label={r.label}
                  selected={recurrence === r.id}
                  onPress={() => setRecurrence(r.id)}
                />
              ))}
            </View>

            <Text style={[styles.sectionLabel, { color: colors.textPrimary }]}>Status</Text>
            <View style={styles.statusRow}>
              {[
                { key: TASK_STATUSES.PENDING, label: 'To Do', color: colors.warning },
                { key: TASK_STATUSES.IN_PROGRESS, label: 'In Progress', color: colors.info },
                { key: TASK_STATUSES.COMPLETED, label: 'Done', color: colors.success },
              ].map((s) => {
                const active = status === s.key;
                return (
                  <TouchableOpacity
                    key={s.key}
                    onPress={() => setStatus(s.key)}
                    style={[
                      styles.statusOption,
                      {
                        backgroundColor: active ? colors.primarySoft : colors.surfaceSecondary,
                        borderColor: active ? s.color : colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusOptionText,
                        { color: active ? s.color : colors.textSecondary },
                      ]}
                    >
                      {s.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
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
  safeArea: { flex: 1 },
  flex: { flex: 1 },
  scrollContent: { paddingTop: SPACING.md, paddingBottom: SPACING.xxxl },
  card: {
    borderRadius: RADII.xl,
    borderWidth: 1,
    ...SHADOWS.card,
  },
  sectionLabel: {
    fontSize: 13,
    fontWeight: '600',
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
    gap: SPACING.sm,
    marginBottom: SPACING.xl,
  },
  statusOption: {
    flex: 1,
    height: 44,
    borderRadius: RADII.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  statusOptionText: { fontSize: 13, fontWeight: '700' },
  submitBtn: { marginTop: SPACING.xs },
});
