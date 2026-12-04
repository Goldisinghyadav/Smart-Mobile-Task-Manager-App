/**
 * Forgot Password Screen
 * Allows resetting the password of a locally registered account.
 */

import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AppButton } from '../../components/AppButton';
import { AppInput } from '../../components/AppInput';
import { COLORS, RADII, SHADOWS, SPACING } from '../../constants/theme';
import { useAuth } from '../../hooks/useAuth';
import { validateEmail, validatePassword } from '../../utils/validators';

export function ForgotPasswordScreen({ navigation }) {
  const { resetPassword } = useAuth();

  const [email, setEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleReset = async () => {
    const emailErr = validateEmail(email);
    const passwordErr = validatePassword(newPassword);

    if (emailErr || passwordErr) {
      setErrors({ email: emailErr, newPassword: passwordErr });
      return;
    }

    setErrors({});
    setStatusMsg({ type: '', text: '' });
    setIsSubmitting(true);

    try {
      await resetPassword(email, newPassword);
      setStatusMsg({
        type: 'success',
        text: 'Password updated! You can now sign in with your new password.',
      });
    } catch (error) {
      setStatusMsg({ type: 'error', text: error.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
          </TouchableOpacity>

          <View style={styles.header}>
            <Text style={styles.title}>Reset Password</Text>
            <Text style={styles.subtitle}>
              Enter your registered email and choose a new password for your local account.
            </Text>
          </View>

          <View style={styles.card}>
            {statusMsg.text ? (
              <View
                style={[
                  styles.banner,
                  statusMsg.type === 'success' ? styles.successBanner : styles.errorBanner,
                ]}
              >
                <Ionicons
                  name={statusMsg.type === 'success' ? 'checkmark-circle' : 'alert-circle'}
                  size={18}
                  color={statusMsg.type === 'success' ? COLORS.success : COLORS.danger}
                />
                <Text
                  style={[
                    styles.bannerText,
                    { color: statusMsg.type === 'success' ? '#065F46' : COLORS.danger },
                  ]}
                >
                  {statusMsg.text}
                </Text>
              </View>
            ) : null}

            <AppInput
              label="Registered Email"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                if (errors.email) setErrors((prev) => ({ ...prev, email: '' }));
              }}
              placeholder="you@example.com"
              icon="mail-outline"
              keyboardType="email-address"
              autoCapitalize="none"
              error={errors.email}
            />

            <AppInput
              label="New Password"
              value={newPassword}
              onChangeText={(text) => {
                setNewPassword(text);
                if (errors.newPassword) setErrors((prev) => ({ ...prev, newPassword: '' }));
              }}
              placeholder="At least 6 characters"
              icon="lock-closed-outline"
              secureTextEntry
              error={errors.newPassword}
            />

            <AppButton
              title="Update Password"
              onPress={handleReset}
              loading={isSubmitting}
              icon="key-outline"
            />

            {statusMsg.type === 'success' ? (
              <AppButton
                title="Back to Sign In"
                variant="outline"
                onPress={() => navigation.navigate('Login')}
                style={styles.backToLogin}
              />
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: SPACING.xl,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: RADII.pill,
    backgroundColor: COLORS.surface,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  header: {
    marginBottom: SPACING.xl,
  },
  title: {
    fontSize: 26,
    fontWeight: '700',
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.textSecondary,
    marginTop: SPACING.xs,
    lineHeight: 20,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.borderLight,
    ...SHADOWS.card,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADII.md,
    marginBottom: SPACING.lg,
  },
  successBanner: {
    backgroundColor: COLORS.successSoft,
  },
  errorBanner: {
    backgroundColor: COLORS.dangerSoft,
  },
  bannerText: {
    flex: 1,
    marginLeft: SPACING.sm,
    fontSize: 13,
    fontWeight: '500',
  },
  backToLogin: {
    marginTop: SPACING.md,
  },
});
