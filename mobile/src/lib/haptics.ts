// Centralized haptic vocabulary so feedback stays consistent across the app.
// Every call is fire-and-forget and safe on devices without a haptic engine.

import * as Haptics from 'expo-haptics';

/** Light tick — key presses, chip taps, toggles. */
export function tap(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
}

/** Medium thunk — primary buttons, committing an action. */
export function thunk(): void {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
}

/** Success notification — a transaction logged, a goal funded, a check-in. */
export function success(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
    () => {},
  );
}

/** Warning notification — over-budget confirmations. */
export function warn(): void {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
    () => {},
  );
}
