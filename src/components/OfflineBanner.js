/**
 * Theme-aware Offline / API Status Banner
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RADII, SPACING } from '../constants/theme';
import { useTheme } from '../hooks/useTheme';

export function OfflineBanner({ isOffline, errorMessage }) {
  const { colors } = useTheme();
  if (!isOffline && !errorMessage) return null;

  const message = isOffline
    ? 'Offline Mode — Changes are saved locally in SQLite and remain available.'
    : errorMessage;

  return (
    <View
      style={[
        styles.banner,
        { backgroundColor: isOffline ? colors.warningSoft : colors.dangerSoft },
      ]}
    >
      <Ionicons
        name={isOffline ? 'cloud-offline-outline' : 'alert-circle-outline'}
        size={18}
        color={isOffline ? colors.warning : colors.danger}
      />
      <Text
        style={[
          styles.text,
          { color: isOffline ? colors.warning : colors.danger },
        ]}
      >
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    borderRadius: RADII.md,
    marginBottom: SPACING.md,
  },
  text: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    marginLeft: SPACING.sm,
  },
});
