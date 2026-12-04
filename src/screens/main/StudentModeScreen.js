/**
 * Student Productivity Mode Screen
 * Manages academic subjects, assignments, exam dates, study sessions,
 * subject-wise progress, and study streaks.
 */

import React, { useState } from 'react';
import {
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
import { FilterChip } from '../../components/FilterChip';
import { StatCard } from '../../components/StatCard';
import { RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useResponsive } from '../../hooks/useResponsive';
import { useStudy } from '../../hooks/useStudy';
import { useTheme } from '../../hooks/useTheme';
import { getOffsetDateISO } from '../../utils/dateUtils';

export function StudentModeScreen() {
  const { colors } = useTheme();
  const { horizontalPadding } = useResponsive();
  const { subjects, items, studyStreak, addSubject, addStudyItem, toggleStudyItem } = useStudy();

  const [subjectName, setSubjectName] = useState('');
  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [itemTitle, setItemTitle] = useState('');
  const [itemKind, setItemKind] = useState('assignment');
  const [dueDate, setDueDate] = useState(getOffsetDateISO(2));

  const activeSubjectId = selectedSubjectId || subjects[0]?.id || '';

  const handleAddSubject = async () => {
    if (!subjectName.trim()) return;
    const created = await addSubject(subjectName, 10, colors.primary);
    setSubjectName('');
    if (created) setSelectedSubjectId(created.id);
  };

  const handleAddItem = async () => {
    if (!itemTitle.trim() || !activeSubjectId) return;
    await addStudyItem({
      subjectId: activeSubjectId,
      title: itemTitle,
      kind: itemKind,
      dueDate,
      durationMinutes: 45,
    });
    setItemTitle('');
  };

  const completedCount = items.filter((i) => i.completed).length;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['bottom']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.statsRow}>
          <StatCard
            label="Study Streak"
            value={`${studyStreak}d`}
            icon="flame-outline"
            color={colors.warning}
            bgColor={colors.warningSoft}
          />
          <View style={styles.statGap} />
          <StatCard
            label="Completed"
            value={`${completedCount}/${items.length}`}
            icon="school-outline"
            color={colors.primary}
            bgColor={colors.primarySoft}
          />
        </View>

        {/* Add Subject */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>Subjects</Text>
          <View style={styles.addRow}>
            <TextInput
              value={subjectName}
              onChangeText={setSubjectName}
              placeholder="Add subject (e.g. Data Structures)..."
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  color: colors.textPrimary,
                },
              ]}
            />
            <TouchableOpacity
              onPress={handleAddSubject}
              style={[styles.addBtn, { backgroundColor: colors.primary }]}
            >
              <Ionicons name="add" size={22} color={colors.textInverse} />
            </TouchableOpacity>
          </View>

          {subjects.map((subj) => {
            const subjItems = items.filter((i) => i.subjectId === subj.id);
            const subjDone = subjItems.filter((i) => i.completed).length;
            const pct = subjItems.length > 0 ? Math.round((subjDone / subjItems.length) * 100) : 0;

            return (
              <View key={subj.id} style={styles.subjectRow}>
                <View style={styles.subjectTop}>
                  <Text style={[styles.subjectName, { color: colors.textPrimary }]}>
                    {subj.name}
                  </Text>
                  <Text style={[styles.subjectPct, { color: colors.textSecondary }]}>
                    {subjDone}/{subjItems.length} ({pct}%)
                  </Text>
                </View>
                <View style={[styles.track, { backgroundColor: colors.surfaceSecondary }]}>
                  <View
                    style={[styles.fill, { backgroundColor: colors.primary, width: `${pct}%` }]}
                  />
                </View>
              </View>
            );
          })}
        </View>

        {/* Add Assignment / Exam / Study Session */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.textPrimary, marginBottom: SPACING.sm }]}>
            Add Assignment, Exam or Study Session
          </Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
            {subjects.map((s) => (
              <FilterChip
                key={s.id}
                label={s.name}
                selected={activeSubjectId === s.id}
                onPress={() => setSelectedSubjectId(s.id)}
              />
            ))}
          </ScrollView>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
            {[
              { id: 'assignment', label: 'Assignment' },
              { id: 'exam', label: 'Exam' },
              { id: 'session', label: 'Study Session' },
            ].map((k) => (
              <FilterChip
                key={k.id}
                label={k.label}
                selected={itemKind === k.id}
                onPress={() => setItemKind(k.id)}
              />
            ))}
          </ScrollView>

          <TextInput
            value={itemTitle}
            onChangeText={setItemTitle}
            placeholder="Title (e.g. Midterm Prep / Lab 3)..."
            placeholderTextColor={colors.textMuted}
            style={[
              styles.inputFull,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
          />
          <TextInput
            value={dueDate}
            onChangeText={setDueDate}
            placeholder="Due / Exam Date (YYYY-MM-DD)"
            placeholderTextColor={colors.textMuted}
            style={[
              styles.inputFull,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
          />

          <AppButton title="Add Study Item" icon="add-circle-outline" onPress={handleAddItem} />
        </View>

        {/* Study Items List */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
          Assignments, Exams & Sessions ({items.length})
        </Text>
        {items.map((item) => {
          const subj = subjects.find((s) => s.id === item.subjectId);
          return (
            <TouchableOpacity
              key={item.id}
              onPress={() => toggleStudyItem(item.id)}
              style={[
                styles.itemCard,
                { backgroundColor: colors.surface, borderColor: colors.borderLight },
              ]}
            >
              <Ionicons
                name={item.completed ? 'checkmark-circle' : 'ellipse-outline'}
                size={22}
                color={item.completed ? colors.success : colors.primary}
              />
              <View style={styles.itemBody}>
                <Text
                  style={[
                    styles.itemTitle,
                    { color: colors.textPrimary },
                    item.completed && { textDecorationLine: 'line-through', color: colors.textMuted },
                  ]}
                >
                  {item.title}
                </Text>
                <Text style={[styles.itemMeta, { color: colors.textSecondary }]}>
                  {subj?.name || 'Subject'} • {item.kind.toUpperCase()} • {item.dueDate}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { paddingTop: SPACING.md, paddingBottom: SPACING.xxxl },
  statsRow: { flexDirection: 'row', marginBottom: SPACING.lg },
  statGap: { width: SPACING.md },
  card: {
    borderRadius: RADII.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    marginBottom: SPACING.lg,
    ...SHADOWS.card,
  },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  addRow: { flexDirection: 'row', gap: SPACING.sm, marginTop: SPACING.md, marginBottom: SPACING.md },
  input: {
    flex: 1,
    height: 46,
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    fontSize: 14,
  },
  addBtn: {
    width: 46,
    height: 46,
    borderRadius: RADII.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  subjectRow: { marginBottom: SPACING.md },
  subjectTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  subjectName: { fontSize: 13, fontWeight: '600' },
  subjectPct: { fontSize: 12 },
  track: { height: 8, borderRadius: RADII.pill, overflow: 'hidden' },
  fill: { height: '100%', borderRadius: RADII.pill },
  chipScroll: { flexGrow: 0, marginBottom: SPACING.sm },
  inputFull: {
    height: 46,
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    fontSize: 14,
    marginBottom: SPACING.sm,
  },
  sectionTitle: { fontSize: 17, fontWeight: '700', marginBottom: SPACING.md },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADII.lg,
    borderWidth: 1,
    marginBottom: SPACING.sm,
    gap: SPACING.md,
  },
  itemBody: { flex: 1 },
  itemTitle: { fontSize: 14, fontWeight: '600' },
  itemMeta: { fontSize: 12, marginTop: 2 },
});
