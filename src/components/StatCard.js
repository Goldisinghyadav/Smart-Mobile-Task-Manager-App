/**
 * Theme-aware Dashboard Metric Stat Card
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RADII, SHADOWS, SPACING } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';

export function StatCard({ label, value, icon, color, bgColor }) {
  const { colors } = useTheme();
  const resolvedColor = color || colors.primary;
  const resolvedBg = bgColor || colors.primarySoft;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.borderLight }]}>
      <View style={[styles.iconBox, { backgroundColor: resolvedBg }]}>
        <Ionicons name={icon} size={20} color={resolvedColor} />
      </View>
      <Text style={[styles.value, { color: colors.textPrimary }]}>{value}</Text>
      <Text style={[styles.label, { color: colors.textSecondary }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flex: 1,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    ...SHADOWS.card,
  },
  iconBox: {
    width: 36,
    height: 36,
    borderRadius: RADII.sm + 2,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.sm + 2,
  },
  value: {
    fontSize: 22,
    fontWeight: '700',
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },
});
