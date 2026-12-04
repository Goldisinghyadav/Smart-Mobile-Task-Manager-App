/**
 * All Tasks & Kanban Board Screen (TaskFlow Pro)
 * Supports List View (FlatList with Pending / In Progress / Completed) and
 * Kanban Board View (To Do, In Progress, Completed horizontal columns).
 */

import React, { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  RefreshControl,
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
import { FilterChip } from '../../components/FilterChip';
import { OfflineBanner } from '../../components/OfflineBanner';
import { TaskCard } from '../../components/TaskCard';
import { CATEGORIES, PRIORITIES, TASK_STATUSES } from '../../constants/taskConstants';
import { RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useResponsive } from '../../hooks/useResponsive';
import { useTasks } from '../../hooks/useTasks';
import { useTheme } from '../../hooks/useTheme';
import { filterAndSortTasks } from '../../utils/taskHelpers';

const KANBAN_COLUMNS = [
  { key: TASK_STATUSES.PENDING, title: 'To Do', colorKey: 'warning' },
  { key: TASK_STATUSES.IN_PROGRESS, title: 'In Progress', colorKey: 'info' },
  { key: TASK_STATUSES.COMPLETED, title: 'Completed', colorKey: 'success' },
];

export function TasksScreen({ navigation }) {
  const { colors } = useTheme();
  const { horizontalPadding, width, scaleFont } = useResponsive();
  const {
    tasks,
    isSyncing,
    apiError,
    isOffline,
    toggleTaskStatus,
    updateTask,
    syncFromApi,
  } = useTasks();

  const [layoutMode, setLayoutMode] = useState('list'); // 'list' | 'kanban'
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedPriority, setSelectedPriority] = useState('All');
  const [selectedStatus, setSelectedStatus] = useState('All');
  const [sortOrder, setSortOrder] = useState('asc');

  const filteredTasks = useMemo(
    () =>
      filterAndSortTasks(tasks, {
        searchQuery,
        category: selectedCategory,
        priority: selectedPriority,
        status: selectedStatus,
        sortOrder,
      }),
    [tasks, searchQuery, selectedCategory, selectedPriority, selectedStatus, sortOrder]
  );

  const listItems = useMemo(() => {
    const todo = filteredTasks.filter((t) => t.status === TASK_STATUSES.PENDING);
    const inProgress = filteredTasks.filter((t) => t.status === TASK_STATUSES.IN_PROGRESS);
    const completed = filteredTasks.filter((t) => t.status === TASK_STATUSES.COMPLETED);

    const items = [];
    if (inProgress.length > 0) {
      items.push({ type: 'header', id: 'header-prog', title: `In Progress (${inProgress.length})` });
      inProgress.forEach((task) => items.push({ type: 'task', id: task.id, task }));
    }
    if (todo.length > 0) {
      items.push({ type: 'header', id: 'header-todo', title: `To Do (${todo.length})` });
      todo.forEach((task) => items.push({ type: 'task', id: task.id, task }));
    }
    if (completed.length > 0) {
      items.push({ type: 'header', id: 'header-done', title: `Completed (${completed.length})` });
      completed.forEach((task) => items.push({ type: 'task', id: task.id, task }));
    }
    return items;
  }, [filteredTasks]);

  const handleOpenTask = useCallback(
    (task) => {
      navigation.navigate('TaskDetail', { taskId: task.id });
    },
    [navigation]
  );

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedPriority('All');
    setSelectedStatus('All');
    setSortOrder('asc');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedCategory !== 'All' ||
    selectedPriority !== 'All' ||
    selectedStatus !== 'All';

  const renderItem = useCallback(
    ({ item }) => {
      if (item.type === 'header') {
        return (
          <Text style={[styles.groupHeader, { color: colors.textSecondary }]}>
            {item.title}
          </Text>
        );
      }
      return (
        <TaskCard
          task={item.task}
          onPress={handleOpenTask}
          onToggleStatus={toggleTaskStatus}
        />
      );
    },
    [handleOpenTask, toggleTaskStatus, colors.textSecondary]
  );

  const columnWidth = Math.min(290, Math.max(245, width * 0.72));

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: colors.background }]} edges={['bottom']}>
      <View style={[styles.container, { paddingHorizontal: horizontalPadding }]}>
        {/* Header controls */}
        <View style={styles.topRow}>
          <Text style={[styles.screenTitle, { color: colors.textPrimary, fontSize: scaleFont(22) }]}>
            Tasks & Board
          </Text>
          <View style={styles.topActions}>
            <View style={[styles.modeToggle, { backgroundColor: colors.surfaceSecondary }]}>
              <TouchableOpacity
                onPress={() => setLayoutMode('list')}
                style={[styles.modeBtn, layoutMode === 'list' && { backgroundColor: colors.primary }]}
              >
                <Ionicons
                  name="list-outline"
                  size={16}
                  color={layoutMode === 'list' ? colors.textInverse : colors.textSecondary}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setLayoutMode('kanban')}
                style={[styles.modeBtn, layoutMode === 'kanban' && { backgroundColor: colors.primary }]}
              >
                <Ionicons
                  name="albums-outline"
                  size={16}
                  color={layoutMode === 'kanban' ? colors.textInverse : colors.textSecondary}
                />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
              style={[styles.sortButton, { backgroundColor: colors.primarySoft }]}
            >
              <Ionicons name="swap-vertical-outline" size={15} color={colors.primary} />
              <Text style={[styles.sortText, { color: colors.primary }]}>
                {sortOrder === 'asc' ? 'Earliest' : 'Latest'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <OfflineBanner isOffline={isOffline} errorMessage={apiError || null} />

        {/* Search */}
        <View
          style={[
            styles.searchBar,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Ionicons name="search-outline" size={18} color={colors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search tasks..."
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.textPrimary }]}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color={colors.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Category Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          <FilterChip
            label="All Categories"
            selected={selectedCategory === 'All'}
            onPress={() => setSelectedCategory('All')}
          />
          {CATEGORIES.map((cat) => (
            <FilterChip
              key={cat.id}
              label={cat.label}
              icon={cat.icon}
              selected={selectedCategory === cat.id}
              activeColor={cat.color}
              onPress={() => setSelectedCategory(cat.id)}
            />
          ))}
        </ScrollView>

        {/* Priority & Status Chips */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipScroll}>
          <FilterChip
            label="All Status"
            selected={selectedStatus === 'All'}
            onPress={() => setSelectedStatus('All')}
          />
          <FilterChip
            label="To Do"
            selected={selectedStatus === TASK_STATUSES.PENDING}
            activeColor={colors.warning}
            onPress={() => setSelectedStatus(TASK_STATUSES.PENDING)}
          />
          <FilterChip
            label="In Progress"
            selected={selectedStatus === TASK_STATUSES.IN_PROGRESS}
            activeColor={colors.info}
            onPress={() => setSelectedStatus(TASK_STATUSES.IN_PROGRESS)}
          />
          <FilterChip
            label="Completed"
            selected={selectedStatus === TASK_STATUSES.COMPLETED}
            activeColor={colors.success}
            onPress={() => setSelectedStatus(TASK_STATUSES.COMPLETED)}
          />
          <View style={[styles.chipDivider, { backgroundColor: colors.border }]} />
          <FilterChip
            label="All Priorities"
            selected={selectedPriority === 'All'}
            onPress={() => setSelectedPriority('All')}
          />
          {PRIORITIES.map((p) => (
            <FilterChip
              key={p.id}
              label={p.label}
              selected={selectedPriority === p.id}
              activeColor={p.color}
              onPress={() => setSelectedPriority(p.id)}
            />
          ))}
        </ScrollView>

        {hasActiveFilters ? (
          <TouchableOpacity onPress={resetFilters} style={styles.clearFiltersRow}>
            <Ionicons name="refresh-outline" size={14} color={colors.primary} />
            <Text style={[styles.clearFiltersText, { color: colors.primary }]}>
              Clear active filters
            </Text>
          </TouchableOpacity>
        ) : null}

        {layoutMode === 'list' ? (
          <FlatList
            data={listItems}
            keyExtractor={(item) => item.id}
            renderItem={renderItem}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            removeClippedSubviews
            initialNumToRender={10}
            refreshControl={
              <RefreshControl
                refreshing={isSyncing}
                onRefresh={() => syncFromApi()}
                tintColor={colors.primary}
                colors={[colors.primary]}
              />
            }
            ListEmptyComponent={
              <EmptyState
                icon="search-outline"
                title={hasActiveFilters ? 'No matching tasks' : 'No tasks yet'}
                subtitle="Try clearing filters or create a new task."
                actionLabel={hasActiveFilters ? 'Reset Filters' : 'Add Task'}
                onAction={hasActiveFilters ? resetFilters : () => navigation.navigate('AddTask')}
              />
            }
          />
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.kanbanRow}
          >
            {KANBAN_COLUMNS.map((col) => {
              const colTasks = filteredTasks.filter((t) => t.status === col.key);
              const accent = colors[col.colorKey];
              return (
                <View
                  key={col.key}
                  style={[
                    styles.kanbanCol,
                    {
                      width: columnWidth,
                      backgroundColor: colors.surface,
                      borderColor: colors.borderLight,
                    },
                  ]}
                >
                  <View style={styles.kanbanHeader}>
                    <View style={[styles.kanbanDot, { backgroundColor: accent }]} />
                    <Text style={[styles.kanbanTitle, { color: colors.textPrimary }]}>
                      {col.title} ({colTasks.length})
                    </Text>
                  </View>

                  <ScrollView showsVerticalScrollIndicator={false}>
                    {colTasks.length === 0 ? (
                      <Text style={[styles.kanbanEmpty, { color: colors.textMuted }]}>
                        No tasks in {col.title}
                      </Text>
                    ) : (
                      colTasks.map((task) => (
                        <View
                          key={task.id}
                          style={[
                            styles.kanbanCard,
                            {
                              backgroundColor: colors.surfaceElevated,
                              borderColor: colors.border,
                            },
                          ]}
                        >
                          <TouchableOpacity
                            onPress={() => navigation.navigate('TaskDetail', { taskId: task.id })}
                          >
                            <Text style={[styles.kanbanCardTitle, { color: colors.textPrimary }]}>
                              {task.title}
                            </Text>
                            <Text style={[styles.kanbanCardMeta, { color: colors.textSecondary }]}>
                              {task.priority} • {task.category} • {task.dueDate}
                            </Text>
                          </TouchableOpacity>
                          <View style={styles.moveRow}>
                            {KANBAN_COLUMNS.filter((c) => c.key !== col.key).map((dest) => (
                              <TouchableOpacity
                                key={dest.key}
                                onPress={() => updateTask(task.id, { status: dest.key })}
                                style={[styles.movePill, { backgroundColor: colors.primarySoft }]}
                              >
                                <Text style={[styles.movePillText, { color: colors.primary }]}>
                                  → {dest.title}
                                </Text>
                              </TouchableOpacity>
                            ))}
                          </View>
                        </View>
                      ))
                    )}
                  </ScrollView>
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1 },
  container: { flex: 1, paddingTop: SPACING.sm },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  screenTitle: { fontWeight: '700' },
  topActions: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  modeToggle: { flexDirection: 'row', borderRadius: RADII.pill, padding: 3 },
  modeBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: RADII.pill },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.pill,
  },
  sortText: { fontSize: 12, fontWeight: '600', marginLeft: 4 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    height: 44,
    borderWidth: 1,
    marginBottom: SPACING.sm,
  },
  searchInput: { flex: 1, marginLeft: SPACING.sm, fontSize: 14 },
  chipScroll: { flexGrow: 0, marginBottom: SPACING.sm },
  chipDivider: { width: 1, height: 20, marginRight: SPACING.sm, alignSelf: 'center' },
  clearFiltersRow: { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.xs },
  clearFiltersText: { fontSize: 12, fontWeight: '600', marginLeft: 4 },
  listContent: { paddingTop: SPACING.sm, paddingBottom: SPACING.xxxl },
  groupHeader: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm,
  },
  kanbanRow: { paddingVertical: SPACING.sm, gap: SPACING.md },
  kanbanCol: {
    borderRadius: RADII.xl,
    padding: SPACING.md,
    borderWidth: 1,
    maxHeight: '100%',
    ...SHADOWS.card,
  },
  kanbanHeader: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: SPACING.md },
  kanbanDot: { width: 10, height: 10, borderRadius: 5 },
  kanbanTitle: { fontSize: 14, fontWeight: '700' },
  kanbanEmpty: { fontSize: 12, textAlign: 'center', paddingVertical: SPACING.xl },
  kanbanCard: {
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    marginBottom: SPACING.sm,
  },
  kanbanCardTitle: { fontSize: 14, fontWeight: '600' },
  kanbanCardMeta: { fontSize: 11, marginTop: 4 },
  moveRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: SPACING.sm },
  movePill: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: RADII.pill },
  movePillText: { fontSize: 11, fontWeight: '700' },
});
