/**
 * Habit Tracker & Gamification Screen
 * Features daily habits, 7-day calendar, streaks, XP & level progression,
 * weekly challenges, achievement badges, and celebration banner.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '../../components/EmptyState';
import { RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useFocus } from '../../hooks/useFocus';
import { useHabits } from '../../hooks/useHabits';
import { useResponsive } from '../../hooks/useResponsive';
import { useTasks } from '../../hooks/useTasks';
import { useTheme } from '../../hooks/useTheme';
import { getOffsetDateISO, getTodayISO, parseISODate } from '../../utils/dateUtils';
import { computeXPAndLevel } from '../../utils/productivityHelpers';

export function HabitsScreen() {
  const { colors } = useTheme();
  const { horizontalPadding, scaleFont } = useResponsive();
  const { tasks } = useTasks();
  const { sessions } = useFocus();
  const {
    habits,
    celebrationMessage,
    addHabit,
    toggleHabitToday,
    removeHabit,
    clearCelebration,
  } = useHabits();

  const [newHabitTitle, setNewHabitTitle] = useState('');
  const bannerAnim = useRef(new Animated.Value(0)).current;

  const gamification = useMemo(
    () => computeXPAndLevel(tasks, habits, sessions),
    [tasks, habits, sessions]
  );

  const last7Days = useMemo(() => {
    const arr = [];
    for (let i = -6; i <= 0; i += 1) {
      const iso = getOffsetDateISO(i);
      const parsed = parseISODate(iso);
      arr.push({
        iso,
        short: parsed ? parsed.toLocaleDateString('en-US', { weekday: 'narrow' }) : '',
      });
    }
    return arr;
  }, []);

  useEffect(() => {
    if (!celebrationMessage) return;
    bannerAnim.setValue(0);
    Animated.spring(bannerAnim, {
      toValue: 1,
      friction: 6,
      useNativeDriver: false,
    }).start();
    const timer = setTimeout(() => {
      clearCelebration();
    }, 3200);
    return () => clearTimeout(timer);
  }, [celebrationMessage, bannerAnim, clearCelebration]);

  const handleAdd = async () => {
    if (!newHabitTitle.trim()) return;
    await addHabit(newHabitTitle);
    setNewHabitTitle('');
  };

  const todayISO = getTodayISO();
  const weeklyChallengeGoal = 10;
  const weeklyCheckIns = habits.reduce(
    (sum, h) =>
      sum +
      (h.completedDates || []).filter((d) => last7Days.some((day) => day.iso === d)).length,
    0
  );
  const challengePercent = Math.min(
    100,
    Math.round((weeklyCheckIns / weeklyChallengeGoal) * 100)
  );

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.screenTitle, { color: colors.textPrimary, fontSize: scaleFont(24) }]}>
          Habits & XP
        </Text>

        {celebrationMessage ? (
          <Animated.View
            style={[
              styles.celebrationBanner,
              {
                backgroundColor: colors.successSoft,
                borderColor: colors.success,
                opacity: bannerAnim,
              },
            ]}
          >
            <Ionicons name="sparkles" size={20} color={colors.success} />
            <Text style={[styles.celebrationText, { color: colors.success }]}>
              {celebrationMessage}
            </Text>
          </Animated.View>
        ) : null}

        {/* Level & XP Card */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          <View style={styles.levelRow}>
            <View>
              <Text style={[styles.levelBadge, { color: colors.primary }]}>
                LEVEL {gamification.level}
              </Text>
              <Text style={[styles.xpTotal, { color: colors.textPrimary }]}>
                {gamification.xp} XP
              </Text>
            </View>
            <Text style={[styles.xpNext, { color: colors.textSecondary }]}>
              {gamification.currentLevelXP}/{gamification.xpPerLevel} XP to Level{' '}
              {gamification.level + 1}
            </Text>
          </View>
          <View style={[styles.xpTrack, { backgroundColor: colors.surfaceSecondary }]}>
            <View
              style={[
                styles.xpFill,
                { backgroundColor: colors.primary, width: `${gamification.levelProgress}%` },
              ]}
            />
          </View>
        </View>

        {/* Add Habit Input */}
        <View style={styles.addRow}>
          <TextInput
            value={newHabitTitle}
            onChangeText={setNewHabitTitle}
            placeholder="Add a daily habit (e.g. Read 20 mins)..."
            placeholderTextColor={colors.textMuted}
            style={[
              styles.input,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                color: colors.textPrimary,
              },
            ]}
          />
          <TouchableOpacity
            onPress={handleAdd}
            style={[styles.addBtn, { backgroundColor: colors.primary }]}
          >
            <Ionicons name="add" size={22} color={colors.textInverse} />
          </TouchableOpacity>
        </View>

        {/* Habits List */}
        {habits.length === 0 ? (
          <EmptyState
            icon="leaf-outline"
            title="No habits tracked yet"
            subtitle="Add a daily habit above to build streaks and earn XP."
          />
        ) : (
          habits.map((habit) => {
            const doneToday = habit.completedDates?.includes(todayISO);
            return (
              <View
                key={habit.id}
                style={[
                  styles.habitCard,
                  { backgroundColor: colors.surface, borderColor: colors.borderLight },
                ]}
              >
                <View style={styles.habitTop}>
                  <TouchableOpacity
                    onPress={() => toggleHabitToday(habit.id)}
                    style={[
                      styles.habitCheck,
                      { borderColor: colors.border },
                      doneToday && { backgroundColor: colors.success, borderColor: colors.success },
                    ]}
                  >
                    {doneToday ? (
                      <Ionicons name="checkmark" size={16} color={colors.textInverse} />
                    ) : null}
                  </TouchableOpacity>
                  <View style={styles.habitInfo}>
                    <Text style={[styles.habitTitle, { color: colors.textPrimary }]}>
                      {habit.title}
                    </Text>
                    <Text style={[styles.habitStreak, { color: colors.warning }]}>
                      {habit.streak}d streak • Best {habit.bestStreak || habit.streak}d
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => removeHabit(habit.id)}>
                    <Ionicons name="trash-outline" size={18} color={colors.textMuted} />
                  </TouchableOpacity>
                </View>

                {/* 7-day Habit Calendar */}
                <View style={styles.weekGrid}>
                  {last7Days.map((day) => {
                    const completed = habit.completedDates?.includes(day.iso);
                    return (
                      <View key={day.iso} style={styles.dayCol}>
                        <Text style={[styles.dayLetter, { color: colors.textMuted }]}>
                          {day.short}
                        </Text>
                        <View
                          style={[
                            styles.dayDot,
                            {
                              backgroundColor: completed
                                ? colors.primary
                                : colors.surfaceSecondary,
                            },
                          ]}
                        />
                      </View>
                    );
                  })}
                </View>
              </View>
            );
          })
        )}

        {/* Weekly Challenge */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.borderLight, marginTop: SPACING.md },
          ]}
        >
          <Text style={[styles.sectionTitle, { color: colors.textPrimary }]}>
            Weekly Challenge
          </Text>
          <Text style={[styles.challengeDesc, { color: colors.textSecondary }]}>
            Complete {weeklyChallengeGoal} habit check-ins this week ({weeklyCheckIns}/{weeklyChallengeGoal})
          </Text>
          <View style={[styles.xpTrack, { backgroundColor: colors.surfaceSecondary, marginTop: SPACING.sm }]}>
            <View
              style={[
                styles.xpFill,
                { backgroundColor: colors.success, width: `${challengePercent}%` },
              ]}
            />
          </View>
        </View>

        {/* Achievement Badges */}
        <Text style={[styles.sectionTitle, { color: colors.textPrimary, marginBottom: SPACING.md }]}>
          Achievement Badges
        </Text>
        <View style={styles.badgesGrid}>
          {gamification.badges.map((badge) => (
            <View
              key={badge.id}
              style={[
                styles.badgeCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: badge.unlocked ? colors.primary : colors.borderLight,
                  opacity: badge.unlocked ? 1 : 0.55,
                },
              ]}
            >
              <Ionicons
                name={badge.icon}
                size={24}
                color={badge.unlocked ? colors.primary : colors.textMuted}
              />
              <Text style={[styles.badgeTitle, { color: colors.textPrimary }]}>
                {badge.title}
              </Text>
              <Text style={[styles.badgeDesc, { color: colors.textSecondary }]}>
                {badge.description}
              </Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  scrollContent: { paddingTop: SPACING.md, paddingBottom: SPACING.xxxl },
  screenTitle: { fontWeight: '700', marginBottom: SPACING.lg },
  celebrationBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADII.lg,
    borderWidth: 1,
    marginBottom: SPACING.lg,
    gap: SPACING.sm,
  },
  celebrationText: { flex: 1, fontSize: 13, fontWeight: '700' },
  card: {
    borderRadius: RADII.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    marginBottom: SPACING.lg,
    ...SHADOWS.card,
  },
  levelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: SPACING.md,
  },
  levelBadge: { fontSize: 12, fontWeight: '800', letterSpacing: 0.6 },
  xpTotal: { fontSize: 22, fontWeight: '800', marginTop: 2 },
  xpNext: { fontSize: 12 },
  xpTrack: { height: 10, borderRadius: RADII.pill, overflow: 'hidden' },
  xpFill: { height: '100%', borderRadius: RADII.pill },
  addRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg },
  input: {
    flex: 1,
    height: 48,
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    fontSize: 14,
  },
  addBtn: {
    width: 48,
    height: 48,
    borderRadius: RADII.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  habitCard: {
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    marginBottom: SPACING.md,
    ...SHADOWS.card,
  },
  habitTop: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.md },
  habitCheck: {
    width: 26,
    height: 26,
    borderRadius: 8,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: SPACING.md,
  },
  habitInfo: { flex: 1 },
  habitTitle: { fontSize: 15, fontWeight: '600' },
  habitStreak: { fontSize: 12, fontWeight: '600', marginTop: 2 },
  weekGrid: { flexDirection: 'row', justifyContent: 'space-between' },
  dayCol: { alignItems: 'center', flex: 1 },
  dayLetter: { fontSize: 10, fontWeight: '600', marginBottom: 4 },
  dayDot: { width: 16, height: 16, borderRadius: 5 },
  sectionTitle: { fontSize: 17, fontWeight: '700' },
  challengeDesc: { fontSize: 13, marginTop: 4 },
  badgesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.md },
  badgeCard: {
    width: '47%',
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    alignItems: 'flex-start',
    gap: 4,
  },
  badgeTitle: { fontSize: 14, fontWeight: '700', marginTop: 4 },
  badgeDesc: { fontSize: 11, lineHeight: 16 },
});
