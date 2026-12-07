import { useEffect, useState } from "react";
import { Animated, Easing, Platform, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { useReducedMotion } from "./useReducedMotion";

export function PrimarySurface() {
  return (
    <View
      pointerEvents="none"
      style={{
        position: "absolute",
        inset: 0,
        overflow: "hidden",
        borderRadius: 16,
      }}
    >
      <LinearGradient
        colors={["#d4f57a", "#b7e961", "#9fd94e"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ position: "absolute", inset: 0 }}
      />
      <LinearGradient
        colors={["rgba(255,255,255,0.35)", "rgba(255,255,255,0)"]}
        locations={[0, 0.55]}
        style={{ position: "absolute", inset: 0 }}
      />
      <View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 1,
          backgroundColor: "rgba(255,255,255,0.55)",
        }}
      />
      <View
        style={{
          position: "absolute",
          bottom: 0,
          left: 0,
          right: 0,
          height: 2,
          backgroundColor: "rgba(0,0,0,0.12)",
        }}
      />
    </View>
  );
}
export function ActiveTabSurface({ active }: { active: boolean }) {
  const reduced = useReducedMotion();
  const [opacity] = useState(() => new Animated.Value(active ? 1 : 0));
  useEffect(() => {
    const animation = Animated.timing(opacity, {
      toValue: active ? 1 : 0,
      duration: reduced ? 0 : 180,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [active, opacity, reduced]);
  return (
    <Animated.View
      pointerEvents="none"
      style={{ position: "absolute", inset: 0, opacity }}
    >
      <PrimarySurface />
    </Animated.View>
  );
}
