/**
 * Offline / API Status Banner
 * Informs the user clearly when the device is offline or an API error occurred,
 * reassuring them that local AsyncStorage persistence remains active.
 */

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, SPACING } from '../constants/theme';

export function OfflineBanner({ isOffline, errorMessage }) {
  if (!isOffline && !errorMessage) return null;

  const message = isOffline
    ? 'Offline Mode — Changes are saved locally and remain available.'
    : errorMessage;

  return (
    <View style={[styles.banner, isOffline ? styles.offlineBg : styles.errorBg]}>
      <Ionicons
        name={isOffline ? 'cloud-offline-outline' : 'alert-circle-outline'}
        size={18}
        color={isOffline ? COLORS.warning : COLORS.danger}
      />
      <Text style={[styles.text, { color: isOffline ? '#92400E' : '#991B1B' }]}>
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
  offlineBg: {
    backgroundColor: COLORS.warningSoft,
  },
  errorBg: {
    backgroundColor: COLORS.dangerSoft,
  },
  text: {
    flex: 1,
    fontSize: 12,
    fontWeight: '500',
    marginLeft: SPACING.sm,
  },
});
