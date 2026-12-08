import { useState } from "react";
import {
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native";
import { Search, X } from "lucide-react-native";

export function SearchField({
  label = "Tìm kiếm",
  showLabel = true,
  compact: _compact,
  value = "",
  onChangeText,
  onFocus,
  onBlur,
  ...props
}: TextInputProps & {
  label?: string;
  showLabel?: boolean;
  compact?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View className="gap-2">
      {showLabel && (
        <Text className="font-bold text-xs leading-6 text-ink">{label}</Text>
      )}
      <View
        className={`min-h-12 flex-row items-center gap-2 rounded-2xl border bg-white pl-3 ${focused ? "border-[#188437]" : "border-line"} ${props.editable === false ? "opacity-60" : ""}`}
      >
        <Search size={18} color="#58749a" />
        <TextInput
          accessibilityLabel={label}
          placeholderTextColor="#58749a"
          selectionColor="#188437"
          autoCorrect={false}
          autoCapitalize="none"
          returnKeyType="search"
          {...props}
          value={value}
          onChangeText={onChangeText}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          className="min-h-12 min-w-0 flex-1 py-2 font-sans text-sm text-ink"
        />
        {Boolean(value) && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Xóa ${label.toLowerCase()}`}
            disabled={props.editable === false}
            accessibilityState={{ disabled: props.editable === false }}
            onPress={() => onChangeText?.("")}
            className="size-12 items-center justify-center active:opacity-60"
          >
            <X size={16} color="#58749a" />
          </Pressable>
        )}
      </View>
    </View>
  );
}
