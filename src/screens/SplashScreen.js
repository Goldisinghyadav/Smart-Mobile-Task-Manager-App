/**
 * Splash Screen
 * Displays the TaskFlow brand mark, animated entrance, and loading indicator
 * while AuthContext checks AsyncStorage for an existing user session.
 */

import React, { useEffect, useRef } from 'react';
import { ActivityIndicator, Animated, Platform, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, SPACING } from '../constants/theme';

export function SplashScreen() {
  const scaleAnim = useRef(new Animated.Value(0.85)).current;
  const opacityAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const useNative = Platform.OS !== 'web';
    Animated.parallel([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 60,
        useNativeDriver: useNative,
      }),
      Animated.timing(opacityAnim, {
        toValue: 1,
        duration: 450,
        useNativeDriver: useNative,
      }),
    ]).start();
  }, [scaleAnim, opacityAnim]);

  return (
    <View style={styles.container}>
      <Animated.View
        style={[
          styles.brandWrap,
          { opacity: opacityAnim, transform: [{ scale: scaleAnim }] },
        ]}
      >
        <View style={styles.logoBox}>
          <Ionicons name="checkmark-done" size={44} color={COLORS.primary} />
        </View>
        <Text style={styles.appName}>TaskFlow</Text>
        <Text style={styles.tagline}>Smart Mobile Task Manager</Text>
      </Animated.View>

      <View style={styles.footer}>
        <ActivityIndicator size="large" color={COLORS.textInverse} />
        <Text style={styles.loadingText}>Loading your workspace...</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.primary,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: SPACING.xxl,
  },
  brandWrap: {
    alignItems: 'center',
  },
  logoBox: {
    width: 88,
    height: 88,
    borderRadius: RADII.xl + 4,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.xl,
  },
  appName: {
    fontSize: 34,
    fontWeight: '800',
    color: COLORS.textInverse,
    letterSpacing: -0.5,
  },
  tagline: {
    fontSize: 15,
    color: '#E0E7FF',
    marginTop: SPACING.xs,
    fontWeight: '500',
  },
  footer: {
    position: 'absolute',
    bottom: 64,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: SPACING.md,
    fontSize: 13,
    color: '#E0E7FF',
    fontWeight: '500',
  },
});
