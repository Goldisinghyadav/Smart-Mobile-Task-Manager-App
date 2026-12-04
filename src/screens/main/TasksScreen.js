/**
 * All Tasks Screen
 * Features:
 * - Search by task title or description
 * - Filter by Category, Priority, and Status
 * - Sort by Due Date (ascending / descending)
 * - Separate Pending and Completed task sections inside a performant FlatList
 * - Pull-to-refresh to sync sample tasks from JSONPlaceholder API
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
import { COLORS, RADII, SPACING } from '../../constants/theme';
import { useResponsive } from '../../hooks/useResponsive';
import { useTasks } from '../../hooks/useTasks';
import { filterAndSortTasks } from '../../utils/taskHelpers';

export function TasksScreen({ navigation }) {
  const { horizontalPadding, scaleFont } = useResponsive();
  const {
    tasks,
    isSyncing,
    apiError,
    isOffline,
    toggleTaskStatus,
    syncFromApi,
  } = useTasks();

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

  // Build flat list data with separate Pending and Completed headers
  const listItems = useMemo(() => {
    const pending = filteredTasks.filter((t) => t.status === TASK_STATUSES.PENDING);
    const completed = filteredTasks.filter((t) => t.status === TASK_STATUSES.COMPLETED);

    const items = [];
    if (pending.length > 0) {
      items.push({ type: 'header', id: 'header-pending', title: `Pending (${pending.length})` });
      pending.forEach((task) => items.push({ type: 'task', id: task.id, task }));
    }
    if (completed.length > 0) {
      items.push({
        type: 'header',
        id: 'header-completed',
        title: `Completed (${completed.length})`,
      });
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
        return <Text style={styles.groupHeader}>{item.title}</Text>;
      }
      return (
        <TaskCard
          task={item.task}
          onPress={handleOpenTask}
          onToggleStatus={toggleTaskStatus}
        />
      );
    },
    [handleOpenTask, toggleTaskStatus]
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <View style={[styles.container, { paddingHorizontal: horizontalPadding }]}>
        {/* Title & Sort Toggle */}
        <View style={styles.topRow}>
          <Text style={[styles.screenTitle, { fontSize: scaleFont(24) }]}>All Tasks</Text>
          <TouchableOpacity
            onPress={() => setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'))}
            style={styles.sortButton}
          >
            <Ionicons name="swap-vertical-outline" size={16} color={COLORS.primary} />
            <Text style={styles.sortText}>
              Due {sortOrder === 'asc' ? 'Earliest' : 'Latest'}
            </Text>
          </TouchableOpacity>
        </View>

        <OfflineBanner isOffline={isOffline} errorMessage={apiError || null} />

        {/* Search Bar */}
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={19} color={COLORS.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search tasks by title..."
            placeholderTextColor={COLORS.textMuted}
            style={styles.searchInput}
          />
          {searchQuery ? (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={19} color={COLORS.textMuted} />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* Category Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroll}
          contentContainerStyle={styles.chipRow}
        >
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

        {/* Priority & Status Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.chipScroll}
          contentContainerStyle={styles.chipRow}
        >
          <FilterChip
            label="All Status"
            selected={selectedStatus === 'All'}
            onPress={() => setSelectedStatus('All')}
          />
          <FilterChip
            label="Pending"
            selected={selectedStatus === TASK_STATUSES.PENDING}
            activeColor={COLORS.warning}
            onPress={() => setSelectedStatus(TASK_STATUSES.PENDING)}
          />
          <FilterChip
            label="Completed"
            selected={selectedStatus === TASK_STATUSES.COMPLETED}
            activeColor={COLORS.success}
            onPress={() => setSelectedStatus(TASK_STATUSES.COMPLETED)}
          />
          <View style={styles.chipDivider} />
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
            <Ionicons name="refresh-outline" size={14} color={COLORS.primary} />
            <Text style={styles.clearFiltersText}>Clear active filters</Text>
          </TouchableOpacity>
        ) : null}

        {/* Task FlatList */}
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
              tintColor={COLORS.primary}
              colors={[COLORS.primary]}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="search-outline"
              title={hasActiveFilters ? 'No matching tasks' : 'Your task list is empty'}
              subtitle={
                hasActiveFilters
                  ? 'Try clearing your search or filter selections.'
                  : 'Create your first task to start tracking your progress.'
              }
              actionLabel={hasActiveFilters ? 'Reset Filters' : 'Add Task'}
              onAction={
                hasActiveFilters
                  ? resetFilters
                  : () => navigation.navigate('AddTaskTab')
              }
            />
          }
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  container: {
    flex: 1,
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  screenTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.primarySoft,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    borderRadius: RADII.pill,
  },
  sortText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    marginLeft: 4,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    height: 46,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
  },
  searchInput: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  chipScroll: {
    flexGrow: 0,
    marginBottom: SPACING.sm,
  },
  chipRow: {
    alignItems: 'center',
    paddingVertical: 2,
  },
  chipDivider: {
    width: 1,
    height: 20,
    backgroundColor: COLORS.border,
    marginRight: SPACING.sm,
  },
  clearFiltersRow: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    marginVertical: SPACING.xs,
  },
  clearFiltersText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
    marginLeft: 4,
  },
  listContent: {
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.xxxl,
  },
  groupHeader: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: SPACING.sm,
    marginBottom: SPACING.sm + 2,
  },
});
