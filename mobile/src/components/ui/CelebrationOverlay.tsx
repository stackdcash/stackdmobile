import { useEffect, useMemo } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors } from '@/lib/theme';
import * as haptics from '@/lib/haptics';
import { Txt } from './Txt';

interface CelebrationOverlayProps {
  emoji: string;
  heading: string;
  subheading?: string;
  onDismiss: () => void;
  /** Auto-dismiss delay in ms (also dismisses on tap). */
  durationMs?: number;
}

const CONFETTI_COLORS = ['#22C55E', '#16A34A', '#FFFFFF', '#A7F3D0', '#4ADE80'];

interface Piece {
  id: number;
  left: number; // % of screen width
  size: number;
  delay: number;
  duration: number;
  color: string;
  rotate: number;
}

function makeConfetti(): Piece[] {
  return Array.from({ length: 42 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    size: 6 + Math.random() * 10,
    delay: Math.random() * 600,
    duration: 1800 + Math.random() * 1600,
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    rotate: Math.random() * 360,
  }));
}

function ConfettiPiece({ piece, screenH }: { piece: Piece; screenH: number }) {
  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withDelay(
      piece.delay,
      withTiming(1, { duration: piece.duration, easing: Easing.linear }),
    );
  }, [piece, progress]);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateY: -60 + progress.value * (screenH + 120) },
      { rotate: `${piece.rotate + progress.value * 720}deg` },
    ],
    opacity: progress.value < 0.9 ? 1 : 1 - (progress.value - 0.9) * 6,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          top: 0,
          left: `${piece.left}%`,
          width: piece.size,
          height: piece.size,
          borderRadius: 2,
          backgroundColor: piece.color,
        },
        style,
      ]}
    />
  );
}

/** Full-screen confetti moment for milestones (first log, streaks, goals). */
export function CelebrationOverlay({
  emoji,
  heading,
  subheading,
  onDismiss,
  durationMs = 2600,
}: CelebrationOverlayProps) {
  const pieces = useMemo(() => makeConfetti(), []);
  const { height: screenH } = useWindowDimensions();
  const pop = useSharedValue(0);

  useEffect(() => {
    haptics.success();
    pop.value = withSpring(1, { damping: 11, stiffness: 220 });
    const timer = setTimeout(onDismiss, durationMs);
    return () => clearTimeout(timer);
  }, [onDismiss, durationMs, pop]);

  const emojiStyle = useAnimatedStyle(() => ({
    transform: [{ scale: 0.4 + pop.value * 0.6 }],
    opacity: Math.min(1, pop.value * 2),
  }));

  return (
    <Modal transparent visible statusBarTranslucent navigationBarTranslucent animationType="fade" onRequestClose={onDismiss}>
      <Pressable style={styles.root} onPress={onDismiss}>
        {pieces.map((p) => (
          <ConfettiPiece key={p.id} piece={p} screenH={screenH} />
        ))}

        <Animated.View style={emojiStyle}>
          <Txt size={68} center>
            {emoji}
          </Txt>
        </Animated.View>
        <Animated.View entering={FadeIn.delay(120).duration(280)}>
          <Txt size={24} w="bold" center style={{ marginTop: 20 }}>
            {heading}
          </Txt>
          {subheading ? (
            <Txt
              size={15}
              c={colors.muted}
              center
              lineHeight={22}
              style={{ marginTop: 8, maxWidth: 300 }}
            >
              {subheading}
            </Txt>
          ) : null}
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    backgroundColor: 'rgba(0,0,0,0.92)',
  },
});
