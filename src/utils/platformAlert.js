/**
 * Cross-platform Alert helper
 * Uses native `Alert.alert` on Android/iOS and falls back to `window.confirm`
 * / `window.alert` when previewing on Web so confirmation dialogs work everywhere.
 */

import { Alert, Platform } from 'react-native';

export function showConfirmDialog({ title, message, confirmText = 'Confirm', onConfirm }) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    const accepted = window.confirm(`${title}\n\n${message}`);
    if (accepted && onConfirm) {
      onConfirm();
    }
    return;
  }

  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: confirmText, style: 'destructive', onPress: onConfirm },
  ]);
}

export function showNoticeDialog(title, message) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    window.alert(`${title}\n\n${message}`);
    return;
  }

  Alert.alert(title, message);
}
