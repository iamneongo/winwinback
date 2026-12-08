import { Pressable, View } from "react-native";
import { useState } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FileText, Gift, Home, ShoppingBag, Wallet } from "lucide-react-native";
import type { CustomerTabs } from "./navigation";
import { useKeyboardVisible } from "./useKeyboardVisible";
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
export function CustomerDock({
  selected,
  onSelect,
}: {
  selected?: keyof CustomerTabs;
  onSelect: (screen: keyof CustomerTabs) => void;
}) {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();
  const [pressed, setPressed] = useState<keyof CustomerTabs | null>(null);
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
        {Object.keys(tabIcons).map((key) => {
          const name = key as keyof CustomerTabs;
          const Icon = tabIcons[name];
          const active = selected === name;
          return (
            <Pressable
              key={name}
              accessibilityRole="tab"
              accessibilityLabel={tabLabels[name]}
              accessibilityState={{ selected: active }}
              aria-selected={active}
              onPress={() => onSelect(name)}
              onPressIn={() => setPressed(name)}
              onPressOut={() => setPressed(null)}
              style={{
                width: 50,
                height: 50,
                alignItems: "center",
                justifyContent: "center",
                borderRadius: 999,
                backgroundColor: active
                  ? "rgba(255,255,255,0.9)"
                  : "transparent",
                borderWidth: active ? 1 : 0,
                borderColor: "#ffffff",
                opacity: pressed === name ? 0.65 : 1,
              }}
            >
              <View pointerEvents="none" style={{ zIndex: 1 }}>
                <Icon size={24} color={active ? "#188437" : "#285577"} />
              </View>
            </Pressable>
          );
        })}
      </LinearGradient>
    </View>
  );
}
