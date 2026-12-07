import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  Image,
  Platform,
  Text,
  View,
} from "react-native";
import { useReducedMotion } from "./useReducedMotion";

export function LaunchScreen() {
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(0));
  useEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: reduced ? 0 : 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [progress, reduced]);
  return (
    <View className="flex-1 items-center justify-center bg-white px-8">
      <Animated.View
        style={{
          alignItems: "center",
          opacity: progress,
          transform: reduced
            ? []
            : [
                {
                  scale: progress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.94, 1],
                  }),
                },
              ],
        }}
      >
        <Image
          source={require("../assets/icon.png")}
          accessibilityLabel="Win-Win Back"
          style={{ width: 88, height: 88, borderRadius: 22 }}
        />
        <Text className="mt-5 font-bold text-2xl text-ink">Win-Win Back</Text>
        <Text className="mt-2 font-sans text-sm text-muted">
          Đang mở tài khoản của bạn…
        </Text>
        <View className="mt-7">
          <ActivityIndicator
            accessibilityLabel="Đang kiểm tra đăng nhập"
            color="#188437"
          />
        </View>
      </Animated.View>
    </View>
  );
}
