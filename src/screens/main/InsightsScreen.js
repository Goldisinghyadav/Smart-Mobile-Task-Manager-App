/**
 * Productivity Insights & Analytics Screen
 * Renders real data-driven charts and metrics from SQLite tasks & focus sessions.
 */

import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { StatCard } from '../../components/StatCard';
import { RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useFocus } from '../../hooks/useFocus';
import { useResponsive } from '../../hooks/useResponsive';
import { useTasks } from '../../hooks/useTasks';
import { useTheme } from '../../hooks/useTheme';
import { computeAnalytics } from '../../utils/productivityHelpers';

export function InsightsScreen() {
  const { colors } = useTheme();
  const { horizontalPadding, width, scaleFont } = useResponsive();
  const { tasks } = useTasks();
  const { sessions } = useFocus();

  const analytics = useMemo(() => computeAnalytics(tasks, sessions), [tasks, sessions]);

  const maxWeeklyCount = Math.max(
    1,
    ...analytics.weeklyTrend.map((d) => d.completedCount)
  );
  const chartWidth = Math.max(240, width - horizontalPadding * 2 - 40);
  const barSlotWidth = chartWidth / 7;

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['top']}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.screenTitle, { color: colors.textPrimary, fontSize: scaleFont(24) }]}>
          Insights
        </Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
          Real-time analytics from your stored tasks and focus sessions.
        </Text>

        {/* Top KPI Row */}
        <View style={styles.statsRow}>
          <StatCard
            label="Completed Today"
            value={analytics.completedToday}
            icon="checkmark-circle-outline"
            color={colors.success}
            bgColor={colors.successSoft}
          />
          <View style={styles.statGap} />
          <StatCard
            label="Total Focus Time"
            value={`${analytics.totalFocusMinutes}m`}
            icon="timer-outline"
            color={colors.primary}
            bgColor={colors.primarySoft}
          />
        </View>

        <View style={styles.statsRow}>
          <StatCard
            label="Monthly Rate"
            value={`${analytics.monthlyRate}%`}
            icon="trending-up-outline"
            color={colors.info}
            bgColor={colors.infoSoft}
          />
          <View style={styles.statGap} />
          <StatCard
            label="Best Day"
            value={analytics.mostProductiveDay}
            icon="trophy-outline"
            color={colors.warning}
            bgColor={colors.warningSoft}
          />
        </View>

        {/* Weekly Productivity Bar Chart */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Weekly Task Completions
          </Text>
          <Text style={[styles.cardSub, { color: colors.textSecondary }]}>
            Last 7 days trend
          </Text>

          <Svg width={chartWidth} height={150} style={styles.svgChart}>
            {analytics.weeklyTrend.map((day, idx) => {
              const barHeight = Math.max(8, (day.completedCount / maxWeeklyCount) * 96);
              const x = idx * barSlotWidth + (barSlotWidth - 22) / 2;
              const y = 112 - barHeight;
              return (
                <React.Fragment key={day.dateISO}>
                  <Rect
                    x={x}
                    y={y}
                    width={22}
                    height={barHeight}
                    rx={6}
                    fill={day.completedCount > 0 ? colors.primary : colors.surfaceSecondary}
                  />
                  <SvgText
                    x={x + 11}
                    y={y - 6}
                    fontSize="10"
                    fontWeight="700"
                    fill={colors.textSecondary}
                    textAnchor="middle"
                  >
                    {day.completedCount}
                  </SvgText>
                  <SvgText
                    x={x + 11}
                    y={135}
                    fontSize="11"
                    fill={colors.textMuted}
                    textAnchor="middle"
                  >
                    {day.dayLabel}
                  </SvgText>
                </React.Fragment>
              );
            })}
          </Svg>
        </View>

        {/* Completed vs Pending */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.textPrimary }]}>
            Completed vs Pending
          </Text>
          <View style={styles.ratioRow}>
            <Text style={[styles.ratioLabel, { color: colors.success }]}>
              Completed: {analytics.completedCount}
            </Text>
            <Text style={[styles.ratioLabel, { color: colors.warning }]}>
              Pending: {analytics.pendingCount}
            </Text>
          </View>
          <View style={[styles.ratioTrack, { backgroundColor: colors.warningSoft }]}>
            <View
              style={[
                styles.ratioFill,
                {
                  backgroundColor: colors.success,
                  width: `${
                    analytics.totalTasks > 0
                      ? Math.round((analytics.completedCount / analytics.totalTasks) * 100)
                      : 0
                  }%`,
                },
              ]}
            />
          </View>
          <Text style={[styles.monthSummary, { color: colors.textSecondary }]}>
            Monthly Performance: {analytics.monthlyCompleted} of {analytics.monthlyTotal} tasks completed ({analytics.monthlyRate}%)
          </Text>
        </View>

        {/* Category Distribution */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.borderLight },
          ]}
        >
          <Text style={[styles.cardTitle, { color: colors.textPrimary, marginBottom: SPACING.md }]}>
            Category Distribution
          </Text>
          {analytics.categoryDistribution.map((cat) => (
            <View key={cat.id} style={styles.catRow}>
              <View style={styles.catTop}>
                <Text style={[styles.catName, { color: colors.textPrimary }]}>{cat.label}</Text>
                <Text style={[styles.catCount, { color: colors.textSecondary }]}>
                  {cat.completed}/{cat.total} ({cat.percent}%)
                </Text>
              </View>
              <View style={[styles.catTrack, { backgroundColor: colors.surfaceSecondary }]}>
                <View
                  style={[
                    styles.catFill,
                    { backgroundColor: cat.color, width: `${cat.percent}%` },
                  ]}
                />
              </View>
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
  screenTitle: { fontWeight: '700' },
  subtitle: { fontSize: 13, marginTop: 4, marginBottom: SPACING.lg },
  statsRow: { flexDirection: 'row', marginBottom: SPACING.md },
  statGap: { width: SPACING.md },
  card: {
    borderRadius: RADII.xl,
    padding: SPACING.lg,
    borderWidth: 1,
    marginBottom: SPACING.lg,
    ...SHADOWS.card,
  },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  cardSub: { fontSize: 12, marginTop: 2, marginBottom: SPACING.md },
  svgChart: { alignSelf: 'center' },
  ratioRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    marginBottom: SPACING.sm,
  },
  ratioLabel: { fontSize: 13, fontWeight: '700' },
  ratioTrack: { height: 10, borderRadius: RADII.pill, overflow: 'hidden' },
  ratioFill: { height: '100%', borderRadius: RADII.pill },
  monthSummary: { fontSize: 12, marginTop: SPACING.md },
  catRow: { marginBottom: SPACING.md },
  catTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  catName: { fontSize: 13, fontWeight: '600' },
  catCount: { fontSize: 12 },
  catTrack: { height: 8, borderRadius: RADII.pill, overflow: 'hidden' },
  catFill: { height: '100%', borderRadius: RADII.pill },
});
