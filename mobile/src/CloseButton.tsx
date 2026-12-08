import { useState } from "react";
import { Pressable } from "react-native";
import { X } from "lucide-react-native";

export function CloseButton({
  onPress,
  label = "Đóng",
  disabled = false,
}: {
  onPress: () => void;
  label?: string;
  disabled?: boolean;
}) {
  const [pressed, setPressed] = useState(false);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => setPressed(true)}
      onPressOut={() => setPressed(false)}
      hitSlop={2}
      style={{
        width: 44,
        height: 44,
        flexShrink: 0,
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 22,
        backgroundColor: "#f4f7fb",
        opacity: disabled ? 0.4 : pressed ? 0.6 : 1,
      }}
    >
      <X size={20} color="#58749a" />
    </Pressable>
  );
}
