import { Animated, Easing, Platform, Pressable, View } from "react-native";
import { useEffect, useState } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FileText, Gift, Home, ShoppingBag, Wallet } from "lucide-react-native";
import type { CustomerTabs } from "./navigation";
import { useKeyboardVisible } from "./useKeyboardVisible";
import { useReducedMotion } from "./useReducedMotion";
const tabIcons = {
  Overview: Home,
  Orders: ShoppingBag,
  Articles: FileText,
  Wallet,
  Missions: Gift,
};
const tabLabels = {
  Overview: "Tổng quan",
  Orders: "Đơn hàng",
  Articles: "Bài viết",
  Wallet: "Ví",
  Missions: "Nhiệm vụ",
};
const tabNames = Object.keys(tabIcons) as (keyof CustomerTabs)[];
const tabSize = 50;
const tabStep = tabSize + 4;
const dockWidth = tabNames.length * tabSize + (tabNames.length - 1) * 4 + 18;

function DockTab({
  name,
  active,
  onSelect,
}: {
  name: keyof CustomerTabs;
  active: boolean;
  onSelect: (screen: keyof CustomerTabs) => void;
}) {
  const [pressed, setPressed] = useState(false);
  const Icon = tabIcons[name];
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityLabel={tabLabels[name]}
      accessibilityState={{ selected: active }}
      aria-selected={active}
      onPress={() => onSelect(name)}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      style={{
        width: tabSize,
        height: tabSize,
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 999,
        opacity: pressed ? 0.65 : 1,
      }}
    >
      <View pointerEvents="none" style={{ zIndex: 1 }}>
        <Icon size={24} color={active ? "#188437" : "#285577"} />
      </View>
    </Pressable>
  );
}

export function CustomerDock({
  selected,
  onSelect,
}: {
  selected?: keyof CustomerTabs;
  onSelect: (screen: keyof CustomerTabs) => void;
}) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const reducedMotion = useReducedMotion();
  const selectedIndex = selected ? tabNames.indexOf(selected) : -1;
  const [activePosition] = useState(
    () => new Animated.Value(Math.max(0, selectedIndex) * tabStep),
  );
  useEffect(() => {
    if (selectedIndex < 0) return;
    if (reducedMotion) {
      activePosition.setValue(selectedIndex * tabStep);
      return;
    }
    const animation = Animated.timing(activePosition, {
      toValue: selectedIndex * tabStep,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: Platform.OS !== "web",
      isInteraction: false,
    });
    animation.start();
    return () => animation.stop();
  }, [activePosition, selectedIndex, reducedMotion]);
  if (keyboardVisible) return null;
  return (
    <View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        bottom: 12 + insets.bottom,
        left: 8,
        right: 8,
        alignItems: "center",
      }}
    >
      <LinearGradient
        colors={["rgba(181,226,249,0.78)", "rgba(219,244,252,0.94)"]}
        style={{
          width: dockWidth,
          minHeight: tabSize + 14,
          flexDirection: "row",
          gap: 4,
          padding: 6,
          paddingHorizontal: 8,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: "rgba(255,255,255,0.85)",
          boxShadow: "0 4px 12px rgba(38,129,175,0.16)",
        }}
      >
        <Animated.View
          testID="dock-active-indicator"
          pointerEvents="none"
          accessible={false}
          style={{
            position: "absolute",
            left: 8,
            top: 6,
            width: tabSize,
            height: tabSize,
            borderRadius: 999,
            backgroundColor: "rgba(255,255,255,0.9)",
            borderWidth: 1,
            borderColor: "#ffffff",
            opacity: selectedIndex >= 0 ? 1 : 0,
            transform: [{ translateX: activePosition }],
          }}
        />
        {tabNames.map((name) => (
          <DockTab
            key={name}
            name={name}
            active={selected === name}
            onSelect={onSelect}
          />
        ))}
      </LinearGradient>
    </View>
  );
}
