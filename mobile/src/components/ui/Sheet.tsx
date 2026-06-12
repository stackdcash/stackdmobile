/* eslint-disable react-hooks/immutability, react-hooks/set-state-in-effect --
   Reanimated shared values are mutable by design (`.value` writes from
   gesture/layout/effect handlers are the documented API), and the Modal must
   mount via state before its entrance animation can run. The React Compiler
   detects these patterns and simply skips memoizing this component. */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import type { ReactNode } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { colors, radii, screenX, withAlpha } from '@/lib/theme';
import { Txt } from './Txt';

interface SheetProps {
  open: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

/**
 * Bottom-sheet modal — every modal in Stackd slides up from the bottom.
 * Spring-animated entrance, drag-down-to-dismiss on the grabber, keyboard
 * avoidance, and (matching the web app) children unmount while closed so
 * forms always open with fresh state.
 */
export function Sheet({ open, onClose, title, children }: SheetProps) {
  const [mounted, setMounted] = useState(open);
  const { height: windowH } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const progress = useSharedValue(0); // 0 hidden → 1 presented
  const dragY = useSharedValue(0);
  const sheetH = useSharedValue(windowH);
  const measured = useRef(false);

  // Reanimated shared values are stable refs — deliberately not in dep lists.
  useEffect(() => {
    if (open) {
      measured.current = false;
      dragY.value = 0;
      setMounted(true);
      return;
    }
    // Animate out, then unmount.
    progress.value = withTiming(0, { duration: 200 }, (finished) => {
      if (finished) runOnJS(setMounted)(false);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) =>
          g.dy > 6 && Math.abs(g.dy) > Math.abs(g.dx),
        onPanResponderMove: (_e, g) => {
          dragY.value = Math.max(0, g.dy);
        },
        onPanResponderRelease: (_e, g) => {
          if (g.dy > 110 || g.vy > 0.8) {
            onClose();
          } else {
            dragY.value = withSpring(0, { damping: 26, stiffness: 320 });
          }
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [onClose],
  );

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: (1 - progress.value) * sheetH.value + dragY.value },
    ],
  }));

  if (!mounted) return null;

  return (
    <Modal
      transparent
      visible
      statusBarTranslucent
      navigationBarTranslucent
      animationType="none"
      onRequestClose={onClose}
    >
      {/* 'padding' on both platforms: Android's adjustResize doesn't reach
          RN Modal windows when the status bar is translucent. */}
      <KeyboardAvoidingView behavior="padding" style={styles.root}>
        <Animated.View style={[styles.backdrop, backdropStyle]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            accessibilityLabel="Close"
            onPress={onClose}
          />
        </Animated.View>

        <Animated.View
          style={[styles.sheet, sheetStyle]}
          onLayout={(e) => {
            sheetH.value = e.nativeEvent.layout.height;
            if (!measured.current) {
              measured.current = true;
              progress.value = withSpring(1, {
                damping: 28,
                stiffness: 320,
                mass: 1,
              });
            }
          }}
        >
          <View {...panResponder.panHandlers}>
            <View style={styles.grabberRow}>
              <View style={styles.grabber} />
            </View>
            {title ? (
              <Txt size={18} w="semibold" style={styles.title}>
                {title}
              </Txt>
            ) : null}
          </View>

          <ScrollView
            style={{ maxHeight: windowH * 0.78 }}
            contentContainerStyle={{
              paddingHorizontal: screenX,
              paddingTop: 12,
              paddingBottom: Math.max(insets.bottom, 16) + 8,
            }}
            keyboardShouldPersistTaps="handled"
            bounces={false}
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  sheet: {
    backgroundColor: colors.surface2,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    borderTopWidth: 1,
    borderColor: colors.hairline,
    width: '100%',
    alignSelf: 'center',
    maxWidth: 520,
  },
  grabberRow: {
    alignItems: 'center',
    paddingTop: 12,
  },
  grabber: {
    height: 5,
    width: 40,
    borderRadius: radii.full,
    backgroundColor: withAlpha(colors.white, 0.15),
  },
  title: {
    paddingHorizontal: screenX,
    paddingTop: 12,
  },
});
