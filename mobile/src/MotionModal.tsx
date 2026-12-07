import { useEffect, useState } from "react";
import {
  Animated,
  Easing,
  Modal,
  Platform,
  type ModalProps,
} from "react-native";
import { useReducedMotion } from "./useReducedMotion";

/** One timing contract for overlays, including a completed exit before unmount. */
export function MotionModal({
  visible = false,
  children,
  animationType,
  ...props
}: ModalProps) {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  if (visible && !mounted) setMounted(true);
  const [content, setContent] = useState(children);
  if (visible && content !== children) setContent(children);
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: visible ? 1 : 0,
      duration: reduced ? 0 : visible ? 220 : 160,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
      isInteraction: false,
    });
    animation.start(({ finished }) => {
      if (finished && !visible) setMounted(false);
    });
    return () => animation.stop();
  }, [visible, reduced, progress]);
  return (
    <Modal {...props} visible={mounted} animationType="none">
      <Animated.View
        pointerEvents={visible ? "auto" : "none"}
        style={{
          flex: 1,
          opacity: progress,
          transform: reduced
            ? []
            : [
                {
                  translateY: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [animationType === "slide" ? 28 : 8, 0],
                  }),
                },
              ],
        }}
      >
        {visible ? children : content}
      </Animated.View>
    </Modal>
  );
}
