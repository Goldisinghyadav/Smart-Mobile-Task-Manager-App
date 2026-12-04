/**
 * Smart Productivity Assistant Screen
 * Rule-based assistant (architected for future LLM API integration) providing:
 * - Natural-language task creation
 * - Daily summary & "Complete First" recommendation
 * - Overdue alerts, subtask breakdown suggestions, and daily schedule
 */

import React, { useMemo, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../components/AppButton';
import { RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useFocus } from '../../hooks/useFocus';
import { useResponsive } from '../../hooks/useResponsive';
import { useTasks } from '../../hooks/useTasks';
import { useTheme } from '../../hooks/useTheme';
import { showNoticeDialog } from '../../utils/platformAlert';
import {
  generateAssistantInsights,
  parseNaturalLanguageTask,
} from '../../utils/productivityHelpers';

export function AssistantScreen({ navigation }) {
  const { colors } = useTheme();
  const { horizontalPadding, scaleFont } = useResponsive();
  const { tasks, addTask, addSubtask } = useTasks();
  const { sessions } = useFocus();

  const [nlInput, setNlInput] = useState('');
  const insights = useMemo(
    () => generateAssistantInsights(tasks, sessions),
    [tasks, sessions]
  );

  const handleQuickNLCreate = async () => {
    const parsed = parseNaturalLanguageTask(nlInput);
    if (!parsed) return;
    await addTask(parsed);
    setNlInput('');
    showNoticeDialog(
      'Task Created',
      `Added "${parsed.title}" (${parsed.priority}, ${parsed.category}, due ${parsed.dueDate}, ~${parsed.estimatedMinutes}m).`
    );
  };

  const handleBreakDownTask = async (task) => {
    await addSubtask(task.id, `Outline scope for: ${task.title}`);
    await addSubtask(task.id, `Core execution block (${Math.round((task.estimatedMinutes || 60) / 2)}m)`);
    await addSubtask(task.id, 'Final review & wrap-up');
    showNoticeDialog('Subtasks Added', `Created 3 actionable subtasks for "${task.title}".`);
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
          {/* Natural-Language Quick Capture */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.borderLight },
            ]}
          >
            <View style={styles.cardHeader}>
              <Ionicons name="sparkles" size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.textPrimary, fontSize: scaleFont(16) }]}>
                Natural-Language Task Capture
              </Text>
            </View>
            <Text style={[styles.helperText, { color: colors.textSecondary }]}>
              Try: &quot;Prepare SQLite notes tomorrow high priority #Study 45m&quot;
            </Text>
            <TextInput
              value={nlInput}
              onChangeText={setNlInput}
              placeholder="Describe a task naturally..."
              placeholderTextColor={colors.textMuted}
              style={[
                styles.nlInput,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />
            <AppButton
              title="Parse & Create Task"
              icon="flash-outline"
              onPress={handleQuickNLCreate}
              disabled={!nlInput.trim()}
            />
          </View>

          {/* Daily Summary */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.borderLight },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
              Daily Summary
            </Text>
            <Text style={[styles.summaryBody, { color: colors.textSecondary }]}>
              {insights.summary}
            </Text>
          </View>

          {/* Recommended First Task */}
          {insights.topTask ? (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.primary },
              ]}
            >
              <Text style={[styles.badgeLabel, { color: colors.primary }]}>
                RECOMMENDED FIRST TASK
              </Text>
              <Text style={[styles.topTaskTitle, { color: colors.textPrimary }]}>
                {insights.topTask.title}
              </Text>
              <Text style={[styles.summaryBody, { color: colors.textSecondary }]}>
                {insights.topTask.priority} priority • {insights.topTask.category} • Due{' '}
                {insights.topTask.dueDate}
              </Text>
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('TaskDetail', { taskId: insights.topTask.id })
                }
                style={[styles.inlineBtn, { backgroundColor: colors.primarySoft }]}
              >
                <Text style={[styles.inlineBtnText, { color: colors.primary }]}>
                  Open Task
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}

          {/* Overdue Alerts */}
          {insights.overdueTasks.length > 0 ? (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.dangerSoft, borderColor: colors.danger },
              ]}
            >
              <Text style={[styles.cardTitle, { color: colors.danger }]}>
                Overdue Attention ({insights.overdueTasks.length})
              </Text>
              {insights.overdueTasks.slice(0, 3).map((t) => (
                <TouchableOpacity
                  key={t.id}
                  onPress={() => navigation.navigate('TaskDetail', { taskId: t.id })}
                  style={styles.listRow}
                >
                  <Ionicons name="alert-circle-outline" size={16} color={colors.danger} />
                  <Text style={[styles.listText, { color: colors.textPrimary }]}>
                    {t.title} ({t.dueDate})
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          ) : null}

          {/* Large Task Breakdown */}
          {insights.largeTasks.length > 0 ? (
            <View
              style={[
                styles.card,
                { backgroundColor: colors.surface, borderColor: colors.borderLight },
              ]}
            >
              <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
                Break Large Tasks into Subtasks
              </Text>
              {insights.largeTasks.slice(0, 3).map((t) => (
                <View key={t.id} style={styles.splitRow}>
                  <View style={styles.splitInfo}>
                    <Text style={[styles.splitTitle, { color: colors.textPrimary }]}>
                      {t.title}
                    </Text>
                    <Text style={[styles.splitSub, { color: colors.textSecondary }]}>
                      Estimated {t.estimatedMinutes}m • No subtasks yet
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => handleBreakDownTask(t)}
                    style={[styles.splitBtn, { backgroundColor: colors.primarySoft }]}
                  >
                    <Text style={[styles.splitBtnText, { color: colors.primary }]}>
                      Split
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          ) : null}

          {/* Recommended Daily Schedule */}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.borderLight },
            ]}
          >
            <Text style={[styles.cardTitle, { color: colors.textPrimary, marginBottom: SPACING.md }]}>
              Recommended Daily Schedule
            </Text>
            {insights.recommendedSchedule.length === 0 ? (
              <Text style={[styles.summaryBody, { color: colors.textSecondary }]}>
                Add pending tasks to generate a time-blocked schedule.
              </Text>
            ) : (
              insights.recommendedSchedule.map((block) => (
                <View key={block.task.id} style={styles.scheduleRow}>
                  <Text style={[styles.slotTime, { color: colors.primary }]}>{block.slot}</Text>
                  <View style={styles.slotBody}>
                    <Text style={[styles.slotTitle, { color: colors.textPrimary }]}>
                      {block.task.title}
                    </Text>
                    <Text style={[styles.slotMeta, { color: colors.textSecondary }]}>
                      ~{block.duration}m • {block.task.priority}
                    </Text>
                  </View>
                </View>
              ))
            )}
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
    padding: SPACING.lg,
    borderWidth: 1,
    marginBottom: SPACING.lg,
    ...SHADOWS.card,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: 6 },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  helperText: { fontSize: 12, marginBottom: SPACING.md },
  nlInput: {
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.md,
    fontSize: 14,
    marginBottom: SPACING.md,
  },
  summaryBody: { fontSize: 13, lineHeight: 20, marginTop: 6 },
  badgeLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 0.6 },
  topTaskTitle: { fontSize: 18, fontWeight: '700', marginTop: 4 },
  inlineBtn: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.pill,
    marginTop: SPACING.md,
  },
  inlineBtnText: { fontSize: 12, fontWeight: '700' },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: SPACING.sm },
  listText: { flex: 1, fontSize: 13, fontWeight: '500' },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    gap: SPACING.sm,
  },
  splitInfo: { flex: 1 },
  splitTitle: { fontSize: 14, fontWeight: '600' },
  splitSub: { fontSize: 12, marginTop: 2 },
  splitBtn: { paddingHorizontal: SPACING.md, paddingVertical: 6, borderRadius: RADII.pill },
  splitBtnText: { fontSize: 12, fontWeight: '700' },
  scheduleRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: SPACING.md },
  slotTime: { width: 78, fontSize: 12, fontWeight: '700', marginTop: 2 },
  slotBody: { flex: 1 },
  slotTitle: { fontSize: 14, fontWeight: '600' },
  slotMeta: { fontSize: 12, marginTop: 2 },
});
