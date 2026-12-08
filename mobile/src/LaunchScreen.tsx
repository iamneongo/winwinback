import { lazy, Suspense, useEffect, useState, type ComponentType } from "react";
import {
  Animated,
  Easing,
  AppState,
  Image,
  Platform,
  Text,
  UIManager,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { LottieViewProps } from "lottie-react-native";
import { useReducedMotion } from "./useReducedMotion";

const logoAnimation = require("../assets/animations/launch-logo.json");
// Older installed development clients must remain usable until their native update.
const hasLottie =
  Platform.OS === "web" ||
  UIManager.hasViewManagerConfig("LottieAnimationView");
const LottieLogo = lazy<ComponentType<LottieViewProps>>(() =>
  import("./LaunchPlayer")
    .then(({ LaunchPlayer: Player }) => ({ default: Player }))
    .catch((error: unknown) => {
      if (__DEV__) console.warn("Launch animation unavailable", error);
      return { default: StaticLogo };
    }),
);

function StaticLogo() {
  return (
    <Image
      source={require("../assets/animations/launch-logo.png")}
      style={{ width: 144, height: 144, borderRadius: 28 }}
    />
  );
}

export function LaunchScreen() {
  const reduced = useReducedMotion();
  const insets = useSafeAreaInsets();
  const [loading] = useState(() => new Animated.Value(0));
  const [failed, setFailed] = useState(false);
  const [foreground, setForeground] = useState(
    () =>
      AppState.currentState !== "background" &&
      AppState.currentState !== "inactive",
  );
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) =>
      setForeground(state === "active"),
    );
    return () => subscription.remove();
  }, []);
  useEffect(() => {
    if (reduced || !foreground) {
      loading.setValue(0.5);
      return;
    }
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(loading, {
          toValue: 1,
          duration: 1100,
          easing: Easing.inOut(Easing.cubic),
          useNativeDriver: Platform.OS !== "web",
          isInteraction: false,
        }),
        Animated.delay(150),
        Animated.timing(loading, {
          toValue: 0,
          duration: 0,
          useNativeDriver: Platform.OS !== "web",
          isInteraction: false,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [loading, reduced, foreground]);
  return (
    <View
      testID="launch-screen"
      style={{
        flex: 1,
        backgroundColor: "#f2f7ee",
        paddingTop: insets.top,
        paddingHorizontal: 24,
      }}
    >
      <StatusBar style="dark" />
      <View className="flex-1 items-center justify-center">
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ width: 144, height: 144 }}
        >
          {!hasLottie || reduced || failed || !foreground ? (
            <StaticLogo />
          ) : (
            <Suspense fallback={<StaticLogo />}>
              <LottieLogo
                source={logoAnimation}
                autoPlay
                loop={false}
                resizeMode="contain"
                style={{ width: 144, height: 144 }}
                webStyle={{ width: 144, height: 144 }}
                onAnimationFailure={() => setFailed(true)}
              />
            </Suspense>
          )}
        </View>
        <Text
          accessibilityRole="header"
          className="mt-4 text-center font-bold text-[34px] leading-[42px] tracking-tight text-[#0d315d]"
        >
          Win-Win <Text className="text-[#188437]">Back</Text>
        </Text>
      </View>
      <View
        className="items-center gap-3"
        style={{ paddingBottom: Math.max(insets.bottom + 32, 56) }}
      >
        <View
          accessible
          accessibilityRole="progressbar"
          accessibilityLabel="Đang mở Win-Win Back"
          accessibilityState={{ busy: true }}
          style={{
            width: 84,
            height: 2,
            borderRadius: 1,
            overflow: "hidden",
            backgroundColor: "rgba(24,132,55,0.15)",
          }}
        >
          <Animated.View
            style={{
              width: 28,
              height: 2,
              borderRadius: 1,
              backgroundColor: "#188437",
              transform: [
                {
                  translateX: loading.interpolate({
                    inputRange: [0, 1],
                    outputRange: [-28, 84],
                  }),
                },
              ],
            }}
          />
        </View>
        <Text className="text-center font-sans text-xs leading-5 text-[#49688f]">
          Đang tải…
        </Text>
      </View>
    </View>
  );
}
