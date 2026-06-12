import { useState } from 'react';
import { Modal, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';
import { colors, radii } from '@/lib/theme';
import * as haptics from '@/lib/haptics';
import type { Mood } from '@/lib/types';
import { Tap } from '@/components/ui/Tap';
import { Txt } from '@/components/ui/Txt';

interface CheckInPromptProps {
  onComplete: (mood: Mood) => void | Promise<void>;
}

const MOODS: { mood: Mood; emoji: string; label: string }[] = [
  { mood: 'stressed', emoji: '😬', label: 'Stressed' },
  { mood: 'neutral', emoji: '😐', label: 'Neutral' },
  { mood: 'confident', emoji: '😊', label: 'Confident' },
];

/**
 * Full-screen daily check-in shown before Home on the first open of each
 * calendar day. One tap → logged → Home. Designed to take under 5 seconds.
 */
export function CheckInPrompt({ onComplete }: CheckInPromptProps) {
  const [submitting, setSubmitting] = useState(false);

  const choose = async (mood: Mood) => {
    if (submitting) return;
    setSubmitting(true);
    haptics.success();
    await onComplete(mood);
  };

  return (
    <Modal visible statusBarTranslucent navigationBarTranslucent animationType="fade">
      <View style={styles.root}>
        <Animated.View entering={FadeIn.duration(300)}>
          <Txt size={12} w="semibold" c={colors.faint} center letterSpacing={2.2}>
            DAILY CHECK-IN
          </Txt>
          <Txt size={24} w="bold" center lineHeight={32} style={{ marginTop: 12 }}>
            How are you feeling about{'\n'}your spending today?
          </Txt>
        </Animated.View>

        <Animated.View
          entering={FadeInDown.delay(120).duration(360)}
          style={styles.moodRow}
        >
          {MOODS.map(({ mood, emoji, label }) => (
            <Tap
              key={mood}
              disabled={submitting}
              haptic={false}
              scaleTo={0.93}
              onPress={() => void choose(mood)}
              style={[styles.moodButton, submitting && { opacity: 0.5 }]}
            >
              <Txt size={38} center>
                {emoji}
              </Txt>
              <Txt size={13} w="medium" c={colors.muted} center>
                {label}
              </Txt>
            </Tap>
          ))}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 40,
    paddingHorizontal: 32,
  },
  moodRow: {
    flexDirection: 'row',
    gap: 12,
    width: '100%',
    maxWidth: 380,
  },
  moodButton: {
    flex: 1,
    gap: 8,
    paddingVertical: 22,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    backgroundColor: colors.surface,
  },
});
